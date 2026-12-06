// Loose wall ends that almost close a room. A room needs a closed loop of walls; when the last
// corner is a few centimetres short, the room gets no floor in 3D and nothing on the plan says why.
//
// To avoid crying wolf on walls that are open on purpose (a peninsula, a half-height wall, a stair
// void, a doorway-wide gap), an end is only reported when ALL of these hold:
//  - it is a free end (only one wall reaches that corner) of a wall that is full height and at
//    least 30 cm long;
//  - another wall or corner of the SAME connected set of walls is within 25 cm of the wall faces
//    (a real doorway gap is wider than that);
//  - joining the two would make a loop that encloses at least 1 m² (so a nib is not a room), in
//    a place that has no floor yet (a spur in a room that is already closed changes nothing).

import type { Id, Level, Vec2 } from '../model/types';
import { dist, labelPoint, pointInPolygon, projectOnSegment, signedArea } from './vec';
import { detectRooms } from './rooms';

/** Largest gap between wall faces (mm) that still counts as "meant to meet". */
export const OPEN_END_GAP = 250;
/** The loop that would close must enclose at least this much (mm²). */
const MIN_LOOP_AREA = 1.0e6;
/** Walls shorter than this are ignored as stubs (mm). */
const MIN_WALL = 300;

export interface OpenEnd {
  nodeId: Id;
  wallId: Id;
  /** The loose corner (plan mm). */
  pos: Vec2;
  /** The nearest point on the walls it should meet. */
  target: Vec2;
  /** Distance between the two wall faces (mm). */
  gap: number;
}

/** What she reads about an unclosed loop. Same words on the plan and in the details panel. */
export const OPEN_END_NOTE = "These walls don't meet yet, so this room has no floor. Drag the loose end onto the corner.";

export function findOpenEnds(level: Level): OpenEnd[] {
  const pos = new Map(level.nodes.map((n) => [n.id, n.pos] as const));
  const walls = level.walls.filter((w) => w.a !== w.b && pos.has(w.a) && pos.has(w.b) && dist(pos.get(w.a)!, pos.get(w.b)!) >= 1);
  const deg = new Map<Id, number>();
  const adj = new Map<Id, Id[]>();
  for (const w of walls) {
    for (const [x, y] of [[w.a, w.b], [w.b, w.a]] as const) {
      deg.set(x, (deg.get(x) ?? 0) + 1);
      adj.set(x, [...(adj.get(x) ?? []), y]);
    }
  }
  const lowWall = (w: (typeof walls)[number]) => w.height !== undefined && w.height < level.ceilingHeight * 0.85;

  // Which nodes are connected by walls.
  const comp = new Map<Id, number>();
  let next = 0;
  for (const id of adj.keys()) {
    if (comp.has(id)) continue;
    const stack = [id];
    comp.set(id, next);
    while (stack.length) {
      for (const m of adj.get(stack.pop()!) ?? []) if (!comp.has(m)) (comp.set(m, next), stack.push(m));
    }
    next++;
  }

  const floors = detectRooms(level).filter((r) => !r.solid);
  const out: OpenEnd[] = [];
  for (const w of walls) {
    for (const nodeId of [w.a, w.b]) {
      if (deg.get(nodeId) !== 1) continue;
      const here = pos.get(nodeId)!;
      const other = pos.get(nodeId === w.a ? w.b : w.a)!;
      if (lowWall(w) || dist(here, other) < MIN_WALL) continue;
      let best: { gap: number; target: Vec2; via: Id } | undefined;
      for (const v of walls) {
        if (v.id === w.id || comp.get(v.a) !== comp.get(nodeId)) continue;
        if (lowWall(v)) continue;
        const pa = pos.get(v.a)!;
        const pb = pos.get(v.b)!;
        const hit = projectOnSegment(here, pa, pb);
        const gap = Math.max(0, hit.dist - w.thickness / 2 - v.thickness / 2);
        if (gap > OPEN_END_GAP) continue;
        // Join at the nearer corner of that wall (the corner the loop will run through).
        const via = dist(here, pa) <= dist(here, pb) ? v.a : v.b;
        if (!best || gap < best.gap) best = { gap, target: hit.point, via };
      }
      if (!best) continue;
      const loop = pathBetween(adj, nodeId, best.via);
      if (!loop) continue;
      const poly = loop.map((id) => pos.get(id)!);
      if (Math.abs(signedArea(poly)) < MIN_LOOP_AREA) continue;
      if (floors.some((r) => pointInPolygon(labelPoint(poly), r.inner))) continue;
      out.push({ nodeId, wallId: w.id, pos: here, target: best.target, gap: Math.round(best.gap) });
    }
  }
  return out;
}

/** Shortest chain of corners from one to the other along walls (breadth first). */
function pathBetween(adj: Map<Id, Id[]>, from: Id, to: Id): Id[] | undefined {
  if (from === to) return undefined;
  const prev = new Map<Id, Id>([[from, from]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur === to) break;
    for (const m of adj.get(cur) ?? []) if (!prev.has(m)) (prev.set(m, cur), queue.push(m));
  }
  if (!prev.has(to)) return undefined;
  const path: Id[] = [];
  for (let c = to; c !== from; c = prev.get(c)!) path.push(c);
  return [from, ...path.reverse()];
}
