// What Claude is told about a room: a compact JSON of the outline, doors with their swing areas,
// windows, the pieces already there, the catalogue it may use and the clearance rules.
// Pure: reads a floor, returns plain data.

import type { CatalogueItem, Level, Project, Vec2 } from '../model/types';
import { levelGeometry } from '../rules/engine';
import { RULES } from '../rules/registry';
import { matchDetected } from '../geometry/rooms';
import { allCatalogue, effectiveDims, findCatalogueItem, footprintCentre } from '../catalogue/catalogue';
import { add, mul, pointInPolygon } from '../geometry/vec';

const r = (n: number) => Math.round(n);
const pt = (p: Vec2): [number, number] => [r(p.x), r(p.y)];

/** The clearance in front of a piece, mm (0 when it has none). */
function frontClearance(cat: CatalogueItem): number {
  return cat.clearance.filter((c) => c.side === 'front' || c.side === 'all').reduce((m, c) => Math.max(m, c.min), 0);
}

const WET_ROOM = /bath|shower|wc|toilet|cloak/i;
const KITCHEN_ROOM = /kitchen|utility/i;

/** Catalogue lines Claude may use for this room: floor and ceiling pieces, kitchen and bathroom ones only in those rooms. */
export function catalogueLines(project: Pick<Project, 'catalogueOverrides'>, roomName: string): { ids: string[]; lines: string[] } {
  const ids: string[] = [];
  const lines: string[] = [];
  for (const c of allCatalogue(project)) {
    if (c.mount === 'wall' || c.category === 'structure') continue;
    if (c.category === 'bath' && !WET_ROOM.test(roomName)) continue;
    if (c.category === 'kitchen' && !KITCHEN_ROOM.test(roomName)) continue;
    const d = c.states ? Object.values(c.states)[0].dims : c.defaultDims;
    ids.push(c.id);
    lines.push(`${c.id} | ${c.name} | ${c.category} | ${d.w}x${d.d}x${d.h} | front clear ${frontClearance(c)}${c.mount === 'ceiling' ? ' | ceiling' : ''}`);
  }
  return { ids, lines };
}

/**
 * The part of a Furnish request that is the same for every room: the whole catalogue and the
 * clearance rules. It is sent as a cached system block, so it must be built the same way every time
 * (fixed order, no dates or ids). Which pieces suit which room is said in the room part instead.
 */
export function furnishReference(project: Pick<Project, 'catalogueOverrides'>): { text: string; ids: string[] } {
  const all = catalogueLines(project, 'kitchen bathroom');
  const text = JSON.stringify({
    clearanceRules: RULES.map((x) => ({ rule: x.title, ...x.params })),
    catalogue: { format: 'id | name | category | widthxdepthxheight mm | front clearance mm', pieces: all.lines },
  });
  return { text: `<reference>\n${text}\n</reference>`, ids: all.ids };
}

export interface RoomContextResult {
  /** The JSON text to send. */
  json: string;
  /** Catalogue ids Claude may answer with. */
  ids: string[];
}

/** Describe one room, or undefined if it is not a room Claude can work with (no closed outline). */
export function buildRoomContext(level: Level, project: Project, roomId: string, request: string): RoomContextResult | undefined {
  const room = level.rooms.find((x) => x.id === roomId);
  if (!room) return undefined;
  const geo = levelGeometry(level);
  const det = matchDetected(room, geo.rooms);
  if (!det) return undefined;
  const edgeWalls = new Set(det.edges.map((e) => e.wallId));
  const xs = det.inner.map((p) => p.x);
  const ys = det.inner.map((p) => p.y);

  const doors = level.walls
    .filter((w) => edgeWalls.has(w.id))
    .flatMap((w) => {
      const o = geo.joints.outlines.get(w.id);
      if (!o) return [];
      return w.openings
        .filter((op) => op.type === 'door' || (op.type === 'opening' && op.sill < 100))
        .map((op) => {
          const swing = geo.doors.find((d) => d.openingId === op.id);
          const inRoom = swing ? swing.sector.slice(1).filter((p) => pointInPolygon(p, det.inner)).length > 2 : false;
          return {
            kind: op.type === 'door' ? 'door' : 'open doorway',
            centre: pt(add(o.a, mul(o.dir, op.offset + op.width / 2))),
            widthMm: r(op.width),
            swingArea: swing && inRoom ? swing.sector.map(pt) : null,
            note: swing && !inRoom ? 'swings into the next room' : undefined,
          };
        });
    });

  const windows = level.walls
    .filter((w) => edgeWalls.has(w.id))
    .flatMap((w) => {
      const o = geo.joints.outlines.get(w.id);
      if (!o) return [];
      return w.openings
        .filter((op) => op.type === 'window' || op.type === 'bayWindow')
        .map((op) => ({ centre: pt(add(o.a, mul(o.dir, op.offset + op.width / 2))), widthMm: r(op.width), sillMm: r(op.sill) }));
    });

  const existing = level.items.flatMap((it) => {
    const cat = findCatalogueItem(project, it.catalogueId);
    if (!cat || !pointInPolygon(footprintCentre(it, cat), det.inner)) return [];
    const d = effectiveDims(it, cat);
    return [{ id: it.id, catalogueId: it.catalogueId, name: cat.name, centre: pt(footprintCentre(it, cat)), rotationDeg: it.rotationDeg, widthMm: r(d.w), depthMm: r(d.d) }];
  });

  const cat = catalogueLines(project, room.name);
  const payload = {
    request,
    units: 'millimetres; x grows to the right, y grows down the plan',
    room: {
      name: room.name,
      areaM2: Math.round(det.area / 1e4) / 100,
      outline: det.inner.map(pt),
      bounds: { minX: r(Math.min(...xs)), minY: r(Math.min(...ys)), maxX: r(Math.max(...xs)), maxY: r(Math.max(...ys)) },
      ceilingHeightMm: room.ceilingHeight ?? level.ceilingHeight,
    },
    doors,
    windows,
    existingPieces: existing,
    catalogueNote: 'Use pieces from the catalogue in the reference. Kitchen pieces only in kitchens and utility rooms; bath pieces only in bathrooms, shower rooms and WCs.',
  };
  return { json: JSON.stringify(payload), ids: cat.ids };
}
