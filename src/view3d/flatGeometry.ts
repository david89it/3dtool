// Flat pieces of the scene: floors and ceilings as polygons, and the strip of floor under a doorway.

import * as THREE from 'three';
import type { Level, Vec2 } from '../model/types';
import type { DetectedRoom } from '../geometry/rooms';
import type { WallSides } from '../model/faces';
import { perpL, pointInPolygon, signedArea } from '../geometry/vec';
import { wallDir } from './wallProfile';

const MM = 0.001;

/** Flat polygon at a height with UVs in metres. Normal up or down. Optional holes (loops inside it) are left open. */
export function flatPolygon(poly: Vec2[], heightMm: number, up: boolean, heightOf?: (p: Vec2) => number, holes: Vec2[][] = []): THREE.BufferGeometry | null {
  if (poly.length < 3) return null;
  const pts = signedArea(poly) < 0 ? [...poly].reverse() : poly;
  const hs = holes.filter((h) => h.length >= 3).map((h) => (signedArea(h) > 0 ? [...h].reverse() : h));
  const all = [...pts, ...hs.flat()];
  const tris = THREE.ShapeUtils.triangulateShape(
    pts.map((p) => new THREE.Vector2(p.x, p.y)),
    hs.map((h) => h.map((p) => new THREE.Vector2(p.x, p.y))),
  );
  const pos: number[] = [];
  const uv: number[] = [];
  for (const p of all) {
    pos.push(p.x * MM, (heightOf ? heightOf(p) : heightMm) * MM, p.y * MM);
    uv.push(p.x * MM, p.y * MM);
  }
  const idx: number[] = [];
  for (const [i, j, k] of tris) {
    // Normal's y component for (i, j, k) in world (x, z): -(cross in plan).
    const ci = all[i];
    const cj = all[j];
    const ck = all[k];
    const planCross = (cj.x - ci.x) * (ck.y - ci.y) - (cj.y - ci.y) * (ck.x - ci.x);
    const facesUp = planCross < 0;
    if (facesUp === up) idx.push(i, j, k);
    else idx.push(i, k, j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Closed loops of walls drawn inside this room without touching it (a free-standing cupboard or cubicle). They have their own floor and ceiling, so this room leaves them out. */
export function islandsIn(r: DetectedRoom, all: DetectedRoom[]): Vec2[][] {
  if (r.solid || r.inner.length < 3) return [];
  return all.filter((o) => o !== r && !o.solid && o.inner.length >= 3 && o.area < r.area && o.inner.every((p) => pointInPolygon(p, r.inner))).map((o) => o.inner);
}


/**
 * A strip of floor in each doorway (an opening that reaches the floor), because a room's floor
 * stops at its wall faces and would leave a see-through gap under the door. It takes the finish of
 * the room on the wall's left, else its right; the texture lines up with the rooms either side.
 */
export function thresholdFloors(level: Level, sides: Map<string, WallSides>): { roomId: string; key: string; geometry: THREE.BufferGeometry }[] {
  const out: { roomId: string; key: string; geometry: THREE.BufferGeometry }[] = [];
  for (const w of level.walls) {
    const side = sides.get(w.id);
    const room = side?.L?.room ?? side?.R?.room;
    if (!room) continue;
    const { a, d, length } = wallDir(level, w);
    if (length < 1) continue;
    const n = perpL(d);
    const half = w.thickness / 2;
    for (const o of w.openings) {
      if (o.sill > 1) continue;
      const u0 = Math.max(0, o.offset);
      const u1 = Math.min(length, o.offset + o.width);
      if (u1 - u0 < 1) continue;
      const at = (u: number, v: number): Vec2 => ({ x: a.x + d.x * u + n.x * v, y: a.y + d.y * u + n.y * v });
      const geometry = flatPolygon([at(u0, -half), at(u1, -half), at(u1, half), at(u0, half)], level.elevation, true);
      if (geometry) out.push({ roomId: room.id, key: `floor:${room.id}:doorway:${o.id}`, geometry });
    }
  }
  return out;
}
