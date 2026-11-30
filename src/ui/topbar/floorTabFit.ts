/**
 * How many floor tabs show before the rest go into "More floors". `widths` are each tab's width
 * (gap included), `avail` the room the row has, `moreWidth` the room the "More floors" button needs.
 * Everything shows when it all fits; otherwise at least one tab shows.
 */
export function visibleTabCount(widths: number[], avail: number, moreWidth: number): number {
  if (widths.length === 0) return 0;
  if (avail <= 0) return widths.length; // not laid out yet (hidden or measuring): show everything
  const total = widths.reduce((a, b) => a + b, 0);
  if (total <= avail) return widths.length;
  let used = moreWidth;
  let n = 0;
  for (const w of widths) {
    if (used + w > avail) break;
    used += w;
    n++;
  }
  return Math.max(1, n);
}
