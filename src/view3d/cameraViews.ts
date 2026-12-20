// Smart camera: where to stand in a room and where to look. Pure maths in
// plan millimetres (no three.js), so it is tested without a browser.
//
// A good view stands at eye height, looks across the room (never at a wall a
// metre away) and, when it can, takes in a window. Walk starts from the best
// such view; the "Views" stills are the best two corner or doorway views plus
// one slightly raised "magazine" view.

import type { Level, Vec2 } from '../model/types';
import type { DetectedRoom } from '../geometry/rooms';
import { computeJoints, type JointData } from '../geometry/joints';
import { cross, distanceToPolygonEdges, dist, norm, pointInPolygon, sub } from '../geometry/vec';

export const EYE_MM = 1600;
/** Wide but not distorted: horizontal field of view of the stills. */
export const STILL_FOV_H = 65;
export const MAGAZINE_EYE_MM = 2100;
const LOOK_AT_MM = 1000;
const MM = 0.001;

export interface Still {
  id: 'doorway' | 'corner' | 'corner-2' | 'magazine';
  label: string;
  /** Where the eye is (plan mm) and the way it looks (unit vector on the plan). */
  eye: Vec2;
  dir: Vec2;
  /** Heights above the floor, mm. */
  eyeY: number;
  lookY: number;
  /** How far ahead (plan mm) the camera aims. */
  lookDist: number;
  /** Horizontal field of view, degrees. */
  fovH: number;
}

/** Yaw (radians) for a plan direction, in the walk rig's convention: forward at yaw t is (-sin t, -cos t). */
export const yawOf = (d: Vec2): number => Math.atan2(-d.x, -d.y);
const rot = (d: Vec2, rad: number): Vec2 => ({ x: d.x * Math.cos(rad) - d.y * Math.sin(rad), y: d.x * Math.sin(rad) + d.y * Math.cos(rad) });

/** Distance from p along unit dir to the first edge of the polygon (0 when it never hits). */
export function rayDistance(p: Vec2, dir: Vec2, poly: Vec2[]): number {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const e = sub(poly[(i + 1) % poly.length], a);
    const den = cross(dir, e);
    if (Math.abs(den) < 1e-9) continue;
    const ap = sub(a, p);
    const t = cross(ap, e) / den;
    const u = cross(ap, dir) / den;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) best = t;
  }
  return best === Infinity ? 0 : best;
}

interface Door {
  /** The door's centre on the wall line. */
  at: Vec2;
  /** Unit vector pointing from the door into the room. */
  inward: Vec2;
}

interface RoomFeatures {
  doors: Door[];
  windows: Vec2[];
}

/** Doors and windows on the walls around a room (plan mm). */
export function roomFeatures(level: Level, room: DetectedRoom, joints: JointData = computeJoints(level)): RoomFeatures {
  const doors: Door[] = [];
  const windows: Vec2[] = [];
  const walls = new Set(room.edges.map((e) => e.wallId));
  for (const w of level.walls) {
    if (!walls.has(w.id)) continue;
    const o = joints.outlines.get(w.id);
    if (!o) continue;
    for (const op of w.openings) {
      const along = op.offset + op.width / 2;
      const at = { x: o.a.x + o.dir.x * along, y: o.a.y + o.dir.y * along };
      if (op.type === 'window' || op.type === 'bayWindow') windows.push(at);
      else if (op.type === 'door' || op.type === 'opening') {
        for (const sign of [1, -1]) {
          const inward = { x: -o.dir.y * sign, y: o.dir.x * sign };
          if (pointInPolygon({ x: at.x + inward.x * 500, y: at.y + inward.y * 500 }, room.inner)) {
            doors.push({ at, inward });
            break;
          }
        }
      }
    }
  }
  return { doors, windows };
}

/** How good a look is: the depth you see (centre counts most) plus a bonus for a window in view. */
export function scoreView(eye: Vec2, dir: Vec2, poly: Vec2[], windows: Vec2[], fovDeg: number): number {
  const half = (fovDeg / 2) * (Math.PI / 180);
  let sum = 0;
  let n = 0;
  for (let k = -4; k <= 4; k++) {
    sum += rayDistance(eye, rot(dir, (k / 4) * half), poly);
    n++;
  }
  const centre = rayDistance(eye, dir, poly);
  let bonus = 0;
  for (const w of windows) {
    const to = sub(w, eye);
    const d = Math.hypot(to.x, to.y);
    if (d < 300) continue;
    const u = { x: to.x / d, y: to.y / d };
    const ang = Math.acos(Math.max(-1, Math.min(1, u.x * dir.x + u.y * dir.y)));
    if (ang <= half * 0.8 && rayDistance(eye, u, poly) >= d - 200) bonus = 900;
  }
  return 0.6 * centre + 0.4 * (sum / n) + bonus;
}

/** The best direction to look in from one spot. */
export function bestLook(eye: Vec2, poly: Vec2[], windows: Vec2[], fovDeg: number, stepDeg = 5): { dir: Vec2; score: number } {
  let best = { dir: { x: 0, y: -1 }, score: -1 };
  for (let a = 0; a < 360; a += stepDeg) {
    const dir = rot({ x: 0, y: -1 }, (a * Math.PI) / 180);
    const score = scoreView(eye, dir, poly, windows, fovDeg);
    if (score > best.score) best = { dir, score };
  }
  return best;
}

const clearOf = (p: Vec2, blockers: Vec2[][]) => blockers.every((b) => !pointInPolygon(p, b) && distanceToPolygonEdges(p, b) > 250);
const roomy = (p: Vec2, poly: Vec2[], margin: number) => pointInPolygon(p, poly) && distanceToPolygonEdges(p, poly) >= margin;

/** A spot just inside each corner, 350 mm from both walls, pointing at the room. */
export function cornerSpots(poly: Vec2[], margin = 350): Vec2[] {
  const out: Vec2[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const v = poly[i];
    const u1 = norm(sub(poly[(i + n - 1) % n], v));
    const u2 = norm(sub(poly[(i + 1) % n], v));
    const sum = { x: u1.x + u2.x, y: u1.y + u2.y };
    if (Math.hypot(sum.x, sum.y) < 0.1) continue; // a straight run, not a corner
    const bis = norm(sum);
    const sinHalf = Math.sqrt(Math.max(0, (1 - (u1.x * u2.x + u1.y * u2.y)) / 2));
    const d = margin / Math.max(sinHalf, 0.35);
    for (const s of [1, -1]) {
      const p = { x: v.x + bis.x * d * s, y: v.y + bis.y * d * s };
      if (roomy(p, poly, margin - 40)) {
        out.push(p);
        break;
      }
    }
  }
  return out;
}

const spreadOf = (poly: Vec2[]) => {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
};

/**
 * Where to start walking in a room, and what to face: just inside its door when it
 * has one (clear of furniture), otherwise the middle; looking along the longest view,
 * toward a window when one is there. Never at a nearby wall.
 */
/** The clear spot nearest the middle of the room: the label point, or the first clear point in rings of 150 mm around it. */
export function centreSpot(room: DetectedRoom, blockers: Vec2[][] = []): Vec2 {
  const poly = room.inner;
  const c = room.label;
  const ok = (p: Vec2) => roomy(p, poly, 300) && clearOf(p, blockers);
  if (ok(c)) return c;
  for (let r = 150; r <= 4000; r += 150) {
    for (let a = 0; a < 360; a += 15) {
      const p = { x: c.x + Math.cos((a * Math.PI) / 180) * r, y: c.y + Math.sin((a * Math.PI) / 180) * r };
      if (ok(p)) return p;
    }
  }
  return c;
}

/** Where Walk puts you in a room: standing in the middle (clear of furniture), facing its deepest view. */
export function walkStart(level: Level, room: DetectedRoom, blockers: Vec2[][] = []): { stand: Vec2; face: Vec2 } {
  void level;
  const stand = centreSpot(room, blockers);
  // Face the deepest view across the room (windows not favoured: from the middle they are usually close).
  const { dir } = bestLook(stand, room.inner, [], 80);
  return { stand, face: { x: stand.x + dir.x * 1000, y: stand.y + dir.y * 1000 } };
}

interface Candidate {
  eye: Vec2;
  dir: Vec2;
  score: number;
  door: boolean;
}

/** Three good stills of a room: doorway or corner, the opposite corner, and a raised "magazine" view. */
export function roomStills(level: Level, room: DetectedRoom, blockers: Vec2[][] = []): Still[] {
  const { doors, windows } = roomFeatures(level, room);
  const poly = room.inner;
  const spots: { p: Vec2; door: boolean }[] = [
    ...doors.map((d) => ({ p: { x: d.at.x + d.inward.x * 600, y: d.at.y + d.inward.y * 600 }, door: true })),
    ...cornerSpots(poly).map((p) => ({ p, door: false })),
  ].filter((s) => roomy(s.p, poly, 300) && clearOf(s.p, blockers));
  if (spots.length === 0) spots.push({ p: room.label, door: false });

  const cands: Candidate[] = spots.map((s) => {
    const look = bestLook(s.p, poly, windows, STILL_FOV_H);
    return { eye: s.p, dir: look.dir, score: look.score, door: s.door };
  });
  cands.sort((a, b) => b.score - a.score);

  const spread = spreadOf(poly);
  const farFrom = (c: Candidate, taken: Candidate[], frac: number) =>
    taken.every((t) => dist(c.eye, t.eye) >= spread * frac && c.dir.x * t.dir.x + c.dir.y * t.dir.y < 0.8);
  const pick = (taken: Candidate[]): Candidate => {
    const rest = cands.filter((c) => !taken.includes(c));
    return rest.find((c) => farFrom(c, taken, 0.3)) ?? rest.find((c) => farFrom(c, taken, 0.12)) ?? rest[0] ?? cands[0];
  };
  const first = cands.find((c) => c.door) ?? cands[0];
  const second = pick([first]);
  const third = pick([first, second]);

  const ceiling = level.ceilingHeight || 2700;
  const lowEye = Math.min(EYE_MM, ceiling - 300);
  const mk = (c: Candidate, id: Still['id'], label: string, raised = false): Still => {
    const eyeY = raised ? Math.max(lowEye, Math.min(MAGAZINE_EYE_MM, ceiling - 250)) : lowEye;
    // Look at about a metre up, a few metres ahead; never into the wall in front.
    const ahead = rayDistance(c.eye, c.dir, poly);
    return { id, label, eye: c.eye, dir: c.dir, eyeY, lookY: raised ? 750 : LOOK_AT_MM, lookDist: Math.min(Math.max(ahead * 0.85, 1500), 6000), fovH: STILL_FOV_H };
  };
  const out = [mk(first, first.door ? 'doorway' : 'corner', first.door ? 'From the doorway' : 'Corner view')];
  out.push(mk(second, 'corner-2', first.door ? 'Corner view' : 'Opposite corner'));
  out.push(mk(third, 'magazine', 'Magazine view', true));
  return out;
}

/** The camera for a still, in world metres, for a picture of the given aspect ratio (width / height). */
export function stillCamera(s: Still, floorMm: number, aspect: number): { position: [number, number, number]; target: [number, number, number]; fovV: number } {
  const fovV = (2 * Math.atan(Math.tan((s.fovH * Math.PI) / 360) / Math.max(0.3, aspect)) * 180) / Math.PI;
  return {
    position: [s.eye.x * MM, (floorMm + s.eyeY) * MM, s.eye.y * MM],
    target: [(s.eye.x + s.dir.x * s.lookDist) * MM, (floorMm + s.lookY) * MM, (s.eye.y + s.dir.y * s.lookDist) * MM],
    fovV: Math.min(85, Math.max(30, fovV)),
  };
}

/** The detected room that a stored room (the selection) stands for, or the biggest one. */
export function pickRoom(rooms: DetectedRoom[], stored: { boundary: string[] } | undefined): DetectedRoom | undefined {
  const open = rooms.filter((r) => !r.solid);
  const key = stored?.boundary.join('|');
  return (key ? open.find((r) => r.nodeIds.join('|') === key) : undefined) ?? [...open].sort((p, q) => q.area - p.area)[0];
}
