import { Group, Line } from 'react-konva';
import type { Level, Project } from '../model/types';
import { findCatalogueItem } from '../catalogue/catalogue';
import { ItemShape } from '../editor2d/layers/ItemLayer';
import type { DetectedRoom } from '../geometry/rooms';
import { surfaceColor } from '../view3d/finishes';
import { useAiUi } from './aiUi';

/** The furnishing preview on the plan: the suggested pieces drawn semi-transparent with a dashed outline. */
export function AiGhosts({ level, project }: { level: Level; project: Project }) {
  const f = useAiUi((s) => s.furnish);
  if (!f || f.levelId !== level.id) return null;
  const option = f.options[f.index];
  if (!option) return null;
  return (
    <Group listening={false} opacity={0.55} name="ai-ghosts">
      {option.items.map((item) => {
        const cat = findCatalogueItem(project, item.catalogueId);
        return cat ? <ItemShape key={item.id} item={item} cat={cat} highlight="hover" /> : null;
      })}
    </Group>
  );
}

const flat = (pts: { x: number; y: number }[]) => pts.flatMap((p) => [p.x, p.y]);

/**
 * While a colour scheme from a photo is on trial, the rooms it covers show their floor colour with a band of
 * wall colour round the edge, so Before and After can be seen on the plan as well as in 3D.
 */
export function MoodTint({ level, rooms }: { level: Level; rooms: DetectedRoom[] }) {
  const m = useAiUi((s) => s.mood);
  if (!m || m.levelId !== level.id) return null;
  return (
    <Group listening={false} name="mood-tint">
      {rooms.map((r) => {
        const stored = level.rooms.find((x) => x.boundary.join('|') === r.nodeIds.join('|'));
        if (r.solid || !stored || !m.roomIds.includes(stored.id)) return null;
        const floor = surfaceColor(stored.floorFinish);
        const wall = surfaceColor(stored.wallFinish);
        if (!floor && !wall) return null;
        const pts = flat(r.inner);
        return (
          <Group key={r.key}>
            <Line points={pts} closed fill={floor ?? wall} opacity={0.9} />
            {wall && <Line points={pts} closed stroke={wall} strokeWidth={240} opacity={0.95} />}
          </Group>
        );
      })}
    </Group>
  );
}
