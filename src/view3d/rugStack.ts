// Rugs laid over rugs. Two rugs are both 10 mm thick, so a small one on a big one would have its
// top in the same plane as the big one's and the two would flicker. Each rug is lifted by 10 mm
// for every bigger rug it overlaps, as if it were really laid on top.

import type { Level, Project } from '../model/types';
import { effectiveDims, findCatalogueItem } from '../catalogue/catalogue';

export const RUG_THICKNESS = 10;

/** Extra height in millimetres for each rug that lies on another (by item id). Rugs on the bare floor are not listed. */
export function rugLifts(level: Pick<Level, 'items'>, project: Pick<Project, 'catalogueOverrides'>): Map<string, number> {
  const rugs = level.items
    .filter((it) => it.catalogueId.startsWith('rug'))
    .map((it) => {
      const cat = findCatalogueItem(project, it.catalogueId);
      const d = cat ? effectiveDims(it, cat) : it.dims;
      return { id: it.id, x: it.pos.x, y: it.pos.y, area: d.w * d.d, r: Math.max(d.w, d.d) / 2 };
    })
    .sort((a, b) => b.area - a.area);
  const out = new Map<string, number>();
  rugs.forEach((rug, i) => {
    let under = 0;
    for (const big of rugs.slice(0, i)) if (Math.hypot(big.x - rug.x, big.y - rug.y) < big.r + rug.r * 0.5) under++;
    if (under > 0) out.set(rug.id, under * RUG_THICKNESS);
  });
  return out;
}
