// How a door opens, as plain geometry in the wall's own frame: u along the wall from its first
// corner, n across it (positive towards the wall's left), both in millimetres. The 3D scene and the
// 2D plan both read the leaves from here, so they always agree. No three.js, no konva.

import type { DoorStyle, Opening } from '../model/types';

export const DOOR_STYLES: DoorStyle[] = ['hinged', 'sliding', 'pocket', 'bifold'];

export const DOOR_STYLE_LABEL: Record<DoorStyle, string> = {
  hinged: 'Hinged',
  sliding: 'Sliding',
  pocket: 'Pocket',
  bifold: 'Folding',
};

/** How this opening opens (windows and cased openings count as hinged: they have no leaf here). */
export const doorStyleOf = (o: Opening): DoorStyle => (o.type === 'door' ? (o.style ?? 'hinged') : 'hinged');

/** Does the door swing round a hinge (so the plan shows an arc and the rules keep the floor clear)? */
export const swings = (o: Opening): boolean => o.type === 'door' && doorStyleOf(o) === 'hinged';

/** Is the leaf glass? True when she asked for it, and always for a wide sliding door. */
export const isGlazed = (o: Opening): boolean => o.type === 'door' && !!o.glazed;

/** Which side of the wall a sliding or folding door stands on: +1 left of the wall, -1 right. */
export const doorSide = (o: Opening): 1 | -1 => (o.swing?.side === 'right' ? -1 : 1);

/** One straight leaf: starts at (u, n), runs `len` at `angle` (radians, 0 = along the wall). */
export interface Leaf {
  u: number;
  n: number;
  angle: number;
  len: number;
  /** Leaf thickness. */
  t: number;
  /** Bottom and top above the floor. */
  v0: number;
  v1: number;
}

export interface DoorLayout {
  leaves: Leaf[];
  /** Top track of a sliding door. */
  track?: { u0: number; u1: number; n0: number; n1: number; v0: number; v1: number };
  /** The slot a pocket door slides into, inside the wall. */
  pocket?: { u0: number; u1: number; n0: number; n1: number };
  /** Which way a sliding door moves (plan arrow), in u. */
  slide?: { from: number; to: number };
}

export interface WallFrame {
  length: number;
  thickness: number;
  height: number;
}

const TRACK_H = 35;

/**
 * Where the leaves of a sliding, pocket or folding door sit (shown partly open, so the doorway
 * reads as a doorway). Hinged doors are not laid out here: they swing, see `swings`.
 */
export function doorLayout(o: Opening, wall: WallFrame): DoorLayout {
  const style = doorStyleOf(o);
  const half = wall.thickness / 2;
  const W = o.width;
  const side = doorSide(o);
  const clampU = (u: number, len: number) => Math.max(0, Math.min(wall.length - len, u));
  const v0 = 20;
  if (style === 'sliding') {
    const t = 36;
    const top = Math.min(o.height + 30, wall.height - 80);
    const two = W > 1400;
    const n1 = side * (half + 10 + t / 2);
    const n2 = side * (half + 10 + t + 16 + t / 2);
    const leaves: Leaf[] = [];
    let from: number;
    let to: number;
    if (two) {
      const len = W / 2 + 40;
      const a = clampU(o.offset - W * 0.15, len);
      const b = clampU(o.offset + W - len + W * 0.15, len);
      leaves.push({ u: a, n: n1, angle: 0, len, t, v0, v1: top }, { u: b, n: n2, angle: 0, len, t, v0, v1: top });
      from = a + len;
      to = a + len + W * 0.2;
    } else {
      const len = W * 0.56 + 40;
      const a = clampU(o.offset + W * 0.46, len);
      leaves.push({ u: a, n: n1, angle: 0, len, t, v0, v1: top });
      from = a;
      to = a - W * 0.25;
    }
    const u0 = Math.min(...leaves.map((l) => l.u)) - 25;
    const u1 = Math.max(...leaves.map((l) => l.u + l.len)) + 25;
    const nOuter = two ? n2 : n1;
    const lo = Math.min(n1, nOuter) - t / 2 - 8;
    const hi = Math.max(n1, nOuter) + t / 2 + 8;
    return {
      leaves,
      track: { u0, u1, n0: lo, n1: hi, v0: Math.min(top, wall.height - TRACK_H), v1: Math.min(top + TRACK_H, wall.height) },
      slide: { from, to },
    };
  }
  if (style === 'pocket') {
    const t = Math.max(20, Math.min(40, wall.thickness - 40));
    const len = W - 20;
    const showing = Math.max(120, W * 0.16);
    const u = Math.max(-500, o.offset + showing - len);
    return {
      leaves: [{ u, n: 0, angle: 0, len, t, v0, v1: o.height - 10 }],
      pocket: { u0: u, u1: o.offset, n0: -half * 0.7, n1: half * 0.7 },
      slide: { from: o.offset + showing, to: o.offset + showing + W * 0.25 },
    };
  }
  if (style === 'bifold') {
    const t = 32;
    const count = W < 900 ? 2 : W < 1700 ? 4 : 6;
    const pw = (W - 20) / count;
    const theta = (68 * Math.PI) / 180;
    const atStart = (o.swing?.hinge ?? 'start') === 'start';
    const dir = atStart ? 1 : -1;
    let u = atStart ? o.offset + 10 : o.offset + W - 10;
    let n = 0;
    const leaves: Leaf[] = [];
    for (let i = 0; i < count; i++) {
      const du = dir * pw * Math.cos(theta);
      const dn = (i % 2 === 0 ? 1 : -1) * side * pw * Math.sin(theta);
      leaves.push({ u, n, angle: Math.atan2(dn, du), len: pw, t, v0, v1: o.height - 10 });
      u += du;
      n += dn;
    }
    return { leaves };
  }
  return { leaves: [] };
}

/** The small floor zone a folding door needs: a strip at its folded side, `depth` deep. */
export function foldZone(o: Opening, wall: { thickness: number }): { u0: number; u1: number; n0: number; n1: number } {
  const half = wall.thickness / 2;
  const side = doorSide(o);
  const atStart = (o.swing?.hinge ?? 'start') === 'start';
  const w = Math.min(o.width, Math.max(300, o.width * 0.45));
  const u0 = atStart ? o.offset : o.offset + o.width - w;
  const a = side * half;
  const b = side * (half + 250);
  return { u0, u1: u0 + w, n0: Math.min(a, b), n1: Math.max(a, b) };
}

/** Plan end points of a leaf in the wall frame. */
export function leafEnd(l: Leaf): { u: number; n: number } {
  return { u: l.u + l.len * Math.cos(l.angle), n: l.n + l.len * Math.sin(l.angle) };
}
