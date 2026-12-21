// Drawing comments (Level.markup): pure helpers that change a level. The store does the undo;
// each call here is one undo step when run through `editLevel`.

import type { Id, Level, Markup, MarkupNote, Stroke, Vec2 } from './types';
import { uid } from './ids';
import { projectOnSegment } from '../geometry/vec';

/** The pen colours she can pick, with plain names. Red is the default. */
export const MARKUP_COLORS: { value: string; label: string }[] = [
  { value: '#d92d20', label: 'Red' },
  { value: '#2563eb', label: 'Blue' },
  { value: '#1f2328', label: 'Black' },
  { value: '#047857', label: 'Green' },
];
export const DEFAULT_MARKUP_COLOR = MARKUP_COLORS[0].value;

/** Pen widths in screen pixels; a stroke stores them as plan mm at the zoom she drew at. */
export const PEN_WIDTHS_PX = { thin: 3, thick: 7 } as const;

/** Notes closer than this to a piece of furniture or a door are described as "near" it. */
export const NEAR_MM = 600;

export function markupOf(level: Pick<Level, 'markup'> | undefined): Markup {
  return level?.markup ?? { strokes: [], notes: [] };
}

export function hasMarkup(level: Pick<Level, 'markup'> | undefined): boolean {
  const m = level?.markup;
  return !!m && (m.strokes.length > 0 || m.notes.length > 0);
}

function ensure(level: Level): Markup {
  return (level.markup ??= { strokes: [], notes: [] });
}

/** Thin out a dragged line and round its corners once, so a shaky hand reads as a smooth stroke. Plan mm in, plan mm out. */
export function smoothPoints(pts: Vec2[], minGapMm: number): number[] {
  const kept: Vec2[] = [];
  for (const p of pts) {
    const last = kept[kept.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= minGapMm) kept.push(p);
  }
  const end = pts[pts.length - 1];
  if (end && kept.length > 1 && kept[kept.length - 1] !== end) kept.push(end);
  if (kept.length < 3) return kept.flatMap((p) => [p.x, p.y]);
  // One pass of corner cutting, keeping both ends where she put them.
  const out: Vec2[] = [kept[0]];
  for (let i = 0; i < kept.length - 1; i++) {
    const a = kept[i];
    const b = kept[i + 1];
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
  }
  out.push(kept[kept.length - 1]);
  return out.flatMap((p) => [p.x, p.y]);
}

export function addStroke(level: Level, points: number[], color: string, width: number): Stroke | null {
  if (points.length < 4) return null;
  const s: Stroke = { id: uid('mk'), points, color, width };
  ensure(level).strokes.push(s);
  return s;
}

export function deleteStroke(level: Level, id: Id): void {
  const m = level.markup;
  if (m) m.strokes = m.strokes.filter((s) => s.id !== id);
}

/** The next comment number on this layout: 1, 2, 3... A deleted number is not reused while a higher one exists. */
export function nextNoteNumber(level: Pick<Level, 'markup'>): number {
  return (level.markup?.notes ?? []).reduce((m, n) => Math.max(m, n.n), 0) + 1;
}

export function addMarkupNote(level: Level, at: Vec2, text: string, color: string, now = Date.now()): MarkupNote | null {
  const t = text.trim();
  if (!t) return null;
  const n: MarkupNote = { id: uid('mn'), n: nextNoteNumber(level), at: { x: at.x, y: at.y }, text: t, color, createdAt: now };
  ensure(level).notes.push(n);
  return n;
}

export function setMarkupNoteText(level: Level, id: Id, text: string): void {
  const n = level.markup?.notes.find((x) => x.id === id);
  const t = text.trim();
  if (n && t) n.text = t;
}

export function setMarkupNoteDone(level: Level, id: Id, done: boolean): void {
  const n = level.markup?.notes.find((x) => x.id === id);
  if (!n) return;
  if (done) n.done = true;
  else delete n.done;
}

export function deleteMarkupNote(level: Level, id: Id): void {
  const m = level.markup;
  if (m) m.notes = m.notes.filter((n) => n.id !== id);
}

/** Remove every mark and comment on this layout. */
export function clearMarkup(level: Level): void {
  delete level.markup;
}

/** Distance (mm) from a point to the nearest part of a stroke. */
export function distanceToStroke(s: Stroke, p: Vec2): number {
  const q = s.points;
  if (q.length < 4) return Infinity;
  let best = Infinity;
  for (let i = 0; i + 3 < q.length; i += 2) {
    best = Math.min(best, projectOnSegment(p, { x: q[i], y: q[i + 1] }, { x: q[i + 2], y: q[i + 3] }).dist);
  }
  return best;
}

/** The stroke under a tap (within `tolMm` of its edge), the top-most one first. */
export function strokeAt(level: Pick<Level, 'markup'>, p: Vec2, tolMm: number): Stroke | undefined {
  const list = level.markup?.strokes ?? [];
  for (let i = list.length - 1; i >= 0; i--) {
    if (distanceToStroke(list[i], p) <= tolMm + list[i].width / 2) return list[i];
  }
  return undefined;
}

/** Every plan point the markup touches (used to fit the picture). */
export function markupPoints(level: Pick<Level, 'markup'>): Vec2[] {
  const out: Vec2[] = [];
  for (const s of level.markup?.strokes ?? []) for (let i = 0; i + 1 < s.points.length; i += 2) out.push({ x: s.points[i], y: s.points[i + 1] });
  for (const n of level.markup?.notes ?? []) out.push(n.at);
  return out;
}
