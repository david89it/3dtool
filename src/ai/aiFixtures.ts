// Small floors for the AI tests (unit and e2e): a room with a door, and two rooms side by side.

import type { Level, Project } from '../model/types';
import { blankLevel } from '../geometry/testUtils';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { makeOpening } from '../geometry/openings';
import { syncRooms } from '../geometry/rooms';

/** A closed rectangle of 100 mm walls from (x0,y0) to (x1,y1); inside faces are 50 mm in. */
function box(L: Level, x0: number, y0: number, x1: number, y1: number): void {
  const p = defaultWallProps();
  addWall(L, { x: x0, y: y0 }, { x: x1, y: y0 }, p);
  addWall(L, { x: x1, y: y0 }, { x: x1, y: y1 }, p);
  addWall(L, { x: x1, y: y1 }, { x: x0, y: y1 }, p);
  addWall(L, { x: x0, y: y1 }, { x: x0, y: y0 }, p);
}

/** One 4 x 4 m room named "Living room" with a door in its bottom wall (x 2800 to 3600; that wall is drawn right to left). */
export function livingRoomLevel(): Level {
  const L = blankLevel();
  box(L, 0, 0, 4000, 4000);
  syncRooms(L);
  L.rooms[0].name = 'Living room';
  const bottom = L.walls.find((w) => w.id && L.nodes.find((n) => n.id === w.a)?.pos.y === 4000 && L.nodes.find((n) => n.id === w.b)?.pos.y === 4000);
  if (bottom) bottom.openings.push(makeOpening('door', 400, 800));
  return L;
}

/** A kitchen (left, 3 x 3 m) and a bedroom (right, 3 x 3 m) that share a wall. */
export function twoRoomLevel(): Level {
  const L = blankLevel();
  box(L, 0, 0, 3000, 3000);
  const p = defaultWallProps();
  addWall(L, { x: 3000, y: 0 }, { x: 6000, y: 0 }, p);
  addWall(L, { x: 6000, y: 0 }, { x: 6000, y: 3000 }, p);
  addWall(L, { x: 6000, y: 3000 }, { x: 3000, y: 3000 }, p);
  syncRooms(L);
  const left = L.rooms.find((r) => r.boundary.length && L.nodes.find((n) => n.id === r.boundary[0])!.pos.x <= 3000 && r.boundary.every((id) => L.nodes.find((n) => n.id === id)!.pos.x <= 3000));
  (left ?? L.rooms[0]).name = 'Kitchen';
  (L.rooms.find((r) => r !== (left ?? L.rooms[0])) ?? L.rooms[1]).name = 'Bedroom';
  return L;
}

export function projectOf(level: Level): Project {
  return { version: 1, name: 'Test', levels: [level], catalogueOverrides: [] };
}
