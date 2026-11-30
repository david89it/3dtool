// "Furnish this room", the pure half: what Claude is told, the schema of its answer, and checking
// that answer. No network and no store (the call is in furnishRoom.ts).

import type { CatalogueItem, Level, PlacedItem, Project } from '../model/types';
import { newPlacedItem } from '../catalogue/catalogue';
import { Space } from './space';

export const FURNISH_SYSTEM = `You are an expert UK interior designer laying out furniture in one room of a flat, for a floor-plan tool.
The <reference> block holds the catalogue you may use and the clearance rules. The user message holds the room as JSON: its outline polygon, the doors and windows (with the floor area each door swings over), the pieces already in it, and which kinds of pieces suit it.
Return 2 or 3 different layouts for the request. Each layout is a list of placements. A placement is a catalogue id, the centre of the piece (x, y in millimetres, same coordinates as the outline) and a rotation.
Rules you must follow:
- Use only catalogue ids from the list. Never invent ids. Use each piece at its listed size.
- Every piece must lie fully inside the room outline. Pieces must not overlap each other, the existing pieces or the walls, and must not sit in a door's swing area or within 600 mm in front of a doorway.
- Rotation is clockwise in degrees, 0, 90, 180 or 270 only. At rotation 0 the piece's front faces +y (down the plan), 90 faces -x (left), 180 faces -y (up), 270 faces +x (right). A sofa, bed or wardrobe has its BACK to the wall, so it faces away from that wall: against the wall with the smallest y it is rotation 0.
- Keep at least 750 mm of walkway, and leave the clearances listed with each piece free (they are the 'front' number). Do not block windows with tall pieces.
- A centre must be far enough from a wall for the whole piece to fit: for a piece with width w and depth d against a wall, use half of d (or w when turned 90 or 270) plus the wall gap.
- Keep the existing pieces where they are. Only add. Do not repeat pieces that are already there unless the request asks for more.
- Aim for a calm, liveable room, not every catalogue item. A colour is optional: a lowercase hex for the main fabric or body of the piece (for example a sofa), or null.
Give each layout a short name and the answer a one-sentence summary in plain words.`;

export interface Placement {
  catalogueId: string;
  x: number;
  y: number;
  rotationDeg: number;
  colorHex?: string;
}

export interface LayoutOption {
  name: string;
  placements: Placement[];
}

export interface FurnishAnswer {
  summary: string;
  layouts: LayoutOption[];
}

export function furnishSchema(ids: string[]): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      summary: { type: 'string', description: 'One plain sentence about the layouts.' },
      layouts: {
        type: 'array',
        description: '2 or 3 different layouts.',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Two to four words, e.g. "Reading corner by the window".' },
            placements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  catalogueId: { type: 'string', enum: ids },
                  x: { type: 'integer', description: 'Centre of the piece, mm, plan x.' },
                  y: { type: 'integer', description: 'Centre of the piece, mm, plan y (down).' },
                  rotationDeg: { type: 'integer', enum: [0, 90, 180, 270] },
                  colorHex: { anyOf: [{ type: 'string', pattern: '^#[0-9a-f]{6}$' }, { type: 'null' }] },
                },
                required: ['catalogueId', 'x', 'y', 'rotationDeg', 'colorHex'],
                additionalProperties: false,
              },
            },
          },
          required: ['name', 'placements'],
          additionalProperties: false,
        },
      },
    },
    required: ['summary', 'layouts'],
    additionalProperties: false,
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const MAX_PLACEMENTS = 30;

/** Read Claude's answer defensively: bad entries are skipped, not fatal. Throws only when nothing usable is there. */
export function parseFurnishAnswer(raw: unknown): FurnishAnswer {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawLayouts = Array.isArray(o.layouts) ? o.layouts : Array.isArray(o.placements) ? [{ name: 'Layout', placements: o.placements }] : [];
  const layouts: LayoutOption[] = [];
  for (const l of rawLayouts.slice(0, 4)) {
    const lo = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
    const placements: Placement[] = [];
    for (const p of (Array.isArray(lo.placements) ? lo.placements : []).slice(0, MAX_PLACEMENTS)) {
      const po = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      const x = num(po.x);
      const y = num(po.y);
      if (typeof po.catalogueId !== 'string' || x === undefined || y === undefined) continue;
      const r = num(po.rotationDeg) ?? 0;
      placements.push({
        catalogueId: po.catalogueId,
        x,
        y,
        rotationDeg: ((Math.round(r / 90) * 90) % 360 + 360) % 360,
        ...(typeof po.colorHex === 'string' && HEX.test(po.colorHex) ? { colorHex: po.colorHex.toLowerCase() } : {}),
      });
    }
    if (placements.length) layouts.push({ name: (typeof lo.name === 'string' && lo.name.trim().slice(0, 40)) || `Layout ${layouts.length + 1}`, placements });
  }
  if (layouts.length === 0) throw new Error('Claude did not suggest any furniture for that. Try describing the room in a little more detail.');
  return { summary: typeof o.summary === 'string' ? o.summary.trim().slice(0, 300) : '', layouts };
}

export interface CheckedLayout {
  name: string;
  items: PlacedItem[];
  /** Pieces left out, with the reason in plain words. */
  dropped: { name: string; reason: string }[];
  nudged: number;
}

/**
 * Check a layout against the room: every piece must be a floor or ceiling piece from the catalogue, inside the
 * room, clear of walls, other pieces, door swings and doorways. A piece that does not fit is nudged a little
 * (up to 600 mm) to the nearest spot that does, else dropped.
 */
export function checkLayout(
  level: Level,
  project: Pick<Project, 'catalogueOverrides'>,
  roomId: string,
  layout: LayoutOption,
  find: (id: string) => CatalogueItem | undefined,
): CheckedLayout {
  const space = new Space(level, project, roomId);
  const items: PlacedItem[] = [];
  const dropped: CheckedLayout['dropped'] = [];
  let nudged = 0;
  for (const p of layout.placements) {
    const cat = find(p.catalogueId);
    if (!cat) {
      dropped.push({ name: p.catalogueId, reason: 'not in the catalogue' });
      continue;
    }
    if (cat.mount === 'wall') {
      dropped.push({ name: cat.name, reason: 'wall-hung pieces are placed by hand' });
      continue;
    }
    const base = newPlacedItem(cat, { x: p.x, y: p.y }, p.rotationDeg);
    const item: PlacedItem = p.colorHex ? { ...base, tint: p.colorHex } : base;
    const placed = space.place(item, cat);
    if (!placed) {
      dropped.push({ name: cat.name, reason: space.problem(item, cat) ?? 'no room' });
      continue;
    }
    if (placed.nudged) nudged++;
    space.keep(placed.item);
    items.push(placed.item);
  }
  return { name: layout.name, items, dropped, nudged };
}
