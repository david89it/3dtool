import { useMemo } from 'react';
import type { Level, Room } from '../../model/types';
import type { DetectedRoom } from '../../geometry/rooms';
import { useStore } from '../../model/store';
import { describePieces, FEW_ITEMS, itemsInRoom, startersFor, type StarterOption } from '../../starters';
import { showGhost } from '../../editor2d/ghost';
import { StarterThumb } from './StarterThumb';
import './starters.css';

/** "Start this room": a few furnished ideas for an empty room, previewed on the plan before they are added. */
export function StartRoom({ level, room, detected }: { level: Level; room: Room; detected: DetectedRoom }) {
  const project = useStore((s) => s.project);
  const few = itemsInRoom(level, detected) < FEW_ITEMS;
  const options = useMemo(() => (few ? startersFor(level, project, detected, room.name) : []), [few, level, project, detected, room.name]);
  if (!few || options.length === 0) return null;

  const preview = (o: StarterOption) =>
    showGhost({
      title: o.variant.title,
      items: o.plan.items,
      levelId: level.id,
      undoLabel: 'Start this room',
      keepLabel: 'Use this',
      note:
        o.plan.warnings > 0
          ? 'This fits, but a gap or two is tight. Checks will say which.'
          : `${describePieces(o.plan.items, project)}, placed clear of doors and windows. Nothing is added until you say so.`,
    });

  return (
    <div className="panel-section start-room" data-testid="start-room" data-tour="start-room">
      <h2>Start this room</h2>
      <p className="note">Pick a layout to see it on the plan. You can still move everything afterwards.</p>
      <ul className="starter-cards">
        {options.map((o) => (
          <li key={o.variant.id}>
            <button className="starter-card" onClick={() => preview(o)} data-testid={`starter-${o.variant.id}`} title={o.variant.blurb}>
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
