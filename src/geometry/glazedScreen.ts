// The grid of a slim steel-framed glass partition (Crittall style), in the wall frame: u along the
// wall, v up, millimetres. Pure geometry, so it is easy to test; the 3D scene draws one glass pane
// and a frame round each cell, the 2D plan draws mullion ticks at the column edges.

export const SCREEN_BAY = 600;
export const SCREEN_BAR = 40;
/** Height of the transom: panes below it are about 700 mm, above it a fanlight. */
export const SCREEN_TRANSOM = 2100;

export interface Hole {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

export interface ScreenCell extends Hole {
  /** Which edges are a full-width frame bar (the others are shared half-and-half with a neighbour). */
  full: { l: boolean; r: boolean; b: boolean; t: boolean };
}

/** Even split of [a, b] into bays of about `bay`. */
function split(a: number, b: number, bay: number): number[] {
  const n = Math.max(1, Math.round((b - a) / bay));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/** Column edges along the wall: bays of about 600 mm, with a frame line at every opening's edges. */
export function screenColumns(u0: number, u1: number, holes: Hole[], bay = SCREEN_BAY): number[] {
  const marks = [u0, u1, ...holes.flatMap((h) => [h.u0, h.u1])].filter((u) => u >= u0 && u <= u1).sort((p, q) => p - q);
  const uniq = marks.filter((u, i) => i === 0 || u - marks[i - 1] > 1);
  const out: number[] = [];
  for (let i = 0; i + 1 < uniq.length; i++) out.push(...split(uniq[i], uniq[i + 1], bay).slice(i === 0 ? 0 : 1));
  return out;
}

/** Row edges up the wall: panes of about 700 mm to the transom, then a fanlight to the top. */
export function screenRows(height: number, holes: Hole[]): number[] {
  const T = Math.min(SCREEN_TRANSOM, height);
  const rows = split(0, T, 700);
  if (height - T > 150) rows.push(height);
  else rows[rows.length - 1] = height;
  const extra = holes.flatMap((h) => [h.v0, h.v1]).filter((v) => v > 80 && v < height - 80);
  return [...rows, ...extra].sort((p, q) => p - q).filter((v, i, a) => i === 0 || v - a[i - 1] > 80);
}

/** Every pane of the screen that is not inside an opening. */
export function screenCells(u0: number, u1: number, height: number, holes: Hole[]): ScreenCell[] {
  const cols = screenColumns(u0, u1, holes);
  const rows = screenRows(height, holes);
  const inHole = (u: number, v: number) => holes.some((h) => u > h.u0 + 1 && u < h.u1 - 1 && v > h.v0 + 1 && v < h.v1 - 1);
  const live = (i: number, j: number) =>
    i >= 0 && j >= 0 && i + 1 < cols.length && j + 1 < rows.length && !inHole((cols[i] + cols[i + 1]) / 2, (rows[j] + rows[j + 1]) / 2);
  const out: ScreenCell[] = [];
  for (let i = 0; i + 1 < cols.length; i++) {
    for (let j = 0; j + 1 < rows.length; j++) {
      if (!live(i, j)) continue;
      out.push({
        u0: cols[i],
        u1: cols[i + 1],
        v0: rows[j],
        v1: rows[j + 1],
        full: { l: !live(i - 1, j), r: !live(i + 1, j), b: !live(i, j - 1), t: !live(i, j + 1) },
      });
    }
  }
  return out;
}

/** Positions along the wall (u) of the mullions, for the plan's ticks. */
export function mullionPositions(u0: number, u1: number, holes: Hole[]): number[] {
  const cols = screenColumns(u0, u1, holes);
  return cols.slice(1, -1);
}
