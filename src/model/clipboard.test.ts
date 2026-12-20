import { describe, expect, it } from 'vitest';
import type { Level } from './types';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { syncRooms } from '../geometry/rooms';
import { blankLevel } from '../geometry/testUtils';
import { clipboardCentre, copyItems, insideFootprint, pasteItems, pasteOffset, pieces, sourceLabel } from './clipboard';
import type { PlacedItem } from './types';

function room(): Level {
  const L = blankLevel();
  const c = [{ x: 0, y: 0 }, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, { x: 0, y: 3000 }];
  for (let i = 0; i < 4; i++) addWall(L, c[i], c[(i + 1) % 4], defaultWallProps());
  syncRooms(L);
  return L;
}

const piece = (id: string, x: number, y: number, extra: Partial<PlacedItem> = {}): PlacedItem => ({
  id,
  catalogueId: 'sofa-2',
  pos: { x, y },
  rotationDeg: 90,
  dims: { w: 1800, d: 900, h: 800 },
  ...extra,
});

describe('copy and paste furniture', () => {
  it('copies params, finish, tint, lift, rotation and locked, and pastes with fresh ids', () => {
    const src = room();
    src.name = 'First floor';
    src.items = [piece('a', 1000, 1000, { params: { lift: 400, cols: 2 }, finish: '#ff0000', tint: '#00ff00', locked: true })];
    const clip = copyItems(src, ['a'])!;
    src.items[0].pos.x = 9; // later edits to the source do not change the clipboard
    const dst = room();
    const ids = pasteItems(dst, clip, { x: 0, y: 0 });
    expect(ids).toHaveLength(1);
    expect(ids[0]).not.toBe('a');
    expect(dst.items[0]).toMatchObject({ pos: { x: 1000, y: 1000 }, rotationDeg: 90, params: { lift: 400, cols: 2 }, finish: '#ff0000', tint: '#00ff00', locked: true });
    // pasting twice gives different ids again
    const again = pasteItems(dst, clip, { x: 0, y: 0 });
    expect(new Set([...ids, ...again, 'a']).size).toBe(3);
  });

  it('keeps a group together with new ids, and leaves out a group that was only half copied', () => {
    const src = room();
    src.items = [piece('a', 500, 500), piece('b', 900, 500), piece('c', 2000, 2000)];
    src.groups = [{ id: 'g1', name: 'Sofa set', itemIds: ['a', 'b'] }];
    const whole = copyItems(src, ['a', 'b'])!;
    expect(whole.groups).toHaveLength(1);
    const half = copyItems(src, ['a', 'c'])!;
    expect(half.groups).toHaveLength(0);
    const dst = room();
    const ids = pasteItems(dst, whole, { x: 0, y: 0 });
    expect(dst.groups).toHaveLength(1);
    expect(dst.groups![0].id).not.toBe('g1');
    expect(dst.groups![0].name).toBe('Sofa set');
    expect(dst.groups![0].itemIds.sort()).toEqual([...ids].sort());
  });

  it('pastes at the same spot inside the floor, and at the view centre when outside it', () => {
    const dst = room();
    const inside = copyItems({ ...dst, items: [piece('a', 1000, 1000)] }, ['a'])!;
    expect(insideFootprint(dst, clipboardCentre(inside))).toBe(true);
    expect(pasteOffset(dst, inside, { x: 2000, y: 1500 })).toEqual({ x: 0, y: 0 });
    const outside = copyItems({ ...dst, items: [piece('a', 9000, 9000), piece('b', 9400, 9000)] }, ['a', 'b'])!;
    const off = pasteOffset(dst, outside, { x: 2000, y: 1500 });
    const ids = pasteItems(dst, outside, off);
    const xs = ids.map((id) => dst.items.find((i) => i.id === id)!.pos.x);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBe(2000);
    // relative spacing is kept
    expect(Math.max(...xs) - Math.min(...xs)).toBe(400);
  });

  it('drops a wall mount when the piece moves, keeps it when the wall exists and it stays put', () => {
    const dst = room();
    const wallId = dst.walls[0].id;
    const clip = copyItems({ ...dst, items: [piece('a', 1000, 1000, { mountedTo: { wallId, offset: 100 } })] }, ['a'])!;
    pasteItems(dst, clip, { x: 0, y: 0 });
    expect(dst.items[0].mountedTo?.wallId).toBe(wallId);
    pasteItems(dst, clip, { x: 50, y: 0 });
    expect(dst.items[1].mountedTo).toBeUndefined();
  });

  it('says where it came from, and counts pieces', () => {
    const here = room();
    here.name = 'First floor';
    const clip = copyItems({ ...room(), name: 'First floor', scheme: { group: 'g', name: 'Idea · Interior · Japandi minimal' }, items: [piece('a', 1, 1)] } as Level, ['a'])!;
    expect(sourceLabel(clip, here)).toBe('Idea · Interior · Japandi minimal');
    here.name = 'Second floor';
    expect(sourceLabel(clip, here)).toBe('First floor · Idea · Interior · Japandi minimal');
    expect(pieces(1)).toBe('1 piece');
    expect(pieces(2)).toBe('2 pieces');
  });

  it('copies nothing when no listed piece exists', () => {
    expect(copyItems(room(), ['nope'])).toBeNull();
  });
});
