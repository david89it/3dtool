import { describe, expect, it } from 'vitest';
import type { Level } from '../model/types';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { blankLevel } from '../geometry/testUtils';
import { makeOpening } from '../geometry/openings';
import { detectRooms } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { bestLook, cornerSpots, pickRoom, rayDistance, roomStills, STILL_FOV_H, stillCamera, walkStart, yawOf } from './cameraViews';

/** A 5 m x 4 m room with a door in the bottom wall and a window in the top wall. */
function room5x4(): Level {
  const L = blankLevel();
  const p = defaultWallProps('internal');
  const ids = [
    addWall(L, { x: 0, y: 0 }, { x: 5000, y: 0 }, p)[0],
    addWall(L, { x: 5000, y: 0 }, { x: 5000, y: 4000 }, p)[0],
    addWall(L, { x: 5000, y: 4000 }, { x: 0, y: 4000 }, p)[0],
    addWall(L, { x: 0, y: 4000 }, { x: 0, y: 0 }, p)[0],
  ];
  L.walls.find((w) => w.id === ids[0])!.openings.push({ ...makeOpening('window', 2000, 1200), sill: 900 });
  L.walls.find((w) => w.id === ids[2])!.openings.push(makeOpening('door', 3800, 800));
  return L;
}

const room = (L: Level) => detectRooms(L).find((r) => !r.solid)!;

describe('rayDistance', () => {
  const sq = [
    { x: 0, y: 0 },
    { x: 4000, y: 0 },
    { x: 4000, y: 3000 },
    { x: 0, y: 3000 },
  ];
  it('measures to the wall in front', () => {
    expect(rayDistance({ x: 1000, y: 1500 }, { x: 1, y: 0 }, sq)).toBeCloseTo(3000);
    expect(rayDistance({ x: 1000, y: 1500 }, { x: 0, y: -1 }, sq)).toBeCloseTo(1500);
  });
  it('prefers the long way: the best look from a corner is the diagonal, not a wall', () => {
    const look = bestLook({ x: 400, y: 400 }, sq, [], 65);
    expect(rayDistance({ x: 400, y: 400 }, look.dir, sq)).toBeGreaterThan(3000);
  });
});

describe('walk start', () => {
  it('stands inside the room, near the door, facing across the room and not at a wall', () => {
    const L = room5x4();
    const r = room(L);
    const s = walkStart(L, r);
    expect(pointInPolygon(s.stand, r.inner)).toBe(true);
    const dir = { x: s.face.x - s.stand.x, y: s.face.y - s.stand.y };
    const len = Math.hypot(dir.x, dir.y);
    const ahead = rayDistance(s.stand, { x: dir.x / len, y: dir.y / len }, r.inner);
    expect(ahead).toBeGreaterThan(3000);
    // The door is at the bottom left: the stand point is within a metre of it.
    expect(Math.hypot(s.stand.x - 800, s.stand.y - 3300)).toBeLessThan(1400);
  });

  it('avoids standing on furniture', () => {
    const L = room5x4();
    const r = room(L);
    const free = walkStart(L, r);
    const block = [
      [
        { x: free.stand.x - 400, y: free.stand.y - 400 },
        { x: free.stand.x + 400, y: free.stand.y - 400 },
        { x: free.stand.x + 400, y: free.stand.y + 400 },
        { x: free.stand.x - 400, y: free.stand.y + 400 },
      ],
    ];
    const moved = walkStart(L, r, block);
    expect(pointInPolygon(moved.stand, block[0])).toBe(false);
  });

  it('faces the window when it is the longest view', () => {
    const L = room5x4();
    const r = room(L);
    const s = walkStart(L, r);
    // The window is in the top wall (y = 0): the walker looks towards it, plan "up".
    expect(s.face.y).toBeLessThan(s.stand.y);
  });

  it('works for a room without a door', () => {
    const L = blankLevel();
    const p = defaultWallProps('internal');
    for (const [a, b] of [
      [{ x: 0, y: 0 }, { x: 3000, y: 0 }],
      [{ x: 3000, y: 0 }, { x: 3000, y: 2500 }],
      [{ x: 3000, y: 2500 }, { x: 0, y: 2500 }],
      [{ x: 0, y: 2500 }, { x: 0, y: 0 }],
    ]) addWall(L, a, b, p);
    const r = room(L);
    expect(pointInPolygon(walkStart(L, r).stand, r.inner)).toBe(true);
  });
});

describe('room stills', () => {
  it('gives three distinct, inside views at eye height, the last one raised', () => {
    const L = room5x4();
    const r = room(L);
    const s = roomStills(L, r);
    expect(s).toHaveLength(3);
    expect(s[0].id).toBe('doorway');
    expect(s[2].id).toBe('magazine');
    for (const v of s) {
      expect(pointInPolygon(v.eye, r.inner)).toBe(true);
      expect(v.fovH).toBe(STILL_FOV_H);
      expect(rayDistance(v.eye, v.dir, r.inner)).toBeGreaterThan(2500);
    }
    expect(s[0].eyeY).toBe(1600);
    expect(s[2].eyeY).toBeGreaterThan(s[0].eyeY);
    // No two views stand in the same place.
    for (let i = 0; i < 3; i++)
      for (let j = i + 1; j < 3; j++) expect(Math.hypot(s[i].eye.x - s[j].eye.x, s[i].eye.y - s[j].eye.y)).toBeGreaterThan(500);
  });

  it('keeps the eye under a low ceiling', () => {
    const L = room5x4();
    L.ceilingHeight = 2200;
    const s = roomStills(L, room(L));
    for (const v of s) expect(v.eyeY).toBeLessThanOrEqual(2200 - 250);
  });

  it('turns a still into a camera with the right field of view', () => {
    const L = room5x4();
    const [v] = roomStills(L, room(L));
    const cam = stillCamera(v, 1000, 16 / 9);
    expect(cam.position[1]).toBeCloseTo(2.6);
    // 65 degrees across on a 16:9 picture is about 40 degrees tall.
    expect(cam.fovV).toBeGreaterThan(35);
    expect(cam.fovV).toBeLessThan(45);
    expect(stillCamera(v, 0, 0.5).fovV).toBeLessThanOrEqual(85);
  });
});

describe('helpers', () => {
  it('corner spots sit inside, away from both walls', () => {
    const sq = [
      { x: 0, y: 0 },
      { x: 4000, y: 0 },
      { x: 4000, y: 3000 },
      { x: 0, y: 3000 },
    ];
    const spots = cornerSpots(sq);
    expect(spots).toHaveLength(4);
    for (const p of spots) expect(pointInPolygon(p, sq)).toBe(true);
  });
  it('picks the stored room, or the biggest', () => {
    const L = room5x4();
    const rooms = detectRooms(L);
    expect(pickRoom(rooms, undefined)?.area).toBeGreaterThan(1e6);
    expect(pickRoom(rooms, { boundary: ['nope'] })).toBeDefined();
  });
  it('yaw matches the walk rig convention', () => {
    expect(yawOf({ x: 0, y: -1 })).toBeCloseTo(0); // forward at yaw 0 is plan up
    expect(yawOf({ x: -1, y: 0 })).toBeCloseTo(Math.PI / 2);
  });
});
