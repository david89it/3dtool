// Drawn marks and numbered comment pins. Strokes live in plan mm (so they stay put when she pans
// or zooms); pins keep a fixed size on screen so they stay readable at any zoom.
import { Circle, Group, Line, Text } from 'react-konva';
import type { Level } from '../../model/types';
import type { View } from '../view';
import { FONT } from '../theme';

export const PIN_RADIUS = 13;
const DONE_COLOR = '#9aa1a9';

interface Props {
  level: Level;
  view: View;
  /** The stroke being drawn right now. */
  draft?: { points: { x: number; y: number }[]; color: string; width: number } | null;
}

export function MarkupShapes({ level, view, draft }: Props) {
  const m = level.markup;
  if (!m && !draft) return null;
  return (
    <>
      <Group x={view.x} y={view.y} scaleX={view.scale} scaleY={view.scale} listening={false}>
        {(m?.strokes ?? []).map((s) => (
          <Line key={s.id} points={s.points} stroke={s.color} strokeWidth={s.width} lineCap="round" lineJoin="round" opacity={0.92} />
        ))}
        {draft && draft.points.length > 1 && (
          <Line points={draft.points.flatMap((p) => [p.x, p.y])} stroke={draft.color} strokeWidth={draft.width} lineCap="round" lineJoin="round" opacity={0.92} />
        )}
      </Group>
      <Group listening={false}>
        {(m?.notes ?? []).map((n) => {
          const x = n.at.x * view.scale + view.x;
          const y = n.at.y * view.scale + view.y;
          const c = n.done ? DONE_COLOR : n.color;
          return (
            <Group key={n.id} x={x} y={y} opacity={n.done ? 0.75 : 1}>
              <Circle radius={PIN_RADIUS} fill={c} stroke="#ffffff" strokeWidth={2} shadowColor="#000" shadowOpacity={0.25} shadowBlur={4} />
              <Text
                x={-PIN_RADIUS}
                y={-6.5}
                width={PIN_RADIUS * 2}
                align="center"
                text={String(n.n)}
                fontSize={13}
                fontStyle="700"
                fontFamily={FONT}
                fill="#ffffff"
              />
            </Group>
          );
        })}
      </Group>
    </>
  );
}
