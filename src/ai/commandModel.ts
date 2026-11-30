// Natural-language commands, the pure half: what Claude is told, the small fixed set of actions it
// may answer with, and checking them. Applying them is in commandApply.ts. Claude never edits the
// plan itself: it can only pick from these actions, and each one is checked before it is used.

import type { Level, Project } from '../model/types';
import type { Mode } from '../model/store';
import { FLOOR_FINISHES } from '../view3d/finishes';
import { FLOOR_PATTERNS } from '../model/floorPatterns';
import { PAINTS } from '../model/palette';
import { allCatalogue, effectiveDims, footprintCentre, findCatalogueItem } from '../catalogue/catalogue';
import { levelGeometry } from '../rules/engine';
import { matchDetected } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { finishName } from '../ui/PaintGrid';

export const ACTION_TYPES = ['setWallColour', 'setFloorFinish', 'addItem', 'moveItem', 'rotateItem', 'removeItem', 'switchMode', 'selectRoom', 'furnishRoom'] as const;
export type ActionType = (typeof ACTION_TYPES)[number];
export const DIRECTIONS = ['left', 'right', 'up', 'down'] as const;
export type Direction = (typeof DIRECTIONS)[number];
const MODES: Mode[] = ['plan', 'furnish', '3d'];

export interface Action {
  type: ActionType;
  /** A room id, or its name (or "selected"). */
  room?: string;
  hex?: string;
  name?: string;
  finishId?: string;
  pattern?: string;
  catalogueId?: string;
  /** A placed piece's id, or its name (or "selected"). */
  item?: string;
  /** A piece (id or name) to put something beside. */
  near?: string;
  direction?: Direction;
  distanceMm?: number;
  degrees?: number;
  mode?: Mode;
  prompt?: string;
}

export interface CommandAnswer {
  actions: Action[];
  /** One plain sentence: what was done, or why nothing could be. */
  reply: string;
}

export const COMMAND_SYSTEM = `You turn one request about a floor plan into a few structured actions for a floor-planning tool. You never edit anything yourself: you only choose actions.
Actions (set every field you do not use to null):
- setWallColour: room, hex (lowercase #rrggbb) and name (a plain colour name such as "Sage green"). Choose a realistic paint colour; prefer one from the paints list when it matches.
- setFloorFinish: room, finishId (from the floor finishes list) and optionally pattern (wood floors only).
- addItem: catalogueId (from the catalogue list), room, and optionally near (a placed piece to put it beside).
- moveItem: item, and either direction (left, right, up, down on the plan) with distanceMm (default 300), or near.
- rotateItem: item and degrees (clockwise; 90, 180 or -90).
- removeItem: item.
- switchMode: mode (plan, furnish or 3d).
- selectRoom: room.
- furnishRoom: room and prompt (the person's wish for the room, in their words). Use this when they ask to furnish or arrange a whole room.
Refer to rooms and pieces by their id from the lists, never invent ids. "This" or "it" means the current selection. If a request cannot be done with these actions, return no actions and say why in reply. At most 8 actions. Reply in one plain sentence.`;

const nullable = (s: Record<string, unknown>) => ({ anyOf: [s, { type: 'null' }] });

export function commandSchema(catalogueIds: string[]): Record<string, unknown> {
  const str = nullable({ type: 'string' });
  return {
    type: 'object',
    properties: {
      reply: { type: 'string' },
      actions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: [...ACTION_TYPES] },
            room: str,
            hex: nullable({ type: 'string', pattern: '^#[0-9a-f]{6}$' }),
            name: str,
            finishId: nullable({ type: 'string', enum: FLOOR_FINISHES.map((f) => f.id) }),
            pattern: nullable({ type: 'string', enum: FLOOR_PATTERNS.map((p) => p.id) }),
            catalogueId: nullable({ type: 'string', enum: catalogueIds }),
            item: str,
            near: str,
            direction: nullable({ type: 'string', enum: [...DIRECTIONS] }),
            distanceMm: nullable({ type: 'integer' }),
            degrees: nullable({ type: 'integer' }),
            mode: nullable({ type: 'string', enum: MODES }),
            prompt: str,
          },
          required: ['type', 'room', 'hex', 'name', 'finishId', 'pattern', 'catalogueId', 'item', 'near', 'direction', 'distanceMm', 'degrees', 'mode', 'prompt'],
          additionalProperties: false,
        },
      },
    },
    required: ['reply', 'actions'],
    additionalProperties: false,
  };
}

const MAX_ACTIONS = 8;
const HEX = /^#[0-9a-f]{6}$/i;
const text = (v: unknown, max = 200): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

/** Read the answer defensively: unknown or malformed actions are dropped, never run. */
export function parseCommandAnswer(raw: unknown): CommandAnswer {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const actions: Action[] = [];
  for (const a of (Array.isArray(o.actions) ? o.actions : []).slice(0, MAX_ACTIONS)) {
    const ao = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>;
    const type = ACTION_TYPES.find((t) => t === ao.type);
    if (!type) continue;
    const act: Action = { type };
    const room = text(ao.room);
    if (room) act.room = room;
    if (typeof ao.hex === 'string' && HEX.test(ao.hex)) act.hex = ao.hex.toLowerCase();
    const name = text(ao.name, 40);
    if (name) act.name = name;
    const finishId = text(ao.finishId);
    if (finishId) act.finishId = finishId;
    const pattern = text(ao.pattern);
    if (pattern) act.pattern = pattern;
    const cid = text(ao.catalogueId);
    if (cid) act.catalogueId = cid;
    const item = text(ao.item);
    if (item) act.item = item;
    const near = text(ao.near);
    if (near) act.near = near;
    const dir = DIRECTIONS.find((d) => d === ao.direction);
    if (dir) act.direction = dir;
    if (typeof ao.distanceMm === 'number' && Number.isFinite(ao.distanceMm)) act.distanceMm = Math.max(0, Math.min(3000, Math.round(ao.distanceMm)));
    if (typeof ao.degrees === 'number' && Number.isFinite(ao.degrees)) act.degrees = Math.round(ao.degrees);
    const mode = MODES.find((m) => m === ao.mode);
    if (mode) act.mode = mode;
    const prompt = text(ao.prompt, 400);
    if (prompt) act.prompt = prompt;
    actions.push(act);
  }
  return { actions, reply: text(o.reply, 300) ?? '' };
}

/** The rooms of a floor with their inside outlines, smallest first (a piece belongs to the smallest that holds it). */
export function roomOutlines(level: Level): { room: Level['rooms'][number]; inner: { x: number; y: number }[]; area: number }[] {
  const det = levelGeometry(level).rooms;
  return level.rooms
    .flatMap((room) => {
      const d = matchDetected(room, det);
      return d ? [{ room, inner: d.inner, area: d.area }] : [];
    })
    .sort((x, y) => x.area - y.area);
}

export interface CommandContext {
  json: string;
  catalogueIds: string[];
}

/** What Claude is told: the floor's rooms and pieces with ids, the current selection, and the finish and catalogue lists. */
export function buildCommandContext(project: Project, level: Level, mode: Mode, selection: { kind: string; id?: string } | null, request: string): CommandContext {
  const cats = allCatalogue(project).filter((c) => c.category !== 'structure');
  const outlines = roomOutlines(level);
  const items = level.items.flatMap((it) => {
    const cat = findCatalogueItem(project, it.catalogueId);
    if (!cat) return [];
    const c = footprintCentre(it, cat);
    const d = effectiveDims(it, cat);
    return [{ id: it.id, name: cat.name, room: outlines.find((o) => pointInPolygon(c, o.inner))?.room.name ?? '', centre: [Math.round(c.x), Math.round(c.y)], rotationDeg: it.rotationDeg, widthMm: Math.round(d.w), depthMm: Math.round(d.d), locked: it.locked ? true : undefined }];
  });
  const payload = {
    request,
    mode,
    floor: level.name,
    selection: selection ? { kind: selection.kind, id: selection.id } : null,
    rooms: level.rooms.map((r) => ({ id: r.id, name: r.name, walls: finishName(r.wallFinish) || 'default', floor: finishName(r.floorFinish) || 'default' })),
    pieces: items,
    floorFinishes: FLOOR_FINISHES.map((f) => ({ id: f.id, name: f.name, kind: f.kind })),
    paints: PAINTS.map((p) => `${p.name} ${p.hex}`),
    catalogue: cats.map((c) => `${c.id} | ${c.name}`),
  };
  return { json: JSON.stringify(payload), catalogueIds: cats.map((c) => c.id) };
}
