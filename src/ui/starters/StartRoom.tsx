import { useMemo } from 'react';
import type { Level, Room } from '../../model/types';
import type { DetectedRoom } from '../../geometry/rooms';
import { useStore } from '../../model/store';
import { describePieces, FEW_ITEMS, itemsInRoom, startersFor } from '../../starters';
import { useAiUi } from '../../ai/aiUi';
import { StarterThumb } from './StarterThumb';
import './starters.css';

/** "Start this room": a few furnished ideas for an empty room, previewed on the plan before they are added. */
export function StartRoom({ level, room, detected }: { level: Level; room: Room; detected: DetectedRoom }) {
  const project = useStore((s) => s.project);
  const few = itemsInRoom(level, detected) < FEW_ITEMS;
  const options = useMemo(() => (few ? startersFor(level, project, detected, room.name) : []), [few, level, project, detected, room.name]);
  if (!few || options.length === 0) return null;

  const preview = (at: number) =>
    useAiUi.getState().setFurnish({
      levelId: level.id,
      roomId: room.id,
      roomName: room.name,
      kind: 'starter',
      prompt: '',
      summary: 'Placed clear of doors and windows. Nothing is added until you say so.',
      options: options.map((x) => ({ name: x.variant.title, items: x.plan.items, dropped: [], nudged: 0 })),
      index: at,
      loading: false,
    });

  return (
    <div className="panel-section start-room" data-testid="start-room" data-tour="start-room">
      <h2>Start this room</h2>
      <p className="note">Pick a layout to see it on the plan. You can still move everything afterwards.</p>
      <ul className="starter-cards">
        {options.map((o, i) => (
          <li key={o.variant.id}>
            <button className="starter-card" onClick={() => preview(i)} data-testid={`starter-${o.variant.id}`} title={o.variant.blurb}>
              <StarterThumb room={detected} items={o.plan.items} />
              <span className="starter-text">
                <strong>{o.variant.title}</strong>
                <span>{describePieces(o.plan.items, project)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
