// The top shape of an opening (square, round arch or shallow arch) as plain geometry in the wall's
// own frame: u across the opening from its left edge, v up from the floor, millimetres.
// The 3D scene and the 2D plan both read it from here. No three.js, no konva.

import type { HeadShape, Opening } from '../model/types';

export const HEAD_SHAPES: HeadShape[] = ['square', 'arch', 'segmental'];

export const HEAD_LABEL: Record<HeadShape, string> = {
  square: 'Square',
  arch: 'Arch',
  segmental: 'Shallow arch',
};

/** The springing (where the curve starts) stays at least this high where the opening is tall enough. */
export const MIN_SPRINGING = 2000;
/** Below this much rise the curve is not worth drawing, so the head stays square. */
const MIN_RISE = 40;

export const headOf = (o: Pick<Opening, 'head'>): HeadShape => o.head ?? 'square';

/**
 * How far the curve rises above its springing line, for an opening whose crown is at `crown` (mm
 * above the floor). Round arch: half the width (a semicircle), capped so the springing is at least
 * 2.0 m. Shallow arch: an eighth of the width, same cap. Where the cap would leave almost nothing
 * (a door, or a window head under 2.2 m) the cap is dropped and the curve may use up to 40% of the
 * opening's height, so a 0.8 m arched door still gets a proper curve.
 */
export function headRise(shape: HeadShape, width: number, crown: number, sill = 0): number {
  if (shape === 'square') return 0;
  const natural = shape === 'arch' ? width / 2 : width / 8;
  const cap = crown - MIN_SPRINGING;
  const roomy = shape === 'arch' ? 120 : 60;
  const limit = cap >= roomy ? cap : 0.4 * (crown - sill);
  const rise = Math.min(natural, limit);
  return rise < MIN_RISE ? 0 : rise;
}

/** The rise of this opening's head (0 when square). */
export function openingRise(o: Opening): number {
  return headRise(headOf(o), o.width, o.sill + o.height, o.sill);
}

/** Height of the springing line above the floor (the crown when square). */
export const springing = (o: Opening): number => o.sill + o.height - openingRise(o);

/**
 * Points along the head from the left springing to the right one (u from 0 to width, v above the
 * floor). A round arch is half an ellipse, a circle when the rise is half the width. A shallow arch
 * is a circular segment.
 */
export function headCurve(shape: HeadShape, width: number, springV: number, rise: number, segments = 24): { u: number; v: number }[] {
  const pts: { u: number; v: number }[] = [];
  if (shape === 'square' || rise <= 0) return [{ u: 0, v: springV }, { u: width, v: springV }];
  if (shape === 'arch') {
    for (let i = 0; i <= segments; i++) {
      const t = Math.PI - (Math.PI * i) / segments;
      pts.push({ u: width / 2 + (width / 2) * Math.cos(t), v: springV + rise * Math.sin(t) });
    }
    return pts;
  }
  // Circular segment: radius from chord and rise, centre below the springing line.
  const R = (width * width) / (8 * rise) + rise / 2;
  const cy = springV + rise - R;
  const half = Math.asin(Math.min(1, width / 2 / R));
  for (let i = 0; i <= segments; i++) {
    const t = -half + (2 * half * i) / segments;
    pts.push({ u: width / 2 + R * Math.sin(t), v: cy + R * Math.cos(t) });
  }
  return pts;
}

/** Height of the head's underside at distance `u` from the opening's left edge. */
export function headHeightAt(o: Opening, u: number): number {
  const rise = openingRise(o);
  const sp = o.sill + o.height - rise;
  if (rise <= 0 || u <= 0 || u >= o.width) return rise <= 0 ? sp : sp;
  const shape = headOf(o);
  if (shape === 'arch') {
    const x = (u - o.width / 2) / (o.width / 2);
    return sp + rise * Math.sqrt(Math.max(0, 1 - x * x));
  }
  const R = (o.width * o.width) / (8 * rise) + rise / 2;
  const cy = sp + rise - R;
  return cy + Math.sqrt(Math.max(0, R * R - (u - o.width / 2) ** 2));
}

/** Push a polyline sideways by `d` (positive = outwards, away from the opening's centre). */
export function offsetCurve(pts: { u: number; v: number }[], d: number): { u: number; v: number }[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b.u - a.u;
    let ty = b.v - a.v;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    // Travelling left to right over the top, the outside is to the left of the direction.
    return { u: p.u - ty * d, v: p.v + tx * d };
  });
}
