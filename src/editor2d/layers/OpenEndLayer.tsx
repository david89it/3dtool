// Marks wall ends that almost close a room (see geometry/openEnds.ts): a soft amber ring on the loose
// end and a dashed line across the gap to where it should meet. Shown in Design and Survey alike.

import { memo } from 'react';
import { Circle, Group, Line } from 'react-konva';
import type { OpenEnd } from '../../geometry/openEnds';

export const OPEN_END_COLOR = '#d97706';

function OpenEndMarkersImpl({ ends, scale }: { ends: OpenEnd[]; scale: number }) {
  if (ends.length === 0) return null;
  const r = 14 / scale;
  return (
    <>
      {ends.map((e) => (
        <Group key={e.nodeId} listening={false}>
          <Line points={[e.pos.x, e.pos.y, e.target.x, e.target.y]} stroke={OPEN_END_COLOR} strokeWidth={2} dash={[6, 5]} strokeScaleEnabled={false} listening={false} />
          <Circle x={e.pos.x} y={e.pos.y} radius={r} stroke={OPEN_END_COLOR} strokeWidth={3} fill="rgba(217,119,6,0.16)" strokeScaleEnabled={false} listening={false} />
        </Group>
      ))}
    </>
  );
}

export const OpenEndMarkers = memo(OpenEndMarkersImpl);
