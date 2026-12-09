// Pixels for the non-wood floor finishes: painted concrete, carpet, tile, cork, sisal and rubber.
// Each finish is a seamless square of colour plus a matching height map (used as the bump map),
// made from seeded noise, so it looks the same every time and needs no image files. The maths
// is on plain arrays (no canvas), so it is easy to test; `paintFloorFinish` and `paintFloorBump`
// put the pixels on a canvas. The 3D floor and the swatch thumbnails both call them.
// Real-world scale: one square covers `Finish.tileM` metres, and the sizes below are chosen so
// that grout, weave and studs come out at their real size on that square.

import type { Finish } from './finishes';
import { rng } from './drawUtil';

export interface FloorPixels {
  /** RGBA of the colour map. */
  color: Uint8ClampedArray;
  /** RGBA greyscale height (white is high) for the bump map. */
  height: Uint8ClampedArray;
}

/** Floor kinds whose pixels are made here (encaustic is drawn in finishes.ts but also has a bump map). */
const MADE = new Set(['concrete', 'carpet', 'tile', 'cork', 'sisal', 'rubber']);
export const hasFloorPixels = (f: Finish): boolean => f.id.startsWith('floor-') && MADE.has(f.kind);
/** Does this finish have a bump map? Every floor except timber. */
export const hasFloorBump = (f: Finish): boolean => hasFloorPixels(f) || f.kind === 'encaustic';

/** Floor tiles per side of one picture: grey is 600 x 600, white 300 x 300 (one picture is 1.2 m). */
export function tileGrid(f: Finish): number {
  return Math.round(f.tileM / (f.id === 'floor-tile-grey' ? 0.6 : 0.3));
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Seamless value noise in 0..1 with `cx` by `cy` cells across the square. */
function noise(n: number, cx: number, cy: number, r: () => number): Float32Array {
  const g = new Float32Array(cx * cy);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const fy = (y / n) * cy;
    const y0 = Math.floor(fy);
    const ty = smooth(fy - y0);
    for (let x = 0; x < n; x++) {
      const fx = (x / n) * cx;
      const x0 = Math.floor(fx);
      const tx = smooth(fx - x0);
      const a = g[(y0 % cy) * cx + (x0 % cx)];
      const b = g[(y0 % cy) * cx + ((x0 + 1) % cx)];
      const c = g[((y0 + 1) % cy) * cx + (x0 % cx)];
      const d = g[((y0 + 1) % cy) * cx + ((x0 + 1) % cx)];
      out[y * n + x] = a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
    }
  }
  return out;
}

function rgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Colour = base * shadeAt(pixel) and height = heightAt(pixel) for every pixel. */
function fill(f: Finish, n: number, shadeAt: (i: number, x: number, y: number) => number, heightAt: (i: number, x: number, y: number) => number): FloorPixels {
  const [br, bg, bb] = rgb(f.color);
  const color = new Uint8ClampedArray(n * n * 4);
  const height = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const k = shadeAt(i, x, y);
      const h = Math.round(clamp01(heightAt(i, x, y)) * 255);
      color[i * 4] = br * k;
      color[i * 4 + 1] = bg * k;
      color[i * 4 + 2] = bb * k;
      color[i * 4 + 3] = 255;
      height[i * 4] = height[i * 4 + 1] = height[i * 4 + 2] = h;
      height[i * 4 + 3] = 255;
    }
  return { color, height };
}

function concrete(f: Finish, n: number, r: () => number): FloorPixels {
  // One picture is 2 m: soft clouds, faint trowel sweeps (long in one direction), small
  // patches a hand wide and a fine grain.
  const cloud = noise(n, 3, 3, r);
  const cloud2 = noise(n, 8, 8, r);
  const patch = noise(n, 28, 28, r);
  const sweep = noise(n, 5, 30, r);
  const sweep2 = noise(n, 26, 6, r);
  const grain = noise(n, n / 2, n / 2, r);
  return fill(
    f,
    n,
    (i) => 0.78 + 0.3 * (0.55 * cloud[i] + 0.45 * cloud2[i]) + 0.1 * (patch[i] - 0.5) + 0.05 * (sweep[i] - 0.5) + 0.04 * (sweep2[i] - 0.5) + 0.07 * (grain[i] - 0.5),
    (i) => 0.5 + 0.25 * (sweep[i] - 0.5) + 0.2 * (sweep2[i] - 0.5) + 0.3 * (patch[i] - 0.5) + 0.5 * (grain[i] - 0.5),
  );
}

function carpet(f: Finish, n: number, r: () => number): FloorPixels {
  // One picture is 0.5 m, so a pixel is 1 mm: tufts a few pixels wide, in clumps.
  const tuft = noise(n, n / 2, n / 2, r);
  const clump = noise(n, 40, 40, r);
  const tone = noise(n, 3, 3, r);
  const pile = new Float32Array(n * n);
  for (let i = 0; i < pile.length; i++) pile[i] = 0.45 * tuft[i] + 0.3 * clump[i] + 0.25 * r();
  return fill(f, n, (i) => 0.74 + 0.5 * pile[i] + 0.1 * (tone[i] - 0.5), (i) => pile[i]);
}

function tile(f: Finish, n: number, r: () => number): FloorPixels {
  const grid = tileGrid(f);
  const t = n / grid;
  const grout = 3; // pixels: about 7 mm on the 1.2 m picture
  const tones = Array.from({ length: grid * grid }, () => (r() - 0.5) * (f.id === 'floor-tile-grey' ? 0.09 : 0.06));
  const speck = noise(n, n / 2, n / 2, r);
  const cloud = noise(n, 5, 5, r);
  // Distance in pixels to the nearest grout centre line, wrapping at the picture edge.
  const edge = (x: number, y: number) => Math.min(Math.min(x % t, t - (x % t)), Math.min(y % t, t - (y % t)));
  return fill(
    f,
    n,
    (i, x, y) => {
      const d = edge(x, y);
      if (d < grout / 2) return 0.64;
      const tone = tones[Math.floor(y / t) * grid + Math.floor(x / t)];
      const bevel = d < grout / 2 + 2 ? -0.05 : 0;
      return 1 + tone + bevel + 0.05 * (cloud[i] - 0.5) + 0.04 * (speck[i] - 0.5);
    },
    (i, x, y) => {
      const d = edge(x, y);
      return d < grout / 2 ? 0 : d < grout / 2 + 1.5 ? 0.6 : 0.9 + 0.1 * speck[i];
    },
  );
}

function cork(f: Finish, n: number, r: () => number): FloorPixels {
  // One picture is 0.6 m: granules a few millimetres across, light and dark, with dark pits.
  const a = noise(n, n / 4, n / 4, r);
  const b = noise(n, n / 8, n / 8, r);
  const pit = noise(n, n / 3, n / 3, r);
  const grain = (i: number) => clamp01((0.55 * a[i] + 0.45 * b[i] - 0.5) * 2.4 + 0.5);
  return fill(f, n, (i) => 0.62 + 0.7 * grain(i) - (pit[i] > 0.86 ? 0.22 : 0), (i) => grain(i) - (pit[i] > 0.86 ? 0.4 : 0));
}

function sisal(f: Finish, n: number, r: () => number): FloorPixels {
  // One picture is 0.5 m: 16 woven squares of 31 mm, each of four strands that go over and under.
  const cells = 16;
  const c = n / cells;
  const strands = 4;
  const cellTone = Array.from({ length: cells * cells }, () => (r() - 0.5) * 0.18);
  const fibre = noise(n, n / 2, n / 2, r);
  const along = noise(n, n / 2, n / 16, r);
  const alongV = noise(n, n / 16, n / 2, r);
  const at = (x: number, y: number) => {
    const ci = Math.floor(x / c);
    const cj = Math.floor(y / c);
    const horizontal = (ci + cj) % 2 === 0;
    const across = ((horizontal ? y % c : x % c) / c) * strands;
    const round = Math.sin((across - Math.floor(across)) * Math.PI); // strand cross-section
    return { round, horizontal, tone: cellTone[cj * cells + ci] };
  };
  return fill(
    f,
    n,
    (i, x, y) => {
      const s = at(x, y);
      return 0.5 + 0.55 * s.round + s.tone + 0.22 * ((s.horizontal ? along[i] : alongV[i]) - 0.5) + 0.06 * (fibre[i] - 0.5);
    },
    (i, x, y) => 0.15 + 0.7 * at(x, y).round + 0.15 * fibre[i],
  );
}

function rubber(f: Finish, n: number, r: () => number): FloorPixels {
  // One picture is 0.6 m: round studs 25 mm apart on a dark sheet.
  const studs = 24;
  const c = n / studs;
  const grain = noise(n, n / 2, n / 2, r);
  const dome = (x: number, y: number) => {
    const d = Math.hypot((x % c) - c / 2, (y % c) - c / 2) / (c * 0.4);
    return d >= 1 ? 0 : Math.sqrt(1 - d * d);
  };
  return fill(
    f,
    n,
    (i, x, y) => {
      const h = dome(x, y);
      // Light from the top left: the side of a stud facing it catches the light.
      const lit = h > 0 ? 1.0 * (dome(x + 1.5, y + 1.5) - h) * -1 : 0;
      return 0.6 + 0.5 * h + lit + 0.06 * (grain[i] - 0.5);
    },
    (_i, x, y) => 0.1 + 0.9 * dome(x, y),
  );
}

const MAKERS: Record<string, (f: Finish, n: number, r: () => number) => FloorPixels> = { concrete, carpet, tile, cork, sisal, rubber };

let last: { key: string; px: FloorPixels } | null = null;

/** Colour and height pixels for a floor finish, or null if this finish is not made here. */
export function floorFinishPixels(f: Finish, n: number): FloorPixels | null {
  if (!hasFloorPixels(f)) return null;
  const key = `${f.id}|${n}`;
  if (last?.key === key) return last.px;
  const px = MAKERS[f.kind](f, n, rng(f.id));
  last = { key, px };
  return px;
}

function put(ctx: CanvasRenderingContext2D, data: Uint8ClampedArray, n: number): void {
  ctx.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, n, n), 0, 0);
}

/** Paint the colour of a floor finish; returns false if it is drawn elsewhere (timber, encaustic). */
export function paintFloorFinish(ctx: CanvasRenderingContext2D, f: Finish, n: number): boolean {
  const px = floorFinishPixels(f, n);
  if (px) put(ctx, px.color, n);
  return !!px;
}

/** Paint the height (bump) map of a floor finish; returns false when it has none. */
export function paintFloorBump(ctx: CanvasRenderingContext2D, f: Finish, n: number): boolean {
  const px = floorFinishPixels(f, n);
  if (px) {
    put(ctx, px.height, n);
    return true;
  }
  if (f.kind === 'encaustic') {
    // Cement tiles are flat; only the grout lines between the 4 x 4 tiles sit lower.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#000';
    const t = n / 4;
    for (let i = 0; i <= 4; i++) {
      ctx.fillRect(i * t - 1.5, 0, 3, n);
      ctx.fillRect(0, i * t - 1.5, n, 3);
    }
    return true;
  }
  return false;
}

/** Bump strength for a finish's height map, by finish kind. */
export const FLOOR_BUMP: Record<string, number> = { concrete: 0.5, carpet: 1.6, tile: 0.8, cork: 1, sisal: 1.8, rubber: 1.8, encaustic: 0.8 };
