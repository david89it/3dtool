// Room starters: "Start this room" cards for a selected room. Pure; the panel
// (src/ui/starters) only draws what this returns.

import type { Level, PlacedItem, Project } from '../model/types';
import { findCatalogueItem } from '../catalogue/catalogue';
import type { DetectedRoom } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { NO_STARTER, roomKindOf, VARIANTS, type RoomKind, type Variant } from './recipes';
import { planStarter, type StarterPlan } from './plan';

export { roomKindOf } from './recipes';
export type { RoomKind, Variant } from './recipes';
export type { StarterPlan } from './plan';

export interface StarterOption {
  variant: Variant;
  plan: StarterPlan;
}

/** A room with this many pieces or more is already furnished; no starter is offered. */
export const FEW_ITEMS = 3;

/** How many pieces of furniture stand in the room (rugs and wall-hung things count too). */
export function itemsInRoom(level: Level, room: DetectedRoom): number {
  return level.items.filter((i) => pointInPolygon(i.pos, room.inner)).length;
}

const UNKNOWN_KINDS: RoomKind[] = ['living', 'bedroom', 'dining', 'office'];

/** Starters that fit this room, from its name. A name we cannot read gets one idea per kind of room. */
export function startersFor(level: Level, project: Project, room: DetectedRoom, name: string): StarterOption[] {
  if (NO_STARTER.test(name)) return [];
  const kind = roomKindOf(name);
  const fitting = (v: Variant): StarterOption | null => {
    const plan = planStarter(v, level, project, room);
    return plan ? { variant: v, plan } : null;
  };
  if (kind) {
    return VARIANTS.filter((v) => v.kind === kind)
      .map(fitting)
      .filter((o): o is StarterOption => !!o)
      .slice(0, 4);
  }
  return UNKNOWN_KINDS.map((k) => VARIANTS.filter((v) => v.kind === k).map(fitting).find((o) => !!o)).filter((o): o is StarterOption => !!o);
}

/** "2-seat sofa, coffee table, rug and 2 armchairs": what a plan really holds. */
export function describePieces(items: PlacedItem[], project: Pick<Project, 'catalogueOverrides'>): string {
  const counts = new Map<string, number>();
  for (const i of items) {
    const name = findCatalogueItem(project, i.catalogueId)?.name ?? 'piece';
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const parts = [...counts].map(([name, n]) => (n > 1 ? `${n} ${name.toLowerCase()}s` : name.charAt(0).toLowerCase() === name.charAt(0) || /^\d/.test(name) ? name : name.toLowerCase()));
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
