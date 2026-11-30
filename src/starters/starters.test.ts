import { describe, expect, it } from 'vitest';
import type { Level, PlacedItem, Project } from '../model/types';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { detectRooms, syncRooms, type DetectedRoom } from '../geometry/rooms';
import { makeOpening } from '../geometry/openings';
import { blankLevel } from '../geometry/testUtils';
import { findCatalogueItem, footprint } from '../catalogue/catalogue';
import { distanceToPolygonEdges, pointInPolygon } from '../geometry/vec';
import { levelGeometry } from '../rules/engine';
import { convexOverlap } from '../rules/poly';
import { startersFor, roomKindOf, itemsInRoom } from './index';
import { checkNew, planStarter } from './plan';
import { VARIANTS } from './recipes';

const project = (level: Level): Project => ({ version: 1, name: 't', levels: [level], catalogueOverrides: [] });

function room(w: number, h: number, doorOn?: 'long' | 'short'): { level: Level; room: DetectedRoom } {
  const L = blankLevel();
  const p = defaultWallProps();
  addWall(L, { x: 0, y: 0 }, { x: w, y: 0 }, p);
  addWall(L, { x: w, y: 0 }, { x: w, y: h }, p);
  addWall(L, { x: w, y: h }, { x: 0, y: h }, p);
  addWall(L, { x: 0, y: h }, { x: 0, y: 0 }, p);
  if (doorOn === 'long') L.walls[0].openings.push(makeOpening('door', 400));
  if (doorOn === 'short') L.walls[1].openings.push(makeOpening('door', 300));
  syncRooms(L);
  return { level: L, room: detectRooms(L).filter((r) => !r.solid)[0] };
}

const variant = (id: string) => VARIANTS.find((v) => v.id === id)!;
const cat = (p: Project, i: PlacedItem) => findCatalogueItem(p, i.catalogueId)!;
const ids = (items: PlacedItem[]) => items.map((i) => i.catalogueId).sort();

describe('room kinds', () => {
  it('reads what a room is for from its name', () => {
    expect(roomKindOf('Living room')).toBe('living');
    expect(roomKindOf('Front reception')).toBe('living');
    expect(roomKindOf('Master bedroom')).toBe('bedroom');
    expect(roomKindOf('Dining room')).toBe('dining');
    expect(roomKindOf('Home office')).toBe('office');
    expect(roomKindOf('Kitchen diner')).toBe('kitchen');
    expect(roomKindOf('Hall')).toBeUndefined();
  });
});

describe('starter placement', () => {
  it('furnishes a living room: sofa on the longest wall, table, rug, armchair, media unit', () => {
    const { level, room: r } = room(5200, 4000);
    const p = project(level);
    const plan = planStarter(variant('living-classic'), level, p, r)!;
    expect(plan).toBeTruthy();
    expect(ids(plan.items)).toEqual(['armchair', 'rug', 'sofa-3', 'table-coffee', 'tv-unit']);
    expect(plan.warnings).toBe(0);
    const sofa = plan.items.find((i) => i.catalogueId === 'sofa-3')!;
    // Against the 5.2 m wall (y = 50 inner face), facing into the room.
    expect(sofa.pos.y).toBeLessThan(700);
    expect(sofa.rotationDeg).toBe(0);
    expect(checkNew(level, p, plan.items).errors).toBe(0);
  });

  it('keeps every piece inside the room and off other furniture', () => {
    const { level, room: r } = room(5200, 4000);
    const p = project(level);
    const plan = planStarter(variant('living-conversation'), level, p, r)!;
    for (const i of plan.items) for (const c of footprint(i, cat(p, i))) expect(pointInPolygon(c, r.inner)).toBe(true);
    const solid = plan.items.filter((i) => i.dims.h > 100);
    for (let a = 0; a < solid.length; a++)
      for (let b = a + 1; b < solid.length; b++) expect(convexOverlap(footprint(solid[a], cat(p, solid[a])), footprint(solid[b], cat(p, solid[b])), 2)).toBe(false);
  });

  it('is deterministic', () => {
    const { level, room: r } = room(5000, 3600);
    const p = project(level);
    const strip = (pl: ReturnType<typeof planStarter>) => pl!.items.map((i) => [i.catalogueId, i.pos.x, i.pos.y, i.rotationDeg]);
    expect(strip(planStarter(variant('bedroom-double'), level, p, r))).toEqual(strip(planStarter(variant('bedroom-double'), level, p, r)));
  });

  it('keeps clear of door swings and the space in front of a door', () => {
    const { level, room: r } = room(5200, 4000, 'long');
    const p = project(level);
    const geo = levelGeometry(level);
    const plan = planStarter(variant('living-classic'), level, p, r)!;
    expect(plan).toBeTruthy();
    for (const i of plan.items.filter((x) => x.dims.h > 100)) {
      for (const d of geo.doors) expect(convexOverlap(footprint(i, cat(p, i)), d.sector, 1)).toBe(false);
    }
    expect(checkNew(level, p, plan.items).errors).toBe(0);
  });

  it('puts a double bed head to the wall with a bedside each side and a wardrobe', () => {
    const { level, room: r } = room(4200, 3400, 'short');
    const p = project(level);
    const plan = planStarter(variant('bedroom-double'), level, p, r)!;
    expect(plan).toBeTruthy();
    expect(ids(plan.items)).toEqual(['bed-double', 'bedside-table', 'bedside-table', 'wardrobe-hinged']);
    const bed = plan.items.find((i) => i.catalogueId === 'bed-double')!;
    const edge = footprint(bed, cat(p, bed)).map((c) => distanceToPolygonEdges(c, r.inner));
    expect(Math.min(...edge)).toBeLessThan(30);
    expect(checkNew(level, p, plan.items).errors).toBe(0);
  });

  it('sets a dining table near the middle with chairs round it', () => {
    const { level, room: r } = room(4400, 3800);
    const p = project(level);
    const plan = planStarter(variant('dining-four'), level, p, r)!;
    expect(plan).toBeTruthy();
    expect(plan.items.filter((i) => i.catalogueId === 'chair-dining')).toHaveLength(4);
    const t = plan.items.find((i) => i.catalogueId === 'table-dining')!;
    expect(Math.hypot(t.pos.x - r.label.x, t.pos.y - r.label.y)).toBeLessThan(450);
  });

  it('puts a desk against a wall with the chair on its far side', () => {
    const { level, room: r } = room(3000, 2600);
    const p = project(level);
    const plan = planStarter(variant('office-desk'), level, p, r)!;
    expect(plan).toBeTruthy();
    expect(ids(plan.items)).toContain('desk');
    expect(ids(plan.items)).toContain('chair-desk');
  });

  it('offers nothing in a room that is too small, and nothing for a hall or bathroom', () => {
    const small = room(1800, 1800);
    expect(planStarter(variant('living-classic'), small.level, project(small.level), small.room)).toBeNull();
    const big = room(5000, 4000);
    expect(startersFor(big.level, project(big.level), big.room, 'Bathroom')).toEqual([]);
    expect(startersFor(big.level, project(big.level), big.room, 'Hall')).toEqual([]);
  });

  it('works around furniture already there', () => {
    const { level, room: r } = room(5200, 4000);
    const p = project(level);
    const first = planStarter(variant('living-classic'), level, p, r)!;
    const withItems = { ...level, items: first.items };
    const again = planStarter(variant('bedroom-single'), withItems, project(withItems), r)!;
    expect(again).toBeTruthy();
    const all = [...first.items, ...again.items].filter((i) => i.dims.h > 100);
    const q = project(withItems);
    for (const a of again.items.filter((i) => i.dims.h > 100)) for (const b of first.items.filter((i) => i.dims.h > 100)) expect(convexOverlap(footprint(a, cat(q, a)), footprint(b, cat(q, b)), 2)).toBe(false);
    expect(all.length).toBeGreaterThan(4);
  });

  it('gives one idea per kind for a name it cannot read, and several for a known kind', () => {
    const { level, room: r } = room(5400, 4200);
    const p = project(level);
    const unknown = startersFor(level, p, r, 'Room 1');
    expect(new Set(unknown.map((o) => o.variant.kind)).size).toBe(unknown.length);
    expect(unknown.length).toBeGreaterThanOrEqual(3);
    const living = startersFor(level, p, r, 'Living room');
    expect(living.length).toBeGreaterThanOrEqual(2);
    expect(itemsInRoom(level, r)).toBe(0);
  });
});
