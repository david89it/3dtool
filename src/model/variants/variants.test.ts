import { describe, expect, it } from 'vitest';
import type { Level, PlacedItem, Project, Vec2 } from '../types';
import { buildSeedProject, LEVEL_IDS } from '../seed';
import { detectRooms } from '../../geometry/rooms';
import { pointInPolygon } from '../../geometry/vec';
import { CATALOGUE } from '../../catalogue/items';
import { footprint, isFloorObstacle, itemParts, stateNames, topHeight, bottomHeight } from '../../catalogue/catalogue';
import { THROW_100_IN } from '../../catalogue/data/av';
import { loftHeightAt } from './loft';
import { convexOverlap } from '../../rules/poly';
import { runRules } from '../../rules/engine';
import { IDEAS, HALF, SECOND, buildIdea, firstFloorBase, halfLandingBase, mainOf, secondFloorBase } from './index';
import type { IdeaDef } from './types';

const seed = buildSeedProject();
const cat = (id: string) => CATALOGUE.find((c) => c.id === id)!;

function floorOf(idea: IdeaDef): Level {
  return seed.levels.find((l) => l.id === LEVEL_IDS[idea.floor])!;
}

/** A project in which the idea replaces the main layout of its floor, so the rules see every floor. */
function asProject(idea: IdeaDef, level: Level): Project {
  const main = floorOf(idea);
  const copy = { ...level, id: main.id };
  return { ...seed, levels: seed.levels.map((l) => (l.id === main.id ? copy : l)) };
}

const deployed = (it: PlacedItem): PlacedItem => {
  const c = cat(it.catalogueId);
  const names = stateNames(c);
  if (!names.length) return it;
  const deep = names.map((n) => [n, c.states![n].dims.d] as const).sort((a, b) => b[1] - a[1])[0][0];
  return { ...it, state: deep };
};

const inset = (poly: Vec2[], k = 0.03): Vec2[] => {
  const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
  return poly.map((p) => ({ x: p.x + (cx - p.x) * k, y: p.y + (cy - p.y) * k }));
};

/** A chair, stool or bench is pushed in under a table, desk or counter. */
const TUCKS = new Set(['chair-dining', 'chair-desk', 'bar-stool', 'bench-seat']);
const TABLES = new Set(['table-dining', 'table-round', 'desk', 'kitchen-island', 'breakfast-bar']);
const tucks = (a: PlacedItem, b: PlacedItem) => (TUCKS.has(a.catalogueId) && TABLES.has(b.catalogueId)) || (TUCKS.has(b.catalogueId) && TABLES.has(a.catalogueId));

const inside = (small: Vec2[], big: Vec2[]) => small.every((p) => big.some((q) => Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5) || pointInPolygon(p, big));

describe.each(IDEAS)('idea $floor / $slug', (idea) => {
  const main = floorOf(idea);
  const built = buildIdea(idea, main);
  const L = built.level;
  const project = asProject(idea, L);
  const rooms = detectRooms(L).filter((r) => !r.solid);

  it('has a short name and a summary', () => {
    expect(idea.name.length).toBeLessThanOrEqual(48);
    expect(idea.summary.length).toBeGreaterThan(20);
  });

  it('did every step (nothing skipped on the seed plan)', () => {
    expect(built.skipped).toEqual([]);
  });

  it('is a new level with new ids, and the main layout is untouched', () => {
    expect(L.id).not.toBe(main.id);
    expect(L.walls.every((w) => !main.walls.some((m) => m.id === w.id))).toBe(true);
    expect(seed.levels.find((l) => l.id === main.id)).toBe(main);
  });

  it('explains itself with plan notes', () => {
    const marks = (L.markers ?? []).filter((m) => !main.markers?.some((x) => x.text === m.text));
    expect(marks.length).toBeGreaterThanOrEqual(2);
    expect(marks[0].text.startsWith('IDEA:') || marks.some((m) => m.text.startsWith('IDEA:'))).toBe(true);
  });

  it('puts every piece inside a room, in its folded and its open state', () => {
    const outside: string[] = [];
    for (const it of L.items.filter((x) => cat(x.catalogueId).category !== 'structure')) {
      for (const state of [it, deployed(it)]) {
        const fp = inset(footprint(state, cat(it.catalogueId)));
        if (!rooms.some((r) => fp.every((p) => pointInPolygon(p, r.inner)))) outside.push(`${it.catalogueId} at ${Math.round(it.pos.x)}, ${Math.round(it.pos.y)} (${state === it ? 'folded' : 'open'})`);
      }
    }
    expect(outside).toEqual([]);
  });

  it('keeps pieces off each other (a piece may sit inside a cabinet that holds it)', () => {
    const solid = L.items.filter((it) => isFloorObstacle(it, cat(it.catalogueId)));
    const clashes: string[] = [];
    for (let i = 0; i < solid.length; i++) {
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i];
        const b = solid[j];
        const A = footprint(a, cat(a.catalogueId));
        const B = footprint(b, cat(b.catalogueId));
        if (inside(inset(A, 0.02), B) || inside(inset(B, 0.02), A)) continue;
        if (tucks(a, b)) continue;
        const A2 = footprint(deployed(a), cat(a.catalogueId));
        const B2 = footprint(deployed(b), cat(b.catalogueId));
        const at = `at ${Math.round(a.pos.x)}, ${Math.round(a.pos.y)}`;
        if (convexOverlap(A, B, 15)) clashes.push(`${a.catalogueId} ${at} overlaps ${b.catalogueId}`);
        else if (convexOverlap(A2, B, 15)) clashes.push(`${a.catalogueId} ${at} (open) overlaps ${b.catalogueId}`);
        else if (convexOverlap(A, B2, 15)) clashes.push(`${a.catalogueId} ${at} overlaps ${b.catalogueId} (open)`);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('has no error-level findings from the layout rules', () => {
    const errors = runRules(L, project).filter((i) => i.severity === 'error');
    expect(errors.map((e) => e.message)).toEqual([]);
  });
});

describe('what each idea changes in the walls', () => {
  const get = (floor: IdeaDef['floor'], slug: string) => {
    const idea = IDEAS.find((i) => i.floor === floor && i.slug === slug)!;
    return { main: floorOf(idea), level: buildIdea(idea, floorOf(idea)).level };
  };
  const nodeAt = (L: Level, x: number, y: number) => L.nodes.find((n) => Math.abs(n.pos.x - x) < 2 && Math.abs(n.pos.y - y) < 2);
  const ends = (L: Level, w: Level['walls'][number]) => [L.nodes.find((n) => n.id === w.a)!.pos, L.nodes.find((n) => n.id === w.b)!.pos] as const;
  /** Wall pieces lying along the horizontal line y between x0 and x1. */
  const wallOnLine = (L: Level, y: number, x0: number, x1: number) =>
    L.walls.filter((w) => {
      const [a, b] = ends(L, w);
      return Math.abs(a.y - y) < 2 && Math.abs(b.y - y) < 2 && Math.min(a.x, b.x) >= x0 - 2 && Math.max(a.x, b.x) <= x1 + 2;
    });
  /** Wall pieces lying along the vertical line x between y0 and y1. */
  const wallOnX = (L: Level, x: number, y0: number, y1: number) =>
    L.walls.filter((w) => {
      const [a, b] = ends(L, w);
      return Math.abs(a.x - x) < 2 && Math.abs(b.x - x) < 2 && Math.min(a.y, b.y) >= y0 - 2 && Math.max(a.y, b.y) <= y1 + 2;
    });

  /** Wall pieces on the vertical line x that overlap the stretch y0 to y1 at all. */
  const wallAcross = (L: Level, x: number, y0: number, y1: number) =>
    L.walls.filter((w) => {
      const [a, b] = ends(L, w);
      return Math.abs(a.x - x) < 2 && Math.abs(b.x - x) < 2 && Math.max(a.y, b.y) > y0 && Math.min(a.y, b.y) < y1;
    });

  it('first floor, open plan: the partition comes out for the kitchen width and the two rooms become one', () => {
    const { main, level } = get('first', 'dining-in-kitchen');
    expect(wallOnLine(main, 3370, -115, 2860).length).toBeGreaterThan(0);
    expect(wallOnLine(level, 3370, -115, 2860)).toHaveLength(0);
    expect(level.rooms.length).toBe(main.rooms.length - 1);
    expect(level.rooms.map((r) => r.name)).toContain('Kitchen & living');
    expect(nodeAt(level, 2860, 3370)).toBeTruthy();
  });

  it('first floor, open plan: the stair keeps its enclosure as fire-rated glass blocks, with one door onto it', () => {
    const { main, level } = get('first', 'dining-in-kitchen');
    // The corner: the stair-hall wall from the fridge's south end (y 2550) to the partition line, and the stub along it.
    const wall = wallOnX(level, 2860, 2550, 3370);
    const stub = wallOnLine(level, 3370, 2860, 3500);
    expect(wall.length).toBeGreaterThan(0);
    expect(stub.length).toBeGreaterThan(0);
    expect([...wall, ...stub].every((w) => w.infill === 'glassBlock')).toBe(true);
    // The wall is still there (the enclosure line is kept), and the kitchen door is closed.
    expect(wall.flatMap((w) => w.openings)).toHaveLength(0);
    expect(wallAcross(main, 2860, 2500, 3350).flatMap((w) => w.openings).length).toBe(1);
    expect(wallAcross(level, 2860, 2500, 3350).flatMap((w) => w.openings)).toHaveLength(0);
    // The upper part of the stair-hall wall (behind the hob and the fridge) is untouched, and the reception door is kept.
    expect(wallOnX(level, 2860, -165, 2550).every((w) => !w.infill)).toBe(true);
    expect(wallOnLine(level, 3790, 3500, 4635).flatMap((w) => w.openings)).toHaveLength(1);
  });

  it('first floor: the reception fire door sits at the east end of the stair-hall wall, full height and hinged', () => {
    for (const slug of ['japandi', 'dining-in-living', 'dining-in-kitchen', 'arch-opening']) {
      const { level } = get('first', slug);
      const ws = wallOnLine(level, 3790, 3500, 4635);
      const ops = ws.flatMap((w) => w.openings);
      expect(ops).toHaveLength(1);
      const w = ws[0];
      const nodes = level.nodes.filter((n) => n.id === w.a || n.id === w.b);
      const start = Math.min(...nodes.map((n) => n.pos.x));
      const x0 = start + ops[0].offset;
      expect(x0).toBeGreaterThanOrEqual(3800);
      expect(x0 + ops[0].width).toBeLessThanOrEqual(4600);
      expect(ops[0].width).toBeGreaterThanOrEqual(750);
      expect(ops[0].height).toBeGreaterThanOrEqual(2400);
      expect(ops[0].swing).toBeTruthy();
    }
  });

  it('first floor, arched opening: a 1.7 m cased opening in the partition, glass-free, both doors kept', () => {
    const { main, level } = get('first', 'arch-opening');
    const ws = wallOnLine(level, 3370, -115, 3500);
    const op = ws.flatMap((w) => w.openings).find((o) => o.type === 'opening');
    expect(op?.width).toBe(1700);
    expect(op?.head).toBe('arch');
    expect(level.walls.every((w) => !w.infill)).toBe(true);
    expect(level.rooms.map((r) => r.name)).toEqual(expect.arrayContaining(['Kitchen', 'Reception']));
    expect(wallAcross(level, 2860, 2500, 3350).flatMap((w) => w.openings)).toHaveLength(1);
    expect(level.rooms).toHaveLength(main.rooms.length);
  });

  it('first floor: one run along the back wall, sink under the window, and the owner\'s sofa', () => {
    for (const slug of ['japandi', 'dining-in-living', 'dining-in-kitchen', 'arch-opening']) {
      const { level } = get('first', slug);
      const sink = level.items.find((i) => i.catalogueId === 'kitchen-sink')!;
      expect(sink.pos.x).toBeGreaterThan(605);
      expect(sink.pos.x).toBeLessThan(1605);
      expect(sink.pos.y).toBeLessThan(400);
      expect(level.items.some((i) => i.catalogueId === 'sofa-bed-warren')).toBe(true);
    }
  });

  it('first floor: the kitchen is kept as today, an L with the sink on the north wall and the hob and fridge-freezer on the east wall', () => {
    for (const slug of ['japandi', 'dining-in-living', 'dining-in-kitchen', 'arch-opening']) {
      const { level } = get('first', slug);
      const one = (id: string) => level.items.find((i) => i.catalogueId === id)!;
      const sink = one('kitchen-sink');
      expect(sink.pos.y).toBeLessThan(400);
      for (const id of ['kitchen-hob', 'fridge-freezer']) {
        const it = one(id);
        expect(it, id).toBeTruthy();
        // Back against the inside face x 2810: centre at 2810 minus half the depth.
        expect(it.pos.x + it.dims.d / 2, id).toBeCloseTo(2810, 0);
      }
      // The fridge is the south end of the run, just north of the old door (y 2550).
      const f = one('fridge-freezer');
      expect(f.pos.y + f.dims.w / 2).toBeLessThanOrEqual(2550);
      expect(one('kitchen-hob').pos.y).toBeLessThan(f.pos.y);
    }
  });

  it('half-landing: the cupboard keeps its door off the landing and becomes a guest WC', () => {
    const { main, level } = get('half', 'guest-wc-laundry');
    const door = (L: Level) => wallAcross(L, 3370, -1600, -165).flatMap((w) => w.openings);
    expect(door(main)).toHaveLength(1);
    expect(door(level)).toHaveLength(1);
    expect(level.rooms.map((r) => r.name)).toEqual(expect.arrayContaining(['Guest WC', 'Shower room']));
  });

  it('half-landing: the WC has 600 mm in front, 800 mm wide; the partition moved 300 mm north', () => {
    const { level } = get('half', 'guest-wc-laundry');
    expect(wallOnLine(level, -1255, 3370, 4635)).toHaveLength(0);
    expect(wallOnLine(level, -1555, 3370, 4635).length).toBeGreaterThan(0);
    const wc = level.items.find((i) => i.catalogueId === 'wc')!;
    const front = wc.pos.y + 325; // the pan is 650 deep against the wall at y -1505
    expect(-215 - front).toBeGreaterThanOrEqual(600);
    expect(HALF.wc.x1 - HALF.wc.x0).toBeGreaterThanOrEqual(800);
  });

  it('half-landing: the shower stays in its corner and the laundry is enclosed', () => {
    const { level } = get('half', 'guest-wc-laundry');
    const sh = level.items.find((i) => i.catalogueId === 'shower-walkin')!;
    expect(sh.pos.x).toBeGreaterThan(3900); // against the right-hand wall
    expect(sh.pos.y).toBeGreaterThan(-3000); // at the south (bottom-right) end
    expect(level.items.some((i) => i.catalogueId === 'utility-tall' && i.pos.x > 3800 && i.pos.y < -2800)).toBe(true); // the laundry is the top-right corner
    const vanity = level.items.find((i) => i.catalogueId === 'vanity')!;
    expect(vanity.dims.w).toBe(1200);
    expect(vanity.pos.x).toBeLessThan(2700); // XL vanity on the left wall
    expect(level.items.some((i) => i.catalogueId === 'basin-cloakroom' && i.pos.x > 4300 && i.pos.y > -700)).toBe(true); // the guest WC's hand basin
    const slider = level.walls.flatMap((w) => w.openings).find((o) => o.style === 'sliding');
    expect(slider?.width).toBe(700);
    expect(slider?.glazed).toBe(true);
  });

  it('second floor: the wall bed is on the right-hand wall and its footprint stays clear of the door and the chimney breast', () => {
    const { level } = get('second', 'wall-bed-wardrobes');
    const bed = level.items.find((i) => /murphy/.test(i.catalogueId))!;
    expect(bed.pos.x).toBeGreaterThan(2250);
    const A = footprint(deployed(bed), cat(bed.catalogueId));
    const xs = A.map((p) => p.x);
    expect(Math.min(...xs)).toBeGreaterThan(SECOND.breastDepth + 200);
    // The door at the south end of the same wall (y 2550 to 3300) is not in the way.
    expect(Math.max(...A.map((p) => p.y))).toBeLessThan(2550);
  });

  it('second floor: small wardrobes fill both chimney alcoves of both bedrooms, and the stair cupboard has a wide folding door', () => {
    const { level } = get('second', 'wall-bed-wardrobes');
    expect(level.items.filter((i) => (i.catalogueId === 'cupboard-alcove' || i.catalogueId === 'wardrobe-hinged') && i.pos.x < 400)).toHaveLength(4);
    const op = level.walls.flatMap((w) => w.openings).find((o) => o.type === 'opening' && o.height === 1800);
    expect(op?.width).toBeGreaterThanOrEqual(650);
    expect(level.rooms.map((r) => r.name)).toContain('Under-stair storage');
  });
});

describe('the layouts follow the owner\'s measurements when the plan is re-measured', () => {
  /** Move every wall end on a vertical line from x to nx (what the measured seed does to these walls). */
  const moveLine = (L: Level, x: number, nx: number) => {
    for (const n of L.nodes) if (Math.abs(n.pos.x - x) < 2) n.pos.x = nx;
  };
  it('half-landing: the cupboard is 1.10 m wide and the WC still has its 600 mm', () => {
    const idea = IDEAS.find((i) => i.floor === 'half')!;
    const main = structuredClone(floorOf(idea));
    moveLine(main, 3507, 3370);
    const built = buildIdea(idea, main);
    expect(built.skipped).toEqual([]);
    const L = built.level;
    const wc = L.items.find((i) => i.catalogueId === 'wc')!;
    expect(wc.pos.x).toBeCloseTo((3420 + 4520) / 2, -1);
    const errors = runRules(L, { ...seed, levels: seed.levels.map((l) => (l.id === main.id ? { ...L, id: main.id } : l)) }).filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);
  });
  it('second floor: the landing wall at x 2770 and the guest room breast at y 1000 to 2350', () => {
    const idea = IDEAS.find((i) => i.floor === 'second')!;
    const main = structuredClone(floorOf(idea));
    moveLine(main, 2860, 2770);
    for (const it of main.items) if (it.catalogueId === 'chimney-breast' && it.pos.y < 3000) { it.pos.y = 1675; it.dims.w = 1350; }
    const L = buildIdea(idea, main).level;
    const bed = L.items.find((i) => /murphy/.test(i.catalogueId))!;
    expect(bed.pos.x).toBeCloseTo(2720 - 400, -1);
    const wardrobes = L.items.filter((i) => i.catalogueId === 'cupboard-alcove');
    expect(wardrobes.map((w) => Math.round(w.dims.w)).sort()).toEqual([1000, 1000]);
  });
});

describe('the small set', () => {
  it('has about eight layouts: three furnished schemes and the fallback on the first floor, one on the half-landing, two on the second floor and one on the loft', () => {
    expect(IDEAS.length).toBe(8);
    expect(IDEAS.filter((i) => i.floor === 'first')).toHaveLength(4);
    expect(new Set(IDEAS.map((i) => i.floor))).toEqual(new Set(['first', 'half', 'second', 'loft']));
    expect(new Set(IDEAS.map((i) => `${i.floor}/${i.name}`)).size).toBe(IDEAS.length);
    expect(IDEAS.every((i) => i.name.startsWith('Interior · ') || i.name.startsWith('Architect · '))).toBe(true);
  });

  it('exports the architectural bases an interior scheme builds on', () => {
    const f = floorOf(IDEAS.find((i) => i.floor === 'first')!);
    const b = firstFloorBase(f, 'open');
    expect(b.L.items.some((i) => i.catalogueId === 'kitchen-sink')).toBe(true);
    // The interior pass adds its own furniture and finishes.
    b.item('table-dining', 1500, 5000, 0);
    expect(b.finish().level.items.filter((i) => i.catalogueId === 'table-dining').length).toBeGreaterThanOrEqual(1);
    expect(halfLandingBase(floorOf(IDEAS.find((i) => i.floor === 'half')!))).toBeTruthy();
    expect(secondFloorBase(floorOf(IDEAS.find((i) => i.floor === 'second')!))).toBeTruthy();
    expect(mainOf).toBeTypeOf('function');
  });
});

describe('the interior pass', () => {
  const build = (floor: IdeaDef['floor'], slug: string) => buildIdea(IDEAS.find((i) => i.floor === floor && i.slug === slug)!, floorOf(IDEAS.find((i) => i.floor === floor)!)).level;
  const first = ['japandi', 'dining-in-living', 'dining-in-kitchen', 'arch-opening'].map((slug) => [slug, build('first', slug)] as const);
  const one = (L: Level, id: string) => L.items.find((i) => i.catalogueId === id)!;

  it.each(first)('%s: every owners\' item is there (sofa bed, screen, projector, two KEF, sub, Marantz, turntable, USM)', (_slug, L) => {
    for (const id of ['sofa-bed-warren', 'screen-projection-100', 'projector-hisense-m2-pro', 'sub-cambridge-sx120', 'amp-marantz-m1', 'turntable', 'modular-storage']) expect(L.items.some((i) => i.catalogueId === id), id).toBe(true);
    expect(L.items.filter((i) => i.catalogueId === 'speaker-kef-q1')).toHaveLength(2);
  });

  it.each(first.filter(([slug]) => slug !== 'arch-opening'))('%s: a coffee bar (Gaggia E24 and Eureka Mignon on a 900 mm top) and a fold-down table with shelves on the kitchen breast, fitted units with books at the living end', (_slug, L) => {
    for (const id of ['alcove-unit-coffee', 'wall-fold-table-shelves', 'espresso-gaggia-e24', 'grinder-eureka-mignon']) expect(L.items.some((i) => i.catalogueId === id), id).toBe(true);
    expect(L.items.filter((i) => i.catalogueId === 'alcove-unit-books')).toHaveLength(2);
    const gaggia = one(L, 'espresso-gaggia-e24');
    expect(gaggia.params?.lift).toBe(900);
    const coffee = one(L, 'alcove-unit-coffee');
    expect(Math.abs(coffee.pos.y - gaggia.pos.y)).toBeLessThan(coffee.dims.w / 2);
    expect(coffee.pos.y).toBeLessThan(3400); // the kitchen end
    expect(coffee.dims.d).toBeGreaterThanOrEqual(400); // proud of the 320 mm breast
  });

  it.each(first)('%s: the projector is 2.66 m from the screen, hung from the ceiling and aimed at it', (_slug, L) => {
    const screen = one(L, 'screen-projection-100');
    const proj = one(L, 'projector-hisense-m2-pro');
    const lens = proj.pos.x - proj.dims.d / 2; // it faces west
    const face = screen.pos.x + screen.dims.d / 2;
    expect(Math.abs(lens - face - THROW_100_IN)).toBeLessThan(40);
    expect(proj.rotationDeg).toBe(90);
    expect(Math.abs(proj.pos.y - screen.pos.y)).toBeLessThan(2);
    expect(bottomHeight(proj, cat(proj.catalogueId))).toBeGreaterThan(2000);
    expect(topHeight(proj, cat(proj.catalogueId))).toBeLessThan(2600);
  });

  it.each(first)('%s: the screen hangs in front of the chimney breast, above the speakers', (_slug, L) => {
    const screen = one(L, 'screen-projection-100');
    const breast = L.items.filter((i) => i.catalogueId === 'chimney-breast').sort((a, b) => b.pos.y - a.pos.y)[0];
    expect(Math.abs(screen.pos.y - breast.pos.y)).toBeLessThan(2);
    const kefTop = Math.max(...L.items.filter((i) => i.catalogueId === 'speaker-kef-q1').map((i) => topHeight(i, cat(i.catalogueId))));
    expect(bottomHeight(screen, cat(screen.catalogueId))).toBeGreaterThan(kefTop);
    // 100 inch picture: 2.21 m wide, bottom edge at least 1 m up, top under the 2.6 m ceiling.
    expect(topHeight(screen, cat(screen.catalogueId))).toBeLessThan(2600);
  });

  it.each(first)('%s: the speakers stand on a USM module (arched plan) or on a fitted alcove unit with their tweeters at ear height, 2 to 3.5 m apart, away from corners', (slug, L) => {
    const kefs = L.items.filter((i) => i.catalogueId === 'speaker-kef-q1');
    for (const k of kefs) {
      const tweeter = bottomHeight(k, cat(k.catalogueId)) + 0.68 * k.dims.h;
      expect(tweeter).toBeGreaterThan(900);
      expect(tweeter).toBeLessThan(1150);
      const under = slug === 'arch-opening' ? 'modular-storage' : 'alcove-unit-books';
      const unit = L.items.find((u) => u.catalogueId === under && Math.abs(u.pos.y - k.pos.y) < u.dims.w / 2);
      expect(unit, 'a unit under each speaker').toBeTruthy();
      if (slug !== 'arch-opening') expect(k.params?.lift).toBe(900);
      expect(k.pos.x).toBeGreaterThan(100);
    }
    const spacing = Math.abs(kefs[0].pos.y - kefs[1].pos.y);
    expect(spacing).toBeGreaterThan(2000);
    expect(spacing).toBeLessThan(slug === 'arch-opening' ? 2500 : 3500);
  });

  it.each(first)('%s: USM units are whole modules (750 x 750 x 370)', (_slug, L) => {
    for (const u of L.items.filter((i) => i.catalogueId === 'modular-storage')) {
      const cols = u.params?.cols ?? 1;
      const rows = u.params?.rows ?? 1;
      expect(u.dims.w).toBe(750 * cols);
      expect(u.dims.d).toBe(370);
      expect(u.dims.h).toBe(750 * rows + 30);
    }
  });

  it('dining in the living room: a table with a bench each side in the middle of the living end; dining in the kitchen: the table straddles the old partition line, a bench on the glass wall', () => {
    const living = first.find(([s]) => s === 'dining-in-living')![1];
    const t = one(living, 'table-dining');
    expect(t.pos.y).toBeGreaterThan(4300);
    expect(living.items.filter((i) => i.catalogueId === 'bench-seat' && i.pos.y > 4300)).toHaveLength(2);
    const kitchen = first.find(([s]) => s === 'dining-in-kitchen')![1];
    const k = one(kitchen, 'table-dining');
    expect(k.pos.y - 850).toBeLessThan(3370);
    expect(k.pos.y + 850).toBeGreaterThan(3370);
    const bench = kitchen.items.find((i) => i.catalogueId === 'bench-seat')!;
    expect(bench.pos.x).toBeGreaterThan(2500); // along the glass wall at x 2810
  });

  it('the lift parameter raises a piece and its heights follow', () => {
    const k = one(first[0][1], 'speaker-kef-q1');
    const parts = itemParts(k, cat('speaker-kef-q1'));
    const rest = itemParts({ ...k, params: undefined }, cat('speaker-kef-q1'));
    expect(parts[0].pos[1] - rest[0].pos[1]).toBe(900);
  });

  it('half-landing: finished in place with the same walls, door and fixtures, beige stacked tile and a sage guest WC', () => {
    const idea = IDEAS.find((i) => i.floor === 'half')!;
    const L = buildIdea(idea, floorOf(idea)).level;
    const base = halfLandingBase(floorOf(idea)).finish().level;
    expect(L.walls.length).toBe(base.walls.length);
    expect(L.walls.flatMap((w) => w.openings).length).toBe(base.walls.flatMap((w) => w.openings).length);
    for (const id of ['wc', 'shower-walkin', 'vanity', 'utility-tall', 'towel-rail']) expect(L.items.some((i) => i.catalogueId === id), id).toBe(true);
    const room = (name: string) => L.rooms.find((r) => r.name === name)!;
    expect(room('Shower room').wallFinish).toBe('wall-tile-beige-stacked');
    expect(room('Guest WC').wallFinish).toBe('paint-sage');
  });

  it('second floor: finished in place with the oak desk-front wall bed, shelving, the open wardrobe and blush bedroom 1 with a bed', () => {
    const idea = IDEAS.find((i) => i.floor === 'second')!;
    const L = buildIdea(idea, floorOf(idea)).level;
    expect(L.items.some((i) => i.catalogueId === 'bed-murphy-desk')).toBe(true);
    for (const id of ['chair-desk', 'bookcase', 'bed-double', 'drawers-chest', 'drawer-bench', 'hanging-rail', 'understairs-doors']) expect(L.items.some((i) => i.catalogueId === id), id).toBe(true);
    expect(L.rooms.some((r) => r.wallFinish === 'paint-blush')).toBe(true);
  });

  it('loft: the media room fits under the real roof: nothing is taller than the slope above it, and the door swing is clear', () => {
    const L = build('loft', 'media-room');
    const tv = one(L, 'tv-lg-c9-pedestal');
    const togo = one(L, 'sofa-togo-2');
    // Along the ridge: the Togo faces the screen from the east, and both sit on the strip.
    expect(togo.pos.x).toBeGreaterThan(tv.pos.x + 1400);
    expect(Math.abs(togo.pos.y - tv.pos.y)).toBeLessThan(80);
    for (const it of L.items.filter((i) => cat(i.catalogueId).category !== 'structure' && !i.catalogueId.startsWith('rug'))) {
      const fp = footprint(it, cat(it.catalogueId));
      const low = Math.min(...fp.map((p) => loftHeightAt(p.y)));
      expect(topHeight(it, cat(it.catalogueId)), `${it.catalogueId} at ${Math.round(it.pos.x)}, ${Math.round(it.pos.y)}`).toBeLessThanOrEqual(low + 1);
    }
    // The stair door's swing (hinged at y 2380, 750 wide) is clear of the Togo.
    const fp = footprint(togo, cat(togo.catalogueId));
    expect(Math.min(...fp.map((p) => Math.hypot(Math.max(0, 3070 - p.x), Math.max(0, p.y - 2380))))).toBeGreaterThan(750);
    expect(L.items.some((i) => i.catalogueId === 'modular-storage')).toBe(true);
  });

  it('loft: the roof is 0.5 m at the knee walls, 2.05 m along the ridge, and the standing strip is half a metre deep', () => {
    expect(loftHeightAt(1580)).toBe(500);
    expect(loftHeightAt(4680)).toBe(500);
    expect(loftHeightAt(3130)).toBe(2050);
    let strip = 0;
    for (let y = 1580; y <= 4680; y += 5) if (loftHeightAt(y) >= 1900) strip += 5;
    expect(strip).toBeGreaterThan(450);
    expect(strip).toBeLessThan(540);
  });
});

describe('loft media room on an older loft', () => {
  it('starts from the measured loft when the saved loft is the first full-footprint guess', async () => {
    const { buildLoftV1: buildSeedLoftV1 } = await import('../seedLoftV1');
    const { loftMediaRoom, hasMeasuredLoftShape } = await import('./loft');
    const { buildLoft } = await import('../seed');
    const old = buildSeedLoftV1();
    expect(hasMeasuredLoftShape(old)).toBe(false);
    expect(hasMeasuredLoftShape(buildLoft())).toBe(true);
    const L = loftMediaRoom(old).finish().level;
    expect(hasMeasuredLoftShape(L)).toBe(true);
  });
});
