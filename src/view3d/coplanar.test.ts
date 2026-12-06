import { describe, expect, it } from 'vitest';
import { buildLevel } from './sceneBuild';
import { findCoplanarOverlaps } from './coplanar';
import { buildSeedProject } from '../model/seed';
import { blankLevel } from '../geometry/testUtils';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { makeOpening } from '../geometry/openings';
import { syncRooms } from '../geometry/rooms';
import { rugLifts } from './rugStack';
import { DEPTH, depthRange, wallDepth } from './depthOrder';
import { CATALOGUE } from '../catalogue/items';
import type { Level, Project } from '../model/types';

const keyed = (level: Level, project: Project, cut?: number) => buildLevel(level, project, { cutHeight: cut }).meshes.map((m) => ({ ...m, key: `${level.name}/${m.key}` }));
const describeOverlaps = (o: ReturnType<typeof findCoplanarOverlaps>) => o.map((x) => `${x.a} ~ ${x.b} @ ${x.at.map((v) => v.toFixed(2))}`);

describe('no two surfaces share a plane (the seed flat)', () => {
  const project = buildSeedProject();
  for (const cut of [undefined, 1200]) {
    it(`every floor, ${cut ? 'cut-away' : 'full height'}`, () => {
      const meshes = project.levels.flatMap((l) => keyed(l, project, cut));
      expect(describeOverlaps(findCoplanarOverlaps(meshes))).toEqual([]);
    });
  }
});

function box(L: Level, x0: number, y0: number, x1: number, y1: number) {
  const p = defaultWallProps();
  addWall(L, { x: x0, y: y0 }, { x: x1, y: y0 }, p);
  addWall(L, { x: x1, y: y0 }, { x: x1, y: y1 }, p);
  addWall(L, { x: x1, y: y1 }, { x: x0, y: y1 }, p);
  addWall(L, { x: x0, y: y1 }, { x: x0, y: y0 }, p);
}

const piece = (id: string, catalogueId: string, x: number, y: number, rotationDeg = 0) => {
  const cat = CATALOGUE.find((c) => c.id === catalogueId)!;
  return { id, catalogueId, pos: { x, y }, rotationDeg, dims: { ...cat.defaultDims } };
};

describe('no two surfaces share a plane (a stress room)', () => {
  // A 6 x 5 m room with a free-standing cubicle inside, a door, a window, layered rugs and pieces against the walls.
  const L = blankLevel();
  box(L, 0, 0, 6000, 5000);
  box(L, 3500, 2000, 4800, 3300);
  syncRooms(L);
  const big = L.rooms.find((r) => r.boundary.some((id) => L.nodes.find((n) => n.id === id)!.pos.x === 0))!;
  const cubicle = L.rooms.find((r) => r !== big)!;
  big.name = 'Living room';
  big.floorFinish = 'floor-pale-oak';
  cubicle.name = 'Bathroom';
  cubicle.floorFinish = 'floor-walnut';
  L.walls[0].openings.push(makeOpening('door', 1000, 800));
  L.walls[1].openings.push(makeOpening('window', 1500, 1200));
  L.items.push(piece('rug1', 'rug', 1800, 2500), piece('rug2', 'rug-round', 1800, 2500), piece('rug3', 'rug', 1600, 2400, 90));
  L.items.push(piece('sofa', 'sofa-2', 1200, 4500), piece('bookcase', 'bookcase', 250, 2000, 90));
  const project: Project = { version: 1, name: 'Stress', levels: [L], catalogueOverrides: [] };

  it('is a real test: two rooms, one inside the other', () => {
    expect(L.rooms.length).toBe(2);
    expect(L.items.every((i) => CATALOGUE.some((c) => c.id === i.catalogueId))).toBe(true);
  });

  it('floors of an inner room are left out of the outer floor, and nothing else overlaps', () => {
    for (const cut of [undefined, 1200]) expect(describeOverlaps(findCoplanarOverlaps(keyed(L, project, cut)))).toEqual([]);
  });

  it('lays a rug over a bigger rug 10 mm higher each time', () => {
    const lifts = rugLifts(L, project);
    // Three rugs on top of each other: the first stays on the floor, the others stack 10 mm apart.
    expect([...lifts.values()].sort((a, b) => a - b)).toEqual([10, 20]);
  });
});

describe('depth layers', () => {
  it('wall colours take different layers, at least 4 units apart, and stay under woodwork', () => {
    const depths = ['wall-a', 'wall-b', 'wall-c'].map(wallDepth);
    expect(new Set(depths).size).toBe(3);
    for (const d of depths) {
      expect(d).toBeLessThan(0);
      expect(d).toBeGreaterThan(DEPTH.woodwork);
    }
    expect(Math.abs(depths[0] - depths[1])).toBeGreaterThanOrEqual(4);
  });

  it('overlays on the floor and walls sit above every piece', () => {
    expect(DEPTH.heatmap).toBeLessThan(DEPTH.piece);
    expect(DEPTH.faceHighlight).toBeLessThan(DEPTH.heatmap);
    expect(DEPTH.piece).toBeLessThan(DEPTH.stair);
    expect(DEPTH.stair).toBeLessThan(DEPTH.door);
  });

  it('keeps the near plane out as far as the view allows, and never under 10 cm', () => {
    expect(depthRange().near).toBe(0.1);
    expect(depthRange(20).near).toBeCloseTo(0.4, 5);
    expect(depthRange(2).near).toBe(0.1);
    expect(depthRange(500).near).toBe(1);
    expect(depthRange(500).far).toBeGreaterThan(1900);
  });
});
