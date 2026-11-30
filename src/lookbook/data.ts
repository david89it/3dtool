// What the look-book says about each room: finishes and furniture, as plain data.
// Pure, so it is tested without a browser. The pictures come from useLookbookMedia.ts.

import type { Project, Vec2 } from '../model/types';
import type { DetectedRoom } from '../geometry/rooms';
import { detectRooms, matchDetected } from '../geometry/rooms';
import { pointInPolygon } from '../geometry/vec';
import { activeLevelsResolved } from '../model/schemes';
import { wallSideRooms } from '../model/faces';
import { effectivePattern, floorLabel } from '../model/floorPatterns';
import { findCatalogueItem } from '../catalogue/catalogue';
import { defaultFloorId, findFinish, findSurface, FLOOR_FINISHES, wallFaceFinishId } from '../view3d/finishes';
import { formatArea, formatLength, type UnitSystem } from '../model/units';
import { paintHex } from '../model/palette';

export interface Swatch {
  name: string;
  color: string;
}

export interface LookItem {
  name: string;
  count: number;
  size: string;
  /** £ for one, only when she entered it. */
  price?: number;
  /** A web page, only when it is a real http(s) address. */
  link?: string;
  linkLabel?: string;
}

export interface LookRoom {
  key: string;
  levelId: string;
  levelName: string;
  roomId: string;
  name: string;
  area: string;
  detected: DetectedRoom;
  floor: Swatch;
  walls: Swatch[];
  woodwork?: Swatch;
  items: LookItem[];
}

/** Rooms smaller than this (a cupboard) are left out of the look-book. */
const MIN_AREA_MM2 = 2.5e6;

/** "johnlewis.com" from a product address; undefined unless it is http or https. */
export function linkParts(raw: string | undefined): { href: string; label: string } | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return undefined;
    return { href: u.href, label: u.hostname.replace(/^www\./, '') };
  } catch {
    return undefined;
  }
}

export function formatPrice(pounds: number): string {
  return `£${pounds.toLocaleString('en-GB', { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(pounds) ? 0 : 2 })}`;
}

const sameSwatch = (a: Swatch, b: Swatch) => a.name === b.name && a.color === b.color;

export function buildLookbook(project: Project, units: UnitSystem): LookRoom[] {
  const out: LookRoom[] = [];
  for (const level of activeLevelsResolved(project)) {
    const detected = detectRooms(level);
    const sides = wallSideRooms(level, detected);
    for (const room of level.rooms) {
      const d = matchDetected(room, detected);
      if (!d || d.solid || d.area < MIN_AREA_MM2) continue;
      const name = room.name || 'Room';

      const floorId = room.floorFinish ?? defaultFloorId(name);
      const floorFin = findFinish(floorId, FLOOR_FINISHES) ?? findSurface(floorId);
      const floor: Swatch = floorFin
        ? { name: floorLabel(floorFin.name, effectivePattern(room, floorFin.kind)), color: floorFin.color }
        : { name: 'Floor', color: '#d9bf98' };

      const walls: Swatch[] = [];
      for (const w of level.walls) {
        for (const side of ['L', 'R'] as const) {
          if (sides.get(w.id)?.[side]?.room?.id !== room.id) continue;
          const fin = findSurface(wallFaceFinishId(room, w, side));
          const sw = fin && { name: fin.name, color: fin.color };
          if (sw && !walls.some((x) => sameSwatch(x, sw))) walls.push(sw);
        }
      }
      if (walls.length === 0) {
        const fin = findSurface(wallFaceFinishId(room, {}, 'L'));
        if (fin) walls.push({ name: fin.name, color: fin.color });
      }
      const wood = paintHex(room.woodworkColor);
      const woodwork = wood ? { name: findSurface(room.woodworkColor)?.name ?? 'Woodwork', color: wood } : undefined;

      const grouped = new Map<string, LookItem>();
      for (const it of level.items) {
        if (!pointInPolygon(it.pos, d.inner as Vec2[])) continue;
        const cat = findCatalogueItem(project, it.catalogueId);
        if (!cat || cat.category === 'structure') continue;
        const link = linkParts(it.link);
        const key = [it.catalogueId, it.price ?? '', link?.href ?? ''].join('|');
        const have = grouped.get(key);
        if (have) have.count += 1;
        else
          grouped.set(key, {
            name: cat.name,
            count: 1,
            size: `${formatLength(it.dims.w, units, 'small')} × ${formatLength(it.dims.d, units, 'small')}`,
            ...(it.price !== undefined ? { price: it.price } : {}),
            ...(link ? { link: link.href, linkLabel: link.label } : {}),
          });
      }
      out.push({
        key: `${level.id}:${room.id}`,
        levelId: level.id,
        levelName: level.name,
        roomId: room.id,
        name,
        area: formatArea(d.area, units),
        detected: d,
        floor,
        walls,
        woodwork,
        items: [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name)),
      });
    }
  }
  return out;
}
