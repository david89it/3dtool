// Wall frames: each straight wall of a room as a little coordinate system, so a layout
// can be written as "against this wall, 450 mm in front of the sofa" and turned into plan
// millimetres. Pure maths; no React.

import type { Vec2 } from '../model/types';
import { cross, norm, perpL, pointInPolygon, sub } from '../geometry/vec';
import { rayDistance } from '../view3d/cameraViews';

export interface WallFrame {
  /** Start of the wall's inside face. */
  o: Vec2;
  /** Unit vector along the wall. */
  u: Vec2;
  /** Unit vector from the wall into the room. */
  n: Vec2;
  len: number;
  /** Free distance straight across the room from the middle of the wall. */
  depth: number;
  /** The wall facing this one is parallel to it (a rectangle-ish room), so a unit can sit flush on it. */
  flushOpposite: boolean;
}

/** Point in a frame: x along the wall, y out from it. */
export const framePoint = (f: Pick<WallFrame, 'o' | 'u' | 'n'>, x: number, y: number): Vec2 => ({
  x: f.o.x + f.u.x * x + f.n.x * y,
  y: f.o.y + f.u.y * x + f.n.y * y,
});

/** Drops corners that sit on a straight line (a wall split in two is still one wall to furnish against). */
export function straighten(poly: Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = sub(poly[i], poly[(i + n - 1) % n]);
    const b = sub(poly[(i + 1) % n], poly[i]);
    const la = Math.hypot(a.x, a.y);
    const lb = Math.hypot(b.x, b.y);
    if (la < 1 || lb < 1) continue;
    const straight = Math.abs(cross(a, b)) / (la * lb) < 0.01 && a.x * b.x + a.y * b.y > 0;
    if (!straight) out.push(poly[i]);
  }
  return out.length >= 3 ? out : poly;
}

/** Every straight wall of the room, longest first (ties keep the room's own order). */
export function roomFrames(inner: Vec2[]): WallFrame[] {
  const poly = straighten(inner);
  const frames: WallFrame[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 600) continue;
    const u = norm(sub(b, a));
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    let n = perpL(u);
    if (!pointInPolygon({ x: mid.x + n.x * 100, y: mid.y + n.y * 100 }, poly)) n = { x: -n.x, y: -n.y };
    const depth = rayDistance(mid, n, poly);
    const probe = (x: number) => rayDistance({ x: a.x + u.x * x + n.x * 20, y: a.y + u.y * x + n.y * 20 }, n, poly) + 20;
    const flushOpposite = depth > 0 && [0.3, 0.7].every((t) => Math.abs(probe(len * t) - depth) < 40);
    frames.push({ o: a, u, n, len, depth, flushOpposite });
  }
  return frames
    .map((f, i) => ({ f, i }))
    .sort((p, q) => q.f.len - p.f.len || p.i - q.i)
    .map((p) => p.f);
}
