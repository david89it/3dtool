// Floor and wall finishes: a small palette of swatches, each drawn as a
// procedural canvas texture (no image files to ship). Paint colours live in
// src/model/palette.ts; findSurface() resolves any finish value.

import type { FloorPattern, Room, Wall } from '../model/types';
import { finishPattern } from '../model/floorPatterns';
import { drawWoodPattern } from './floorTextures';
import { paintFloorFinish } from './floorFinishData';
import { rng, shade } from './drawUtil';
import { findPaint, isHex, paintHex, paintName, WHITE_PAINT_ID } from '../model/palette';

export type FinishKind =
  | 'timber'
  | 'carpet'
  | 'tile'
  | 'stacked'
  | 'cork'
  | 'concrete'
  | 'paint'
  | 'panel'
  | 'herringbone'
  | 'chevron'
  | 'encaustic'
  | 'sisal'
  | 'rubber';

export interface Finish {
  id: string;
  name: string;
  kind: FinishKind;
  color: string; // swatch chip and base colour
  /** Metres of floor or wall that one copy of the texture covers. */
  tileM: number;
  roughness: number;
  /** Turn the texture (radians) when it is laid, e.g. herringbone at 45 degrees. */
  rotation?: number;
  /** Timber: boards of one even tone, for rooms where a busy floor would fight the furniture. */
  even?: boolean;
}

export const FLOOR_FINISHES: Finish[] = [
  { id: 'floor-oak', name: 'Oak boards', kind: 'timber', color: '#b98f5e', tileM: 1.2, roughness: 0.6 },
  { id: 'floor-pale-oak', name: 'Pale oak', kind: 'timber', color: '#d9bf98', tileM: 1.2, roughness: 0.6 },
  { id: 'floor-pale-oak-even', name: 'Even pale oak', kind: 'timber', color: '#d9c3a0', tileM: 1.2, roughness: 0.6, even: true },
  { id: 'floor-pine-even', name: 'Even pine boards', kind: 'timber', color: '#c4915a', tileM: 1.2, roughness: 0.6, even: true },
  { id: 'floor-walnut', name: 'Walnut', kind: 'timber', color: '#6e4b33', tileM: 1.2, roughness: 0.55 },
  { id: 'floor-carpet-grey', name: 'Grey carpet', kind: 'carpet', color: '#8e8f8d', tileM: 0.5, roughness: 1 },
  { id: 'floor-carpet-oatmeal', name: 'Oatmeal carpet', kind: 'carpet', color: '#cbbfa8', tileM: 0.5, roughness: 1 },
  { id: 'floor-tile-white', name: 'White tile', kind: 'tile', color: '#ecebe7', tileM: 1.2, roughness: 0.3 },
  { id: 'floor-tile-grey', name: 'Grey tile', kind: 'tile', color: '#a19f9a', tileM: 1.2, roughness: 0.35 },
  { id: 'floor-cork', name: 'Cork', kind: 'cork', color: '#b98a5a', tileM: 0.6, roughness: 0.9 },
  { id: 'floor-concrete', name: 'Painted concrete', kind: 'concrete', color: '#b4b2ad', tileM: 2, roughness: 0.8 },
  { id: 'floor-herringbone', name: 'Herringbone oak', kind: 'herringbone', color: '#b98f5e', tileM: 1, roughness: 0.55, rotation: Math.PI / 4 },
  { id: 'floor-chevron', name: 'Chevron oak', kind: 'chevron', color: '#c29a68', tileM: 1, roughness: 0.55 },
  { id: 'floor-encaustic', name: 'Pattern tile', kind: 'encaustic', color: '#e9dfc9', tileM: 0.8, roughness: 0.35 },
  { id: 'floor-sisal', name: 'Sisal', kind: 'sisal', color: '#c4ad7e', tileM: 0.5, roughness: 1 },
  { id: 'floor-rubber', name: 'Studded rubber', kind: 'rubber', color: '#44454a', tileM: 0.6, roughness: 0.7 },
];

export const WALL_FINISHES: Finish[] = [
  { id: 'wall-white', name: 'White', kind: 'paint', color: '#f4f3ef', tileM: 1, roughness: 0.95 },
  { id: 'wall-warm-white', name: 'Warm white', kind: 'paint', color: '#efe7d8', tileM: 1, roughness: 0.95 },
  { id: 'wall-sage', name: 'Sage', kind: 'paint', color: '#b7c2a7', tileM: 1, roughness: 0.95 },
  { id: 'wall-blue-grey', name: 'Blue-grey', kind: 'paint', color: '#a9b4bd', tileM: 1, roughness: 0.95 },
  { id: 'wall-plaster-pink', name: 'Plaster pink', kind: 'paint', color: '#e2c1b3', tileM: 1, roughness: 0.95 },
  { id: 'wall-tile-white', name: 'White tile', kind: 'tile', color: '#f2f1ee', tileM: 1.2, roughness: 0.25 },
  { id: 'wall-tile-beige-stacked', name: 'Beige stacked tile', kind: 'stacked', color: '#d9ccb4', tileM: 1.2, roughness: 0.3 },
  { id: 'wall-timber-panel', name: 'Timber panelling', kind: 'panel', color: '#c49a6c', tileM: 1.2, roughness: 0.6 },
];

const WET = /kitchen|bath|shower|wc|toilet|utility|cloak/i;

/** Defaults that match the listing photos: pale oak everywhere, grey tile in the bathroom. */
export function defaultFloorId(roomName: string): string {
  return /bath|shower|wc/i.test(roomName) ? 'floor-tile-grey' : 'floor-pale-oak';
}

export function defaultWallId(roomName: string): string {
  return /bath|shower/i.test(roomName) ? 'wall-tile-white' : 'wall-white';
}

export function findFinish(id: string | undefined, list: Finish[]): Finish | undefined {
  return list.find((f) => f.id === id);
}

/** Any finish value: a floor or wall finish id, a paint id, or a hex colour. */
export function findSurface(id: string | undefined): Finish | undefined {
  if (!id) return undefined;
  const hit = findFinish(id, FLOOR_FINISHES) ?? findFinish(id, WALL_FINISHES);
  if (hit) return hit;
  const hex = paintHex(id);
  if (!hex) return undefined;
  return { id: isHex(id) ? hex : (findPaint(id)?.id ?? id), name: paintName(id), kind: 'paint', color: hex, tileM: 1, roughness: 0.95 };
}

/** The plain colour of a finish value (for swatches, the plan and the ceiling), or undefined. */
export function surfaceColor(id: string | undefined): string | undefined {
  return findSurface(id)?.color;
}

/** What a face of a wall wears: its own paint, else the room's wall finish, else the default. */
export function wallFaceFinishId(room: Pick<Room, 'name' | 'wallFinish'> | undefined, wall: Pick<Wall, 'faces'>, side: 'L' | 'R'): string {
  return wall.faces?.[side] ?? (room ? (room.wallFinish ?? defaultWallId(room.name)) : 'wall-white');
}

/** Ceiling paint of a room; white by default. */
export function ceilingFinishId(room: Pick<Room, 'ceilingFinish'> | undefined): string {
  return room?.ceilingFinish ?? WHITE_PAINT_ID;
}

/** Woodwork colour of a room as hex, or undefined for the standard white. */
export function woodworkHex(room: Pick<Room, 'woodworkColor'> | undefined): string | undefined {
  return paintHex(room?.woodworkColor);
}

/**
 * The lease (brochure) asks for carpet everywhere except the kitchen and
 * bathroom, where cork or rubber is allowed. Returns a plain-language hint,
 * or null when the choice is fine.
 */
export function leaseHint(roomName: string, floor: Finish): string | null {
  if (floor.kind === 'carpet') return null;
  if (WET.test(roomName)) {
    return floor.kind === 'cork' || floor.kind === 'rubber'
      ? null
      : 'The lease allows cork or rubber in the kitchen and bathroom. Check with the landlord before laying anything else.';
  }
  if (floor.kind === 'sisal') {
    return 'Sisal is a woven floor covering, closer to carpet than boards, but the lease says carpet. Check with the landlord that it counts before laying it.';
  }
  return 'The lease asks for carpet in this room (to stop noise reaching the flat below). Check with the landlord before laying a hard floor.';
}

/** Paint one tile of a finish onto a square canvas. `pattern` overrides how a wood floor is laid. */
export function drawFinish(ctx: CanvasRenderingContext2D, f: Finish, size: number, pattern?: FloorPattern): void {
  if (paintFloorFinish(ctx, f, size)) return;
  const r = rng(f.id);
  ctx.fillStyle = f.color;
  ctx.fillRect(0, 0, size, size);
  switch (f.kind) {
    case 'timber':
    case 'herringbone':
    case 'chevron':
      drawWoodPattern(ctx, pattern ?? finishPattern(f.kind), f.color, size, f.id, f.even ? 0.07 : undefined);
      break;
    case 'tile': {
      const n = 4;
      const t = size / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          ctx.fillStyle = shade(f.color, 0.96 + r() * 0.06);
          ctx.fillRect(i * t + 2, j * t + 2, t - 4, t - 4);
          if (f.id === 'wall-tile-white') {
            // A hint of the marble in the photos.
            ctx.strokeStyle = 'rgba(120,120,125,0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(i * t + r() * t, j * t);
            ctx.quadraticCurveTo(i * t + r() * t, j * t + t / 2, i * t + r() * t, j * t + t);
            ctx.stroke();
          }
        }
      ctx.fillStyle = shade(f.color, 0.78);
      for (let i = 0; i <= n; i++) {
        ctx.fillRect(i * t - 2, 0, 4, size);
        ctx.fillRect(0, i * t - 2, size, 4);
      }
      break;
    }
    case 'stacked': {
      // Long thin tiles laid upright in a stack: 12 columns, 3 tiles high in each, a soft grout line, a little variation.
      const cols = 12;
      const rows = 3;
      const tw = size / cols;
      const th = size / rows;
      ctx.fillStyle = shade(f.color, 0.82);
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          ctx.fillStyle = shade(f.color, 0.97 + r() * 0.07);
          ctx.fillRect(i * tw + 1.5, j * th + 1.5, tw - 3, th - 3);
        }
      break;
    }
    case 'panel': {
      const n = 8;
      const w = size / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = shade(f.color, 0.92 + r() * 0.14);
        ctx.fillRect(i * w, 0, w, size);
        ctx.fillStyle = shade(f.color, 0.65);
        ctx.fillRect(i * w, 0, 2, size);
      }
      break;
    }
    case 'encaustic': {
      // Cream tiles with a navy diamond, a terracotta centre and teal corners.
      const n = 4;
      const t = size / n;
      ctx.fillStyle = '#ece3cf';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const cx = i * t + t / 2;
          const cy = j * t + t / 2;
          ctx.fillStyle = shade('#ece3cf', 0.97 + r() * 0.05);
          ctx.fillRect(i * t + 1, j * t + 1, t - 2, t - 2);
          ctx.fillStyle = '#2d3f5c';
          ctx.beginPath();
          ctx.moveTo(cx, cy - t * 0.42);
          ctx.lineTo(cx + t * 0.42, cy);
          ctx.lineTo(cx, cy + t * 0.42);
          ctx.lineTo(cx - t * 0.42, cy);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ece3cf';
          ctx.beginPath();
          ctx.arc(cx, cy, t * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#b5593f';
          ctx.beginPath();
          ctx.arc(cx, cy, t * 0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2f6f6a';
          for (const [px, py] of [[i * t, j * t], [i * t + t, j * t], [i * t, j * t + t], [i * t + t, j * t + t]]) {
            ctx.beginPath();
            ctx.arc(px, py, t * 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      ctx.fillStyle = 'rgba(90,80,65,0.6)';
      for (let i = 0; i <= n; i++) {
        ctx.fillRect(i * t - 1.5, 0, 3, size);
        ctx.fillRect(0, i * t - 1.5, size, 3);
      }
      break;
    }
    case 'carpet':
    case 'cork':
    case 'concrete':
    case 'sisal':
    case 'rubber':
    case 'paint':
      break;
  }
}
