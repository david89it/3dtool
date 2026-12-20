// What furniture is made of in 3D when nobody has chosen. Catalogue parts name
// a generic material ("wood", "fabric", "metal"); here each piece gets a sensible
// real one: a sofa in oatmeal or warm grey upholstery, oak tables, linen bedding,
// glazed ceramic sinks, brushed or brass metal. A colour she has set on a piece
// (its finish) or an item described to Claude (its tint) always wins: see
// `partMaterialKey`. The plan view keeps its own flat colours.

import type { CatalogueItem } from '../model/types';
import { overrideColor } from '../catalogue/colors';

type Swap = Record<string, string>;

/** Material swaps for a whole kind of furniture. */
export const CATEGORY_LOOK: Partial<Record<CatalogueItem['category'], Swap>> = {
  sleep: { wood: 'oak' },
  sit: { wood: 'oak', fabric: 'oatmeal', metal: 'brushed' },
  table: { wood: 'oak', metal: 'brushed' },
  storage: { wood: 'oak', white: 'joinery', metal: 'blackmetal' },
  kitchen: { metal: 'brushed' },
  bath: { metal: 'brushed', white: 'joinery' },
  lighting: { metal: 'brass', dark: 'blackmetal' },
  utility: { metal: 'brushed' },
  av: { metal: 'brushed', wood: 'walnut' },
};

/** Swaps for single pieces, on top of their kind's. */
export const ITEM_LOOK: Record<string, Swap> = {
  'sofa-2': { fabric: 'oatmeal' },
  'sofa-3': { fabric: 'oatmeal' },
  'sofa-corner': { fabric: 'stonegrey' },
  'sofa-bed': { fabric: 'stonegrey' },
  'sofa-bed-warren': { fabric: 'oatmeal' },
  armchair: { fabric: 'clay' },
  'chair-desk': { fabric: 'charcoal', dark: 'blackmetal' },
  'bench-seat': { wood: 'walnut' },
  footstool: { fabric: 'sage' },
  'bar-stool': { metal: 'brass' },
  'bed-single': { white: 'linen' },
  'bed-double': { white: 'linen' },
  'bed-king': { white: 'linen' },
  'bed-superking': { white: 'linen' },
  'table-coffee': { wood: 'walnut' },
  'table-console': { wood: 'walnut' },
  'table-side': { metal: 'brass' },
  sideboard: { wood: 'walnut' },
  'tv-unit': { wood: 'walnut', dark: 'blackmetal' },
  'drawers-chest': { wood: 'walnut' },
  'shelving-alcove': { wood: 'joinery' },
  'cupboard-alcove': { wood: 'joinery' },
  'bed-murphy': { white: 'joinery' },
  'lamp-arc': { metal: 'brushed' },
  'towel-rail': { metal: 'brass' },
  'shower-walkin': { metal: 'brass' },
  vanity: { metal: 'brass' },
};

/** The material token to draw a part in when no colour has been chosen. */
export function lookToken(catalogueId: string, category: CatalogueItem['category'], token: string): string {
  return ITEM_LOOK[catalogueId]?.[token] ?? CATEGORY_LOOK[category]?.[token] ?? token;
}

/**
 * The merge key for one part: `tint:token|hex` when she (or a described item) chose a colour,
 * otherwise `token:name` with the furniture's default material. Her colour never loses.
 */
export function partMaterialKey(cat: Pick<CatalogueItem, 'id' | 'category' | 'tint'>, finish: string | undefined, token: string): string {
  const tinted = overrideColor(token, finish, cat.tint);
  return tinted ? `tint:${token}|${tinted}` : `token:${lookToken(cat.id, cat.category, token)}`;
}
