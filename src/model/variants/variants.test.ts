import { describe, expect, it } from 'vitest';
import type { Level, PlacedItem, Project, Vec2 } from '../types';
import { buildSeedProject, LEVEL_IDS } from '../seed';
import { detectRooms } from '../../geometry/rooms';
import { pointInPolygon } from '../../geometry/vec';
import { CATALOGUE } from '../../catalogue/items';
import { footprint, isFloorObstacle, stateNames } from '../../catalogue/catalogue';
import { convexOverlap } from '../../rules/poly';
import { runRules } from '../../rules/engine';
import { IDEAS, buildIdea, mainOf } from './index';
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
    expect(idea.name.length).toBeLessThanOrEqual(40);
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
  /** Is there a wall piece lying along the horizontal line y between x0 and x1? */
  const wallOnLine = (L: Level, y: number, x0: number, x1: number) =>
    L.walls.filter((w) => {
      const a = L.nodes.find((n) => n.id === w.a)!.pos;
      const b = L.nodes.find((n) => n.id === w.b)!.pos;
      return Math.abs(a.y - y) < 2 && Math.abs(b.y - y) < 2 && Math.min(a.x, b.x) >= x0 - 2 && Math.max(a.x, b.x) <= x1 + 2;
    });

  it('first floor: open plan takes the partition out and merges the two rooms', () => {
    const { main, level } = get('first', 'open-beam');
    expect(wallOnLine(main, 3370, -115, 2860).length).toBeGreaterThan(0);
    expect(wallOnLine(level, 3370, -115, 2860)).toHaveLength(0);
    expect(level.rooms.length).toBe(main.rooms.length - 1);
    expect(level.rooms.map((r) => r.name)).toContain('Kitchen & living');
    expect(nodeAt(level, 2860, 3370)).toBeTruthy();
  });

  it('first floor: glazed sliding doors keep a glass screen with a wide sliding glazed door', () => {
    const { level } = get('first', 'glazed-sliding');
    const ws = wallOnLine(level, 3370, -115, 2860);
    expect(ws.length).toBeGreaterThan(0);
    expect(ws.every((w) => w.infill === 'glazedScreen')).toBe(true);
    const door = ws.flatMap((w) => w.openings).find((o) => o.style === 'sliding');
    expect(door?.glazed).toBe(true);
    expect(door!.width).toBeGreaterThanOrEqual(2400);
    expect(door!.width).toBeLessThanOrEqual(3000);
  });

  it('first floor: glass bricks keep solid wall, add a cased opening and a glass-brick end', () => {
    const { level } = get('first', 'glass-brick');
    const ws = wallOnLine(level, 3370, -115, 2860);
    expect(ws.some((w) => w.infill === 'glassBlock')).toBe(true);
    expect(ws.some((w) => !w.infill && w.openings.length === 0)).toBe(true);
    expect(ws.flatMap((w) => w.openings).some((o) => o.type === 'opening' && o.width >= 1100)).toBe(true);
  });

  it('first floor: the kitchen moves to the bay and the old kitchen is called the snug', () => {
    const { level } = get('first', 'kitchen-bay');
    expect(wallOnLine(level, 3370, -115, 2860).flatMap((w) => w.openings).some((o) => o.type === 'opening' && o.width >= 1500)).toBe(true);
    expect(level.rooms.map((r) => r.name)).toEqual(expect.arrayContaining(['Snug', 'Kitchen & dining']));
    expect(level.items.some((i) => i.catalogueId === 'kitchen-sink' && i.pos.y > 6000)).toBe(true);
  });

  it('half-landing: the cupboard door onto the landing is closed in every idea', () => {
    for (const slug of ['closet-wc', 'bath-alcove', 'wet-room']) {
      const { main, level } = get('half', slug);
      const wallAt = (L: Level) => L.walls.find((w) => {
        const a = L.nodes.find((n) => n.id === w.a)!.pos;
        const b = L.nodes.find((n) => n.id === w.b)!.pos;
        return a.x === 3507 && b.x === 3507 && Math.min(a.y, b.y) <= -1255 && Math.max(a.y, b.y) >= -165;
      })!;
      expect(wallAt(main).openings.length).toBe(1);
      expect(wallAt(level).openings.length).toBe(0);
    }
  });

  it('half-landing: the WC alcove is annexed (opened), or walled in 300 mm further north so the toilet has its 60 cm', () => {
    expect(get('half', 'bath-alcove').level.rooms.length).toBe(get('half', 'bath-alcove').main.rooms.length - 1);
    const closet = get('half', 'closet-wc').level;
    expect(wallOnLine(closet, -1255, 3507, 4635)).toHaveLength(0);
    const w = wallOnLine(closet, -1555, 3507, 4635);
    expect(w.flatMap((x) => x.openings).some((o) => o.style === 'bifold')).toBe(true);
    const wc = closet.items.find((i) => i.catalogueId === 'wc')!;
    expect(wc.pos.y - 325 - (-1505)).toBeGreaterThanOrEqual(600); // the pan is 650 deep against the back wall; 600 mm clear in front of it
    expect(closet.walls.some((x) => x.infill === 'glassBlock')).toBe(true);
    expect(closet.rooms.map((r) => r.name)).toEqual(expect.arrayContaining(['WC', 'Shower room']));
  });

  it('half-landing: laundry is enclosed in every idea', () => {
    for (const slug of ['closet-wc', 'bath-alcove', 'wet-room']) {
      const { level } = get('half', slug);
      expect(level.items.some((i) => i.catalogueId === 'washer-dryer' || i.catalogueId === 'utility-tall')).toBe(true);
    }
  });

  it('second floor: the wall bed with a desk is in three of the guest room ideas', () => {
    expect(IDEAS.filter((i) => i.floor === 'second' && get('second', i.slug).level.items.some((x) => x.catalogueId === 'bed-murphy-desk')).length).toBe(2);
    expect(get('second', 'morphy-desk').level.items.some((x) => x.catalogueId === 'bed-murphy-studio-h')).toBe(true);
  });

  it('second floor: glass bricks and a pocket door in the landing wall', () => {
    const { level } = get('second', 'glass-brick-light');
    const ws = level.walls.filter((w) => w.infill === 'glassBlock');
    expect(ws.length).toBe(1);
    expect(level.walls.some((w) => w.openings.some((o) => o.style === 'pocket'))).toBe(true);
  });

  it('loft: the shower room is a new walled room', () => {
    const { main, level } = get('loft', 'main-suite');
    expect(level.walls.length).toBeGreaterThan(main.walls.length);
    expect(level.rooms.map((r) => r.name)).toEqual(expect.arrayContaining(['Main bedroom', 'Shower room']));
  });
});

describe('every floor of the seed has ideas, except the ground floor', () => {
  it('counts', () => {
    expect(IDEAS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(IDEAS.map((i) => i.floor))).toEqual(new Set(['first', 'half', 'second', 'loft']));
    expect(new Set(IDEAS.map((i) => `${i.floor}/${i.name}`)).size).toBe(IDEAS.length);
    expect(mainOf).toBeTypeOf('function');
  });
});
