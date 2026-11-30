import type { PlacedItem, Vec2 } from '../../model/types';
import type { DetectedRoom } from '../../geometry/rooms';
import { findCatalogueItem, footprint } from '../../catalogue/catalogue';
import { partColor } from '../../catalogue/colors';

const pts = (poly: Vec2[]) => poly.map((p) => `${p.x},${p.y}`).join(' ');

/** A small top-down picture of the room with the starter's pieces in it. */
export function StarterThumb({ room, items }: { room: DetectedRoom; items: PlacedItem[] }) {
  const xs = room.inner.map((p) => p.x);
  const ys = room.inner.map((p) => p.y);
  const pad = 120;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) - Math.min(...xs) + 2 * pad;
  const h = Math.max(...ys) - Math.min(...ys) + 2 * pad;
  const sorted = [...items].sort((a, b) => a.dims.h - b.dims.h);
  return (
    <svg className="starter-thumb" viewBox={`${x0} ${y0} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      <polygon points={pts(room.inner)} fill="#fbfaf8" stroke="#8c8f96" strokeWidth={Math.max(w, h) / 90} />
      {sorted.map((it) => {
        const cat = findCatalogueItem({ catalogueOverrides: [] }, it.catalogueId);
        if (!cat) return null;
        const main = cat.geometry[0]?.colorToken;
        return <polygon key={it.id} points={pts(footprint(it, cat))} fill={partColor(main ?? 'wood', undefined, cat.tint)} stroke="#5f646b" strokeWidth={Math.max(w, h) / 260} />;
      })}
    </svg>
  );
}
