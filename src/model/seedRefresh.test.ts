import { describe, expect, it } from 'vitest';
import { LEVEL_IDS, SEED_REVISION, buildLoft, buildSeedLevel, buildSeedProject } from './seed';
import { detectRooms } from '../geometry/rooms';
import { slopeZones, zoneHeightAt } from '../geometry/roof';
import { pointInPolygon } from '../geometry/vec';
import { buildLoftV1 } from './seedLoftV1';
import { buildLoftV2 } from './seedLoftV2';
import { LOFT_ROOF_LAYOUT, loftIsUntouched, refreshSeed } from './seedRefresh';
import { repairProject } from './repair';
import { optionsOf, activeOf } from './schemes';
import type { Project } from './types';

/** A plan as an older version saved it: the old loft and floors, no revision, round-tripped through JSON like IndexedDB. */
function oldSavedPlan(): Project {
  const p = buildSeedProject();
  const i = p.levels.findIndex((l) => l.id === LEVEL_IDS.loft);
  p.levels[i] = buildLoftV1();
  for (const id of [LEVEL_IDS.first, LEVEL_IDS.half, LEVEL_IDS.second]) p.levels[p.levels.findIndex((l) => l.id === id)] = buildSeedLevel(id, false);
  delete p.seedRevision;
  return repairProject(JSON.parse(JSON.stringify(p))).project;
}

describe("refreshSeed, the owner's measurements", () => {
  const wallXs = (l: { walls: { a: string }[]; nodes: { id: string; pos: { x: number } }[] }) => l.walls.map((w) => l.nodes.find((n) => n.id === w.a)!.pos.x);

  it('moves the cupboard wall, the landing wall and the chimney breasts, and the ceiling of the first floor', () => {
    const { project } = refreshSeed(oldSavedPlan());
    const half = project.levels.find((l) => l.id === LEVEL_IDS.half)!;
    expect(wallXs(half)).toContain(3370);
    expect(wallXs(half)).not.toContain(3507);
    const door = half.walls.find((w) => w.openings.some((o) => o.type === 'door' && half.nodes.find((n) => n.id === w.a)!.pos.x === 3370));
    expect(door).toBeTruthy();
    expect(project.levels.find((l) => l.id === LEVEL_IDS.first)!.ceilingHeight).toBe(2600);
    const chim = (id: string) => project.levels.find((l) => l.id === id)!.items.filter((i) => i.catalogueId === 'chimney-breast').map((i) => [Math.round(i.pos.y - i.dims!.w! / 2), Math.round(i.pos.y + i.dims!.w! / 2)]);
    expect(chim(LEVEL_IDS.first)).toEqual([[1010, 2630], [4520, 5800]]);
    expect(chim(LEVEL_IDS.second)).toEqual([[1000, 2350], [4380, 6020]]);
    expect(wallXs(project.levels.find((l) => l.id === LEVEL_IDS.second)!)).not.toContain(2860);
  });

  it('adds "<Floor> · measured" for a floor she has edited and leaves hers alone', () => {
    const saved = oldSavedPlan();
    saved.levels.find((l) => l.id === LEVEL_IDS.second)!.items.push({ id: 'mine', catalogueId: 'rug', pos: { x: 2000, y: 5000 }, rotationDeg: 0 } as never);
    const { project, notices } = refreshSeed(saved);
    const opts = optionsOf(project, LEVEL_IDS.second);
    expect(opts.map((o) => o.scheme?.name)).toEqual(['Layout A', 'Second floor · measured']);
    expect(opts[0].items.some((i) => i.id === 'mine')).toBe(true);
    expect(wallXs(opts[0])).toContain(2860);
    expect(wallXs(opts[1])).toContain(2770);
    expect(activeOf(project, LEVEL_IDS.second)!.id).toBe(LEVEL_IDS.second);
    expect(notices.join(' ')).toMatch(/second floor is unchanged/);
    expect(project.levels.find((l) => l.id === LEVEL_IDS.half)!.walls.length).toBeGreaterThan(0);
  });
});

describe('refreshSeed, the loft roof from the photo', () => {
  /** A plan saved with revision 2 or 3: the loft with the guessed roof, floors already measured. */
  function v2Plan(): Project {
    const p = buildSeedProject();
    p.levels[p.levels.findIndex((l) => l.id === LEVEL_IDS.loft)] = buildLoftV2();
    p.seedRevision = 3;
    return repairProject(JSON.parse(JSON.stringify(p))).project;
  }
  const kneeOf = (l: { rooms: { slopes?: { kneeHeight: number; pitchDeg: number }[] }[] }) => l.rooms.find((r) => r.slopes)!.slopes!;

  it('the old guessed loft had 1.0 m knee walls at 35 degrees; the new one has 0.5 m at 47 degrees and a 2.05 m ridge', () => {
    expect(kneeOf(buildLoftV2()).map((s) => [s.kneeHeight, s.pitchDeg])).toEqual([[1000, 35], [1000, 35]]);
    const now = buildLoft();
    expect(kneeOf(now).map((s) => [s.kneeHeight, s.pitchDeg])).toEqual([[500, 47], [500, 47]]);
    expect(now.ceilingHeight).toBe(2050);
  });

  it('the standing strip (1.9 m or more) is about half a metre deep along the ridge', () => {
    const loft = buildLoft();
    const d = detectRooms(loft).find((r) => !r.solid && r.inner.some((p) => p.x > 4000) && pointInPolygon({ x: 1500, y: 3130 }, r.inner))!;
    const zones = slopeZones(loft, [d]);
    const h = (y: number) => zoneHeightAt(zones, { x: 1500, y })!;
    expect(h(3130)).toBe(2050);
    expect(h(1600)).toBeLessThan(560);
    let strip = 0;
    for (let y = 1600; y < 4660; y += 5) if (h(y) >= 1900) strip += 5;
    expect(strip).toBeGreaterThan(450);
    expect(strip).toBeLessThan(540);
  });

  it('replaces a loft that is still the revision 2 or 3 one, in place', () => {
    const saved = v2Plan();
    expect(loftIsUntouched(saved)).toBe(true);
    const { project, notices } = refreshSeed(saved);
    const loft = project.levels.find((l) => l.id === LEVEL_IDS.loft)!;
    expect(project.levels).toHaveLength(5);
    expect(kneeOf(loft)[0].kneeHeight).toBe(500);
    expect(project.seedRevision).toBe(SEED_REVISION);
    expect(notices.join(' ')).toMatch(/real roof shape/);
  });

  it('keeps an edited loft and adds "Loft · roof shape from photo" next to it', () => {
    const saved = v2Plan();
    saved.levels.find((l) => l.id === LEVEL_IDS.loft)!.items.push({ id: 'mine', catalogueId: 'rug', pos: { x: 1500, y: 3100 }, rotationDeg: 0 } as never);
    expect(loftIsUntouched(saved)).toBe(false);
    const { project } = refreshSeed(saved);
    const opts = optionsOf(project, LEVEL_IDS.loft);
    expect(opts.map((o) => o.scheme?.name)).toEqual(['Layout A', LOFT_ROOF_LAYOUT]);
    expect(opts[0].items.some((i) => i.id === 'mine')).toBe(true);
    expect(kneeOf(opts[0])[0].kneeHeight).toBe(1000);
    expect(kneeOf(opts[1])[0].kneeHeight).toBe(500);
  });
});

describe('refreshSeed', () => {
  it('replaces a loft that was never edited with the measured one, in place', () => {
    const saved = oldSavedPlan();
    expect(loftIsUntouched(saved)).toBe(true);
    const { project, notices } = refreshSeed(saved);
    const notice = notices.join(' ');
    const loft = project.levels.find((l) => l.id === LEVEL_IDS.loft)!;
    expect(loft.ceilingHeight).toBe(2050);
    expect(project.levels).toHaveLength(5);
    const second = project.levels.find((l) => l.id === LEVEL_IDS.second)!;
    expect(second.walls.some((w) => w.openings.length && project.levels && second.nodes.find((n) => n.id === w.a)!.pos.x === 2770)).toBe(true);
    expect(project.seedRevision).toBe(SEED_REVISION);
    expect(notice).toMatch(/real roof shape/);
    expect(notice).toMatch(/First floor now has your own measurements/);
    expect(second.stairs.some((s) => s.toLevelId === LEVEL_IDS.loft)).toBe(true);
  });

  it('keeps a loft she has edited and adds the measured one as an extra layout', () => {
    const saved = oldSavedPlan();
    const loft = saved.levels.find((l) => l.id === LEVEL_IDS.loft)!;
    loft.ceilingHeight = 2300; // her own measurement
    expect(loftIsUntouched(saved)).toBe(false);
    const { project, notices } = refreshSeed(saved);
    const notice = notices.join(' ');
    const opts = optionsOf(project, LEVEL_IDS.loft);
    expect(opts).toHaveLength(2);
    expect(opts[0].ceilingHeight).toBe(2300); // hers, untouched
    expect(opts[0].scheme?.name).toBe('Layout A');
    expect(opts[1].scheme?.name).toBe(LOFT_ROOF_LAYOUT);
    expect(opts[1].ceilingHeight).toBe(2050);
    expect(opts[1].id).not.toBe(LEVEL_IDS.loft);
    expect(activeOf(project, LEVEL_IDS.loft)!.id).toBe(LEVEL_IDS.loft); // hers keeps showing
    expect(notice).toMatch(/unchanged/);
  });

  it('treats a moved marker or a new item as an edit', () => {
    const a = oldSavedPlan();
    a.levels.find((l) => l.id === LEVEL_IDS.loft)!.markers![0].text += ' (checked)';
    expect(loftIsUntouched(a)).toBe(false);
    const b = oldSavedPlan();
    b.levels.find((l) => l.id === LEVEL_IDS.loft)!.stairs[0].pos.x += 10;
    expect(loftIsUntouched(b)).toBe(false);
  });

  it('does nothing twice, nothing for the new seed, and nothing for other plans', () => {
    const once = refreshSeed(oldSavedPlan()).project;
    const again = refreshSeed(once);
    expect(again.project).toBe(once);
    expect(again.notices).toEqual([]);
    const fresh = buildSeedProject();
    expect(refreshSeed(fresh).project).toBe(fresh);
    const other: Project = { version: 1, name: 'Mine', levels: [{ ...fresh.levels[0], id: 'lvl-x' }], catalogueOverrides: [] };
    expect(refreshSeed(other).project).toBe(other);
    expect(other.seedRevision).toBeUndefined();
  });

  it('does not add the extra layout again if one is already there', () => {
    const saved = oldSavedPlan();
    saved.levels.find((l) => l.id === LEVEL_IDS.loft)!.ceilingHeight = 2300;
    const once = refreshSeed(saved).project;
    const reset = { ...once, seedRevision: 1 as const };
    expect(optionsOf(refreshSeed(reset).project, LEVEL_IDS.loft)).toHaveLength(2);
  });
});
