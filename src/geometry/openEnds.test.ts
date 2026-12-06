import { describe, expect, it } from 'vitest';
import { findOpenEnds } from './openEnds';
import { blankLevel } from './testUtils';
import { addWall, defaultWallProps } from './wallGraph';
import { detectRooms } from './rooms';
import { buildSeedProject } from '../model/seed';
import type { Level } from '../model/types';

/** A 4 x 3 m room whose last wall stops `gap` mm short of the corner. */
function roomWithGap(gap: number, height?: number): Level {
  const L = blankLevel();
  const p = { ...defaultWallProps(), ...(height ? { height } : {}) };
  addWall(L, { x: 0, y: 0 }, { x: 4000, y: 0 }, p);
  addWall(L, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, p);
  addWall(L, { x: 4000, y: 3000 }, { x: 0, y: 3000 }, p);
  addWall(L, { x: 0, y: 3000 }, { x: 0, y: gap }, p);
  return L;
}

describe('unclosed loops', () => {
  it('finds nothing in a closed room', () => {
    expect(findOpenEnds(roomWithGap(0))).toEqual([]);
  });

  it('reports the loose end of a room that stops a few centimetres short, and that room has no floor', () => {
    const L = roomWithGap(150);
    expect(detectRooms(L).filter((r) => !r.solid)).toHaveLength(0);
    const ends = findOpenEnds(L);
    expect(ends).toHaveLength(2);
    const loose = ends.find((e) => e.pos.y === 150)!;
    expect(loose.pos).toEqual({ x: 0, y: 150 });
    expect(loose.target.y).toBeCloseTo(0);
    expect(loose.gap).toBeLessThan(150);
  });

  it('leaves a doorway-wide gap alone', () => {
    expect(findOpenEnds(roomWithGap(900))).toEqual([]);
  });

  it('leaves half-height walls alone (open on purpose)', () => {
    expect(findOpenEnds(roomWithGap(150, 1100))).toEqual([]);
  });

  it('leaves a spur in a room that already has a floor alone', () => {
    const L = roomWithGap(0);
    // A spur from the top wall that stops 200 mm short of the bottom wall: the room is closed and has its floor already.
    addWall(L, { x: 2000, y: 0 }, { x: 2000, y: 2750 }, defaultWallProps());
    expect(findOpenEnds(L)).toEqual([]);
  });

  it('leaves a separate set of walls alone', () => {
    const L = roomWithGap(0);
    addWall(L, { x: 4100, y: 1000 }, { x: 5000, y: 1000 }, defaultWallProps());
    addWall(L, { x: 5000, y: 1000 }, { x: 5000, y: 2200 }, defaultWallProps());
    expect(findOpenEnds(L)).toEqual([]);
  });

  it('finds none on any floor of the seed flat', () => {
    for (const l of buildSeedProject().levels) expect(findOpenEnds(l)).toEqual([]);
  });
});
