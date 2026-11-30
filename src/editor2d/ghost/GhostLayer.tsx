import { Group, Line } from 'react-konva';
import type { CatalogueItem, PlacedItem, Project, Vec2 } from '../../model/types';
import { findCatalogueItem, footprint } from '../../catalogue/catalogue';
import { ItemShape } from '../layers/ItemLayer';
import { COLORS } from '../theme';
import { useGhostDrafts } from './ghostStore';

const flat = (pts: Vec2[]) => pts.flatMap((p) => [p.x, p.y]);

/** The draft pieces, drawn faintly with a dashed accent outline, inside the plan's world group. */
export function GhostLayer({ project, levelId }: { project: Project; levelId: string }) {
  const req = useGhostDrafts((s) => s.req);
  if (!req || req.levelId !== levelId) return null;
  const drafts = req.items
    .map((item) => ({ item, cat: findCatalogueItem(project, item.catalogueId) }))
    .filter((x): x is { item: PlacedItem; cat: CatalogueItem } => !!x.cat)
    .sort((a, b) => a.item.dims.h - b.item.dims.h);
  return (
    <Group listening={false} data-testid="ghost-layer">
      {drafts.map(({ item, cat }) => (
        <Group key={item.id} opacity={0.72}>
          <ItemShape item={item} cat={cat} />
          <Line points={flat(footprint(item, cat))} closed stroke={COLORS.accent} strokeWidth={1.5} dash={[6, 4]} strokeScaleEnabled={false} />
        </Group>
      ))}
    </Group>
  );
}
