// Door leaves in 3D. Each leaf is built in its own frame (x along its width from 0, y up, z across
// its thickness, centred) and then moved into place by the caller. Solid leaves are one slab; glazed
// ones are a black steel frame, a pane of glass and slim glazing bars.

import * as THREE from 'three';

const MM = 0.001;

export interface LeafParts {
  /** Frame bars and glazing bars (steel). */
  frame: THREE.BufferGeometry[];
  /** Clear glass. */
  glass: THREE.BufferGeometry[];
  /** A solid slab (not glazed). */
  slab: THREE.BufferGeometry[];
}

function lbox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry((x1 - x0) * MM, (y1 - y0) * MM, (z1 - z0) * MM);
  g.translate(((x0 + x1) / 2) * MM, ((y0 + y1) / 2) * MM, ((z0 + z1) / 2) * MM);
  return g;
}

/** How many glazing columns and rows a leaf of this size gets. */
export function glazingGrid(len: number, height: number): { cols: number; rows: number } {
  return { cols: Math.max(1, Math.round(len / 460)), rows: Math.max(2, Math.min(5, Math.round(height / 520))) };
}

/** One leaf, `len` wide and `h` high, `t` thick. */
export function leafParts(len: number, h: number, t: number, glazed: boolean): LeafParts {
  if (!glazed) return { frame: [], glass: [], slab: [lbox(0, len, 0, h, -t / 2, t / 2)] };
  const stile = len > 1000 ? 48 : 38;
  const top = 40;
  const bottom = 70;
  const frame = [
    lbox(0, stile, 0, h, -t / 2, t / 2),
    lbox(len - stile, len, 0, h, -t / 2, t / 2),
    lbox(stile, len - stile, h - top, h, -t / 2, t / 2),
    lbox(stile, len - stile, 0, bottom, -t / 2, t / 2),
  ];
  const glass = [lbox(stile - 4, len - stile + 4, bottom - 4, h - top + 4, -4, 4)];
  const { cols, rows } = glazingGrid(len - 2 * stile, h - top - bottom);
  const bar = 18;
  const bt = t * 0.7;
  const iw = len - 2 * stile;
  const ih = h - top - bottom;
  for (let i = 1; i < cols; i++) {
    const x = stile + (iw * i) / cols;
    frame.push(lbox(x - bar / 2, x + bar / 2, bottom, h - top, -bt / 2, bt / 2));
  }
  for (let j = 1; j < rows; j++) {
    const y = bottom + (ih * j) / rows;
    frame.push(lbox(stile, len - stile, y - bar / 2, y + bar / 2, -bt / 2, bt / 2));
  }
  return { frame, glass, slab: [] };
}
