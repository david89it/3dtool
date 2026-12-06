// Moodboard to finishes, the pure half: what Claude is asked, the schema of the answer, checking
// it, and applying it to a floor. The photo and the call are in moodRequest.ts.

import type { FloorPattern, Level, Project, Room } from '../model/types';
import { FLOOR_FINISHES, findFinish } from '../view3d/finishes';
import { FLOOR_PATTERNS, isWoodKind } from '../model/floorPatterns';
import { PAINTS } from '../model/palette';
import { allCatalogue } from '../catalogue/catalogue';
import { levelGeometry } from '../rules/engine';
import { matchDetected } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { footprintCentre } from '../catalogue/catalogue';

export interface Swatch {
  name: string;
  hex: string;
}

export interface MoodResult {
  name: string;
  summary: string;
  palette: Swatch[];
  walls: Swatch;
  ceiling: Swatch | null;
  woodwork: Swatch | null;
  floorId: string;
  floorPattern: FloorPattern | null;
  fabrics: Swatch[];
}

const HEX = /^#[0-9a-f]{6}$/i;

export function moodSystem(): string {
  return `You are an expert UK interior designer. The person shares an inspiration photo for a room in their flat. Work out its colour mood and propose finishes that bring it to a real room.
- Walls: one realistic matte paint colour (hex) with a plain descriptive name such as "Sage green" or "Warm clay". Never use paint brand names.
- Ceiling: usually a soft white that suits the walls; null to leave it alone. Woodwork (skirting, doors, window frames): a hex colour, often a warm or soft white, or the wall colour in a deeper tone; null to leave it alone.
- Floor: choose floorId from this list only: ${FLOOR_FINISHES.map((f) => `${f.id} (${f.name})`).join(', ')}. Choose floorPattern for wood floors from: ${FLOOR_PATTERNS.map((p) => p.id).join(', ')}; null for anything else.
- Fabrics: up to 3 accent colours (hex, with names) for sofas, armchairs and beds, taken from the photo, softer than the walls or in contrast with them.
- Palette: the 4 to 6 colours you see in the photo, as hex with names.
- Keep every colour realistic for a rented or owned UK flat. Colours are lowercase hex like "#b7c2a7". Give the scheme a short name and one plain sentence on the mood.`;
}

const swatch = {
  type: 'object',
  properties: { name: { type: 'string' }, hex: { type: 'string', pattern: '^#[0-9a-f]{6}$' } },
  required: ['name', 'hex'],
  additionalProperties: false,
};

export function moodSchema(): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Short scheme name, e.g. "Sage and oak".' },
      summary: { type: 'string', description: 'One plain sentence about the mood.' },
      palette: { type: 'array', items: swatch, description: 'The colours in the photo.' },
      walls: swatch,
      ceiling: { anyOf: [swatch, { type: 'null' }] },
      woodwork: { anyOf: [swatch, { type: 'null' }] },
      floorId: { type: 'string', enum: FLOOR_FINISHES.map((f) => f.id) },
      floorPattern: { anyOf: [{ type: 'string', enum: FLOOR_PATTERNS.map((p) => p.id) }, { type: 'null' }] },
      fabrics: { type: 'array', items: swatch, description: 'Up to 3 accent colours for soft furniture.' },
    },
    required: ['name', 'summary', 'palette', 'walls', 'ceiling', 'woodwork', 'floorId', 'floorPattern', 'fabrics'],
    additionalProperties: false,
  };
}

const asSwatch = (v: unknown): Swatch | null => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (typeof o.hex !== 'string' || !HEX.test(o.hex)) return null;
  return { hex: o.hex.toLowerCase(), name: (typeof o.name === 'string' && o.name.trim().slice(0, 40)) || o.hex.toLowerCase() };
};
const swatches = (v: unknown, max: number): Swatch[] => (Array.isArray(v) ? v.map(asSwatch).filter((s): s is Swatch => !!s).slice(0, max) : []);

/** Check Claude's answer. Unknown floors fall back to leaving the floor alone (floorId ''). Throws when there is no usable wall colour. */
export function parseMood(raw: unknown): MoodResult {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const walls = asSwatch(o.walls);
  if (!walls) throw new Error('Claude did not suggest a wall colour for that photo. Try another photo.');
  const floor = typeof o.floorId === 'string' ? findFinish(o.floorId, FLOOR_FINISHES) : undefined;
  const pattern = FLOOR_PATTERNS.find((p) => p.id === o.floorPattern)?.id ?? null;
  return {
    name: (typeof o.name === 'string' && o.name.trim().slice(0, 40)) || 'From a photo',
    summary: typeof o.summary === 'string' ? o.summary.trim().slice(0, 300) : '',
    palette: swatches(o.palette, 6),
    walls,
    ceiling: asSwatch(o.ceiling),
    woodwork: asSwatch(o.woodwork),
    floorId: floor?.id ?? '',
    floorPattern: floor && isWoodKind(floor.kind) ? pattern : null,
    fabrics: swatches(o.fabrics, 3),
  };
}

/** A paint id when the colour is one of her palette's, else the hex itself (both are valid finish values). */
export function snapPaint(hex: string): string {
  return PAINTS.find((p) => p.hex.toLowerCase() === hex.toLowerCase())?.id ?? hex;
}

const WET = /bath|shower|wc|toilet/i;

export interface MoodTargets {
  roomIds: string[];
  itemIds: string[];
}

/** The rooms (and their sofas, armchairs and beds) a scheme goes on: one room, or every room of the floor except wet rooms, which keep their tiles. */
export function moodTargets(level: Level, project: Pick<Project, 'catalogueOverrides'>, roomId: string | null): MoodTargets {
  const rooms: Room[] = roomId ? level.rooms.filter((r) => r.id === roomId) : level.rooms.filter((r) => !WET.test(r.name));
  const det = levelGeometry(level).rooms;
  const cats = new Map(allCatalogue(project).map((c) => [c.id, c]));
  const inners = rooms.flatMap((r) => {
    const d = matchDetected(r, det);
    return d ? [d.inner] : [];
  });
  const itemIds = level.items
    .filter((it) => {
      const cat = cats.get(it.catalogueId);
      if (!cat || (cat.category !== 'sit' && cat.category !== 'sleep') || cat.mount !== 'floor') return false;
      const c = footprintCentre(it, cat);
      return inners.some((poly) => pointInPolygon(c, poly));
    })
    .map((i) => i.id);
  return { roomIds: rooms.map((r) => r.id), itemIds };
}

/** Put the scheme on a floor (mutates it: use inside an immer recipe). Returns how many rooms and pieces changed. */
export function applyMood(level: Level, mood: MoodResult, targets: MoodTargets): { rooms: number; pieces: number } {
  let rooms = 0;
  for (const r of level.rooms) {
    if (!targets.roomIds.includes(r.id)) continue;
    rooms++;
    r.wallFinish = snapPaint(mood.walls.hex);
    if (mood.ceiling) r.ceilingFinish = snapPaint(mood.ceiling.hex);
    if (mood.woodwork) r.woodworkColor = snapPaint(mood.woodwork.hex);
    if (mood.floorId) {
      r.floorFinish = mood.floorId;
      // A wood floor keeps the way she laid the boards unless the scheme names a pattern; a floor that is not wood has none.
      const wood = isWoodKind(FLOOR_FINISHES.find((f) => f.id === mood.floorId)?.kind);
      if (mood.floorPattern && wood) r.floorPattern = mood.floorPattern;
      else if (!wood) {
        delete r.floorPattern;
        delete r.floorAngle;
      }
    }
  }
  let pieces = 0;
  if (mood.fabrics.length) {
    for (const it of level.items) {
      if (!targets.itemIds.includes(it.id)) continue;
      it.tint = mood.fabrics[pieces % mood.fabrics.length].hex;
      pieces++;
    }
  }
  return { rooms, pieces };
}
