// The app's clipboard for furniture: copy pieces on one layout or floor, paste them on another.
// Pure functions over a level (they run inside immer recipes and in tests). The clipboard itself
// lives in the store, outside the saved plan and the undo history.

import type { Id, ItemGroup, Level, PlacedItem, Vec2 } from './types';
import { uid } from './ids';
import { layoutName } from './layouts';
import { detectRooms } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';

/** What was copied: the pieces (as they were), the groups they formed, and where they came from. */
export interface FurnitureClipboard {
  items: PlacedItem[];
  groups: ItemGroup[];
  /** The floor and layout they were copied from (ids), so a paste can tell if it is somewhere else. */
  fromLevelId: Id;
  /** Where they came from, in her words: the floor ("First floor") and the layout ("Idea · Interior · Japandi minimal"). */
  fromFloor: string;
  fromLayout: string;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** "1 piece", "2 pieces". */
export function pieces(n: number): string {
  return `${n} ${n === 1 ? 'piece' : 'pieces'}`;
}

/** Take a copy of these pieces. Groups whose members are all copied are kept (same members, so the grouping survives). */
export function copyItems(level: Level, ids: Id[]): FurnitureClipboard | null {
  const items = level.items.filter((i) => ids.includes(i.id)).map((i) => clone(i));
  if (items.length === 0) return null;
  const have = new Set(items.map((i) => i.id));
  const groups = (level.groups ?? []).filter((g) => g.itemIds.every((id) => have.has(id))).map((g) => clone(g));
  return { items, groups, fromLevelId: level.id, fromFloor: level.name, fromLayout: layoutName(level) };
}

/** Where the pieces came from, for the toast: just the layout when it is on this same floor, else floor and layout. */
export function sourceLabel(clip: FurnitureClipboard, here: Level): string {
  if (clip.fromFloor === here.name && clip.fromLayout) return clip.fromLayout;
  return [clip.fromFloor, clip.fromLayout].filter(Boolean).join(' · ');
}

/** The middle of the copied pieces. */
export function clipboardCentre(clip: FurnitureClipboard): Vec2 {
  const xs = clip.items.map((i) => i.pos.x);
  const ys = clip.items.map((i) => i.pos.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** Is this plan point inside the floor: in one of its rooms, or (no rooms yet) within its walls' bounding box. */
export function insideFootprint(level: Level, p: Vec2): boolean {
  if (level.nodes.length === 0) return false;
  const rooms = detectRooms(level);
  if (rooms.length > 0) return rooms.some((r) => pointInPolygon(p, r.inner));
  const xs = level.nodes.map((n) => n.pos.x);
  const ys = level.nodes.map((n) => n.pos.y);
  return p.x >= Math.min(...xs) && p.x <= Math.max(...xs) && p.y >= Math.min(...ys) && p.y <= Math.max(...ys);
}

/**
 * How far to shift the pasted pieces: none when their middle lands inside this floor, otherwise
 * enough to put their middle at `fallback` (the middle of the view).
 */
export function pasteOffset(level: Level, clip: FurnitureClipboard, fallback: Vec2): Vec2 {
  const c = clipboardCentre(clip);
  if (insideFootprint(level, c)) return { x: 0, y: 0 };
  return { x: Math.round(fallback.x - c.x), y: Math.round(fallback.y - c.y) };
}

/** Add the copied pieces to a level with fresh ids (and fresh group ids). Returns the new piece ids. */
export function pasteItems(level: Level, clip: FurnitureClipboard, offset: Vec2): Id[] {
  const map = new Map<Id, Id>();
  const added: PlacedItem[] = [];
  const moved = offset.x !== 0 || offset.y !== 0;
  for (const it of clip.items) {
    const id = uid('i');
    map.set(it.id, id);
    const copy = clone(it);
    copy.id = id;
    copy.pos = { x: it.pos.x + offset.x, y: it.pos.y + offset.y };
    // A wall-hung piece keeps its wall only when it stays put and that wall exists on this floor.
    if (copy.mountedTo && (moved || !level.walls.some((w) => w.id === copy.mountedTo!.wallId))) delete copy.mountedTo;
    added.push(copy);
  }
  level.items.push(...added);
  const groups: ItemGroup[] = clip.groups.map((g) => ({ id: uid('g'), name: g.name, itemIds: g.itemIds.map((id) => map.get(id)!) }));
  if (groups.length) level.groups = [...(level.groups ?? []), ...groups];
  return added.map((i) => i.id);
}
