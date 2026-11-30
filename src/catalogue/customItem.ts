// Building a catalogue item from plain sizes: the one place that knows how a
// hand-made piece is shaped (box, round table, drum, wall-hung), how far it
// may be resized and what room it needs. Used by "Add your own piece" when she
// types the sizes herself.

import type { CatalogueItem, Clearance } from '../model/types';
import { uid } from '../model/ids';
import { customGeometry } from './items';
import { cyl, roundTable } from './parts';

export interface CustomSpec {
  name: string;
  category: CatalogueItem['category'];
  mount: CatalogueItem['mount'];
  round: boolean;
  /** Millimetres. A round piece uses `w` as its diameter. */
  w: number;
  d: number;
  h: number;
  /** Space around it, mm. */
  frontMin: number;
  frontIdeal: number;
  sideMin: number;
  sideIdeal: number;
  reason?: string;
  price?: number;
}

export function buildCustomItem(spec: CustomSpec, id: string = `custom-${uid('c')}`): CatalogueItem {
  const name = spec.name.trim();
  const round = spec.round && spec.mount !== 'wall';
  const { w, h } = spec;
  const d = spec.round ? w : spec.d; // one diameter
  const why = spec.reason?.trim() || 'Room to use it';
  const clearance: Clearance[] = [];
  if (spec.frontMin > 0 || spec.frontIdeal > 0) clearance.push({ side: 'front', min: spec.frontMin, ideal: Math.max(spec.frontIdeal, spec.frontMin), reason: why });
  if (spec.sideMin > 0 || spec.sideIdeal > 0) {
    for (const side of ['left', 'right'] as const) clearance.push({ side, min: spec.sideMin, ideal: Math.max(spec.sideIdeal, spec.sideMin), reason: why });
  }
  return {
    id,
    name,
    aliases: [name.toLowerCase(), 'custom', 'my item'],
    category: spec.category,
    defaultDims: { w, d, h },
    resizable: { w: [Math.max(50, Math.round(w / 2)), w * 2], d: [Math.max(20, Math.round(d / 2)), d * 2], h: [Math.max(5, Math.round(h / 2)), h * 2] },
    mount: spec.mount,
    geometry: round ? (spec.category === 'table' ? roundTable(w, h) : [cyl(0, h / 2, 0, w, h, 'custom')]) : customGeometry(w, d, h, spec.mount),
    ...(round ? { round: true } : {}),
    clearance,
    rules: ['door-swing', 'loft-headroom'],
    ...(spec.price !== undefined ? { price: spec.price } : {}),
  };
}
