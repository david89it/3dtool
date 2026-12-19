// Generated pictures for glass: the grid of a glass-brick wall. Drawn on a canvas like the floor
// finishes (no downloads). One tile is one block, 190 mm square, with its mortar joint round the edge.

/** Block size in mm: a standard 190 mm glass brick. */
export const GLASS_BLOCK_MM = 190;

/** Share of a tile taken by the mortar joint on each side. */
export const MORTAR = 0.05;

/** Paint one block: pale aqua glass with a bevelled rim, a bright corner and a softly swirled middle. */
export function paintGlassBlock(ctx: CanvasRenderingContext2D, n: number): void {
  const m = Math.round(n * MORTAR);
  ctx.fillStyle = '#e4eaed';
  ctx.fillRect(0, 0, n, n);
  const g = ctx.createLinearGradient(0, 0, n, n);
  g.addColorStop(0, '#f1fbfb');
  g.addColorStop(0.5, '#cfe7e8');
  g.addColorStop(1, '#a9cbd0');
  ctx.fillStyle = g;
  ctx.fillRect(m, m, n - 2 * m, n - 2 * m);
  // The rim: a darker bevel just inside the joint, then a pressed inner square.
  ctx.strokeStyle = 'rgba(70,110,120,0.55)';
  ctx.lineWidth = Math.max(1, n * 0.025);
  ctx.strokeRect(m + n * 0.02, m + n * 0.02, n - 2 * m - n * 0.04, n - 2 * m - n * 0.04);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = Math.max(1, n * 0.02);
  const i = n * 0.2;
  ctx.strokeRect(i, i, n - 2 * i, n - 2 * i);
  // Swirl lines, as in cast glass.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(1, n * 0.012);
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.arc(n * (0.4 + 0.07 * k), n * (0.55 - 0.05 * k), n * (0.1 + 0.05 * k), 0.4 * k, 0.4 * k + 2.4);
    ctx.stroke();
  }
  // A bright highlight in the top-left corner.
  const h = ctx.createRadialGradient(n * 0.28, n * 0.26, 0, n * 0.28, n * 0.26, n * 0.3);
  h.addColorStop(0, 'rgba(255,255,255,0.7)');
  h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h;
  ctx.fillRect(m, m, n - 2 * m, n - 2 * m);
}

/** How see-through each pixel is: the joint is nearly solid, the glass about half clear. */
export function paintGlassBlockAlpha(ctx: CanvasRenderingContext2D, n: number): void {
  const m = Math.round(n * MORTAR);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = '#8c8c8c';
  ctx.fillRect(m, m, n - 2 * m, n - 2 * m);
  // The pressed rim is a little less clear.
  ctx.strokeStyle = '#a4a4a4';
  ctx.lineWidth = Math.max(1, n * 0.05);
  ctx.strokeRect(m + n * 0.03, m + n * 0.03, n - 2 * m - n * 0.06, n - 2 * m - n * 0.06);
}
