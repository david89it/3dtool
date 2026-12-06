// "Use this floor in every room": copy one room's floor (finish, laying pattern and
// direction) to the other rooms of a floor or of the whole flat. Pure, so it can be tested.

import type { Level, Room } from './types';
import { defaultFloorId, findFinish, FLOOR_FINISHES } from '../view3d/finishes';
import { effectiveAngle, effectivePattern } from './floorPatterns';

/** What a room's floor really is: its finish (the default for its name if none was chosen), pattern and direction. */
export interface FloorLook {
  finish: string;
  pattern?: Room['floorPattern'];
  angle?: Room['floorAngle'];
}

/** The floor a room has now. The default finish is made explicit so a room named "Bathroom" does not change it. */
export function floorLookOf(room: Pick<Room, 'name' | 'floorFinish' | 'floorPattern' | 'floorAngle'>): FloorLook {
  const finish = room.floorFinish ?? defaultFloorId(room.name);
  const kind = findFinish(finish, FLOOR_FINISHES)?.kind;
  const pattern = effectivePattern(room, kind);
  const look: FloorLook = { finish };
  if (pattern) {
    look.pattern = pattern;
    const angle = effectiveAngle(room);
    if (angle) look.angle = angle;
  }
  return look;
}

/** Give one room a floor look (mutates, e.g. inside an immer recipe). */
export function setFloorLook(room: Room, look: FloorLook): void {
  room.floorFinish = look.finish;
  if (look.pattern) room.floorPattern = look.pattern;
  else delete room.floorPattern;
  if (look.angle) room.floorAngle = look.angle;
  else delete room.floorAngle;
}

/**
 * Copy a floor look to every room of the given floors except the source (mutates). Returns how
 * many rooms ended up with a different floor.
 */
export function copyFloorToRooms(levels: Pick<Level, 'rooms'>[], sourceRoomId: string, look: FloorLook): number {
  let changed = 0;
  for (const L of levels) {
    for (const r of L.rooms) {
      if (r.id === sourceRoomId) continue;
      const before = floorLookOf(r);
      const same = before.finish === look.finish && before.pattern === look.pattern && (before.angle ?? 0) === (look.angle ?? 0);
      if (!same) changed++;
      setFloorLook(r, look);
    }
  }
  return changed;
}
