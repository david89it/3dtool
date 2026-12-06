// Applying the actions Claude chose, safely. `planActions` is pure: it takes a floor and returns the
// changed floor plus what was done and what was skipped (with plain reasons). Every action is checked:
// rooms and pieces must exist, finishes must be in the lists, pieces must fit (inside the room, clear
// of walls, other pieces and doors), and locked or wall-fixed pieces are left alone.
// The caller commits the result as ONE undo step.

import { produce } from 'immer';
import type { CatalogueItem, Level, PlacedItem, Project, Room } from '../model/types';
import { allCatalogue, effectiveDims, findCatalogueItem, footprintCentre, itemAxes, newPlacedItem } from '../catalogue/catalogue';
import { FLOOR_FINISHES } from '../view3d/finishes';
import { FLOOR_PATTERNS, isWoodKind } from '../model/floorPatterns';
import { findPaint } from '../model/palette';
import { pointInPolygon } from '../geometry/vec';
import { snapPaint } from './moodModel';
import { roomOutlines, type Action } from './commandModel';
import { Space } from './space';

export interface Plan {
  level: Level;
  done: string[];
  skipped: string[];
  /** Actions that change the screen, not the plan: handled by the caller after the commit. */
  ui: Action[];
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const SELECTED = /^(selected|this|it|current)$/i;

/** A room by id, by name (exact, then partial), or the selected room. */
export function findRoom(level: Level, ref: string | undefined, selectedRoomId?: string): Room | undefined {
  if (!ref) return selectedRoomId ? level.rooms.find((r) => r.id === selectedRoomId) : level.rooms.length === 1 ? level.rooms[0] : undefined;
  if (SELECTED.test(ref)) return level.rooms.find((r) => r.id === selectedRoomId);
  return (
    level.rooms.find((r) => r.id === ref) ??
    level.rooms.find((r) => same(r.name, ref)) ??
    level.rooms.find((r) => r.name && (r.name.toLowerCase().includes(ref.toLowerCase()) || ref.toLowerCase().includes(r.name.toLowerCase())))
  );
}

/** A placed piece by id, by catalogue name or id (the first match), or the selected piece. */
export function findPiece(level: Level, project: Pick<Project, 'catalogueOverrides'>, ref: string | undefined, selectedItemId?: string): PlacedItem | undefined {
  if (!ref) return level.items.find((i) => i.id === selectedItemId);
  if (SELECTED.test(ref)) return level.items.find((i) => i.id === selectedItemId);
  const byId = level.items.find((i) => i.id === ref);
  if (byId) return byId;
  const q = ref.toLowerCase();
  return level.items.find((i) => {
    const c = findCatalogueItem(project, i.catalogueId);
    return !!c && (c.id === ref || c.name.toLowerCase() === q || c.name.toLowerCase().includes(q));
  });
}

function findCatalogue(project: Pick<Project, 'catalogueOverrides'>, ref: string | undefined): CatalogueItem | undefined {
  if (!ref) return undefined;
  const all = allCatalogue(project).filter((c) => c.mount !== 'wall' && c.category !== 'structure');
  return all.find((c) => c.id === ref) ?? all.find((c) => same(c.name, ref));
}

/** The room (as an id) whose outline holds a point, smallest first. */
function roomIdAt(level: Level, p: { x: number; y: number }): string | undefined {
  return roomOutlines(level).find((o) => pointInPolygon(p, o.inner))?.room.id;
}

const STEP: Record<string, { x: number; y: number }> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } };

interface Sel {
  roomId?: string;
  itemId?: string;
}

/** Run each action against the floor in turn; later ones see the result of earlier ones. */
export function planActions(start: Level, project: Pick<Project, 'catalogueOverrides'>, actions: Action[], sel: Sel = {}): Plan {
  let level = start;
  const done: string[] = [];
  const skipped: string[] = [];
  const ui: Action[] = [];
  const edit = (fn: (draft: Level) => void) => void (level = produce(level, fn));

  for (const a of actions) {
    switch (a.type) {
      case 'setWallColour': {
        const room = findRoom(level, a.room, sel.roomId);
        if (!room) skipped.push(`There is no room called “${a.room ?? '?'}” on this floor`);
        else if (!a.hex) skipped.push(`No colour was given for the ${room.name} walls`);
        else {
          const paint = findPaint(snapPaint(a.hex));
          edit((L) => void (L.rooms.find((r) => r.id === room.id)!.wallFinish = snapPaint(a.hex!)));
          done.push(`Painted ${room.name || 'the room'} walls ${a.name ?? paint?.name ?? a.hex}`);
        }
        break;
      }
      case 'setFloorFinish': {
        const room = findRoom(level, a.room, sel.roomId);
        const fin = FLOOR_FINISHES.find((f) => f.id === a.finishId) ?? FLOOR_FINISHES.find((f) => a.finishId && same(f.name, a.finishId));
        if (!room) skipped.push(`There is no room called “${a.room ?? '?'}” on this floor`);
        else if (!fin) skipped.push(`That floor is not one of the finishes available`);
        else {
          const pattern = FLOOR_PATTERNS.find((p) => p.id === a.pattern)?.id;
          edit((L) => {
            const r = L.rooms.find((x) => x.id === room.id)!;
            r.floorFinish = fin.id;
            // Another wood floor keeps the way she laid the boards; only a floor that is not wood drops it.
            if (!isWoodKind(fin.kind)) {
              delete r.floorPattern;
              delete r.floorAngle;
            } else if (pattern) r.floorPattern = pattern;
          });
          done.push(`Changed ${room.name || 'the room'} floor to ${fin.name}${pattern && isWoodKind(fin.kind) ? ` (${pattern})` : ''}`);
        }
        break;
      }
      case 'addItem': {
        const cat = findCatalogue(project, a.catalogueId);
        if (!cat) {
          skipped.push(`“${a.catalogueId ?? '?'}” is not in the catalogue`);
          break;
        }
        const near = a.near ? findPiece(level, project, a.near, sel.itemId) : undefined;
        const nearCat = near && findCatalogueItem(project, near.catalogueId);
        const nearCentre = near && nearCat ? footprintCentre(near, nearCat) : undefined;
        const room = findRoom(level, a.room, sel.roomId) ?? (nearCentre ? level.rooms.find((r) => r.id === roomIdAt(level, nearCentre)) : undefined);
        const outline = room && roomOutlines(level).find((o) => o.room.id === room.id);
        if (!room || !outline) {
          skipped.push(`Could not tell which room to put the ${cat.name} in`);
          break;
        }
        let pos = nearCentre ?? centreOf(outline.inner);
        const base = newPlacedItem(cat, pos, near?.rotationDeg ?? 0);
        if (near && nearCat) {
          const nd = effectiveDims(near, nearCat);
          const { xAxis } = itemAxes(near);
          const gap = nd.w / 2 + base.dims.w / 2 + 100;
          pos = { x: nearCentre!.x + xAxis.x * gap, y: nearCentre!.y + xAxis.y * gap };
        }
        const space = new Space(level, project, room.id);
        const placed = space.place({ ...base, pos }, cat, true);
        if (!placed) skipped.push(`There is no free space for a ${cat.name} in ${room.name || 'that room'}`);
        else {
          edit((L) => void L.items.push(placed.item));
          done.push(`Added a ${cat.name} to ${room.name || 'the room'}`);
        }
        break;
      }
      case 'moveItem':
      case 'rotateItem': {
        const it = findPiece(level, project, a.item, sel.itemId);
        const cat = it && findCatalogueItem(project, it.catalogueId);
        if (!it || !cat) skipped.push(`Could not find “${a.item ?? 'that piece'}” on this floor`);
        else if (it.locked) skipped.push(`The ${cat.name} is locked`);
        else if (it.mountedTo) skipped.push(`The ${cat.name} is fixed to a wall`);
        else {
          const candidate = moved(level, project, it, a);
          if (!candidate) skipped.push(`Could not work out where to move the ${cat.name}`);
          else {
            // It must stay in the room it is in now (the room is found from where it starts, not where it would end up).
            const space = new Space(level, project, roomIdAt(level, footprintCentre(it, cat)) ?? null, new Set([it.id]));
            const why = space.problem(candidate, cat);
            if (why) skipped.push(`Did not move the ${cat.name}: it ${why}`);
            else {
              edit((L) => void (L.items[L.items.findIndex((x) => x.id === it.id)] = candidate));
              done.push(a.type === 'rotateItem' ? `Turned the ${cat.name} ${a.degrees ?? 90}°` : `Moved the ${cat.name}${a.direction ? ` ${a.direction}` : ''}`);
            }
          }
        }
        break;
      }
      case 'removeItem': {
        const it = findPiece(level, project, a.item, sel.itemId);
        const cat = it && findCatalogueItem(project, it.catalogueId);
        if (!it || !cat) skipped.push(`Could not find “${a.item ?? 'that piece'}” on this floor`);
        else if (it.locked) skipped.push(`The ${cat.name} is locked`);
        else {
          edit((L) => void (L.items = L.items.filter((x) => x.id !== it.id)));
          done.push(`Removed the ${cat.name}`);
        }
        break;
      }
      default:
        ui.push(a);
    }
  }
  return { level, done, skipped, ui };
}

function centreOf(poly: { x: number; y: number }[]): { x: number; y: number } {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** The piece after a move or a turn, or undefined when the action gives nothing to go on. */
function moved(level: Level, project: Pick<Project, 'catalogueOverrides'>, it: PlacedItem, a: Action): PlacedItem | undefined {
  if (a.type === 'rotateItem') {
    if (a.degrees === undefined) return undefined;
    return { ...it, rotationDeg: (((Math.round(it.rotationDeg + a.degrees)) % 360) + 360) % 360 };
  }
  if (a.near) {
    const other = findPiece(level, project, a.near);
    const oc = other && findCatalogueItem(project, other.catalogueId);
    const cat = findCatalogueItem(project, it.catalogueId);
    if (!other || !oc || !cat || other.id === it.id) return undefined;
    const c = footprintCentre(other, oc);
    const gap = effectiveDims(other, oc).w / 2 + effectiveDims(it, cat).w / 2 + 100;
    const { xAxis } = itemAxes(other);
    return { ...it, pos: { x: c.x + xAxis.x * gap, y: c.y + xAxis.y * gap } };
  }
  const dir = a.direction && STEP[a.direction];
  if (!dir) return undefined;
  const d = a.distanceMm ?? 300;
  return { ...it, pos: { x: it.pos.x + dir.x * d, y: it.pos.y + dir.y * d } };
}
