// The words that go with a marked-up plan when she sends it to Claude: where it is from, then each
// open comment with the room it is in and what is close by, then how many freehand marks there are.
// Pure: nothing is sent anywhere from here.

import type { Level, MarkupNote, Project, Vec2 } from '../model/types';
import { computeJoints } from '../geometry/joints';
import { detectRooms, matchDetected } from '../geometry/rooms';
import { distanceToPolygonEdges, pointInPolygon, projectOnSegment } from '../geometry/vec';
import { findCatalogueItem, footprint } from '../catalogue/catalogue';
import { OPENING_LABEL } from '../geometry/openings';
import { layoutName } from '../model/layouts';
import { NEAR_MM } from '../model/markup';

/** The room a point of the plan is in, by name, or undefined when it is outside every room. */
export function roomAt(level: Level, p: Vec2): string | undefined {
  const detected = detectRooms(level, computeJoints(level));
  for (const room of level.rooms) {
    const d = matchDetected(room, detected);
    if (d && pointInPolygon(p, d.inner)) return room.name;
  }
  return undefined;
}

/** "Corner sofa", "the door"... the nearest piece or wall feature within `maxMm`, or undefined. */
export function nearestThing(level: Level, project: Project, p: Vec2, maxMm = NEAR_MM): string | undefined {
  let best: { d: number; name: string } | undefined;
  const consider = (d: number, name: string) => {
    if (d <= maxMm && (!best || d < best.d)) best = { d, name };
  };
  for (const item of level.items) {
    const cat = findCatalogueItem(project, item.catalogueId);
    if (!cat) continue;
    const fp = footprint(item, cat);
    const d = fp.length >= 3 ? (pointInPolygon(p, fp) ? 0 : distanceToPolygonEdges(p, fp)) : Math.hypot(p.x - item.pos.x, p.y - item.pos.y);
    consider(d, cat.name);
  }
  const nodes = new Map(level.nodes.map((n) => [n.id, n.pos]));
  for (const w of level.walls) {
    const a = nodes.get(w.a);
    const b = nodes.get(w.b);
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1) continue;
    for (const o of w.openings) {
      const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
      const from = { x: a.x + u.x * o.offset, y: a.y + u.y * o.offset };
      const to = { x: a.x + u.x * (o.offset + o.width), y: a.y + u.y * (o.offset + o.width) };
      consider(projectOnSegment(p, from, to).dist, `the ${OPENING_LABEL[o.type].toLowerCase()}`);
    }
  }
  return (best as { name: string } | undefined)?.name;
}

/** One line for a comment: "1. Move this? (Kitchen, near the door)". */
export function describeNote(level: Level, project: Project, n: MarkupNote): string {
  const where: string[] = [];
  const room = roomAt(level, n.at);
  where.push(room ?? 'outside the rooms');
  const near = nearestThing(level, project, n.at);
  if (near) where.push(`near ${near}`);
  return `${n.n}. ${n.text} (${where.join(', ')})`;
}

export function buildMarkupText(project: Project, level: Level): string {
  const m = level.markup;
  const open = (m?.notes ?? []).filter((n) => !n.done).sort((a, b) => a.n - b.n);
  const marks = m?.strokes.length ?? 0;
  const lines = [`Project: ${project.name}`, `Floor: ${level.name}`, `Layout: ${layoutName(level)}`, ''];
  if (open.length > 0) {
    lines.push('My numbered comments on the plan (the numbers match the pins in the picture):');
    for (const n of open) lines.push(describeNote(level, project, n));
  } else {
    lines.push('No numbered comments.');
  }
  lines.push('');
  lines.push(marks === 0 ? 'No freehand marks.' : `There ${marks === 1 ? 'is 1 freehand mark' : `are ${marks} freehand marks`} drawn on the plan (see the picture).`);
  return lines.join('\n');
}
