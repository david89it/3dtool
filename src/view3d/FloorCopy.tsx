import type { Level, Project } from '../model/types';
import { useStore } from '../model/store';
import { activeLevels } from '../model/schemes';
import { copyFloorToRooms, floorLookOf } from '../model/floorCopy';
import { findFinish, FLOOR_FINISHES } from './finishes';
import { patternInfo } from '../model/floorPatterns';

/** Two buttons that copy the chosen room's floor (finish, pattern, direction) to the other rooms. */
export function FloorCopy({ level, roomId }: { level: Level; roomId: string }) {
  const room = level.rooms.find((r) => r.id === roomId);
  if (!room) return null;
  const others = level.rooms.length - 1;

  const copy = (wholeFlat: boolean) => {
    const st = useStore.getState();
    const src = (st.project.levels.flatMap((l) => l.rooms) as Level['rooms']).find((r) => r.id === roomId);
    if (!src) return;
    const look = floorLookOf(src);
    const name = findFinish(look.finish, FLOOR_FINISHES)?.name ?? 'This floor';
    const how = look.pattern ? `${name}, ${patternInfo(look.pattern).name.toLowerCase()}` : name;
    let changed = 0;
    let total = 0;
    st.commit(`Floor in every room: ${how}`, (d) => {
      const targets = wholeFlat ? activeLevels(d as Project) : [(d as Project).levels.find((l) => l.id === level.id)!];
      total = targets.reduce((n, L) => n + L.rooms.length, 0) - 1;
      changed = copyFloorToRooms(targets, roomId, look);
    });
    const where = wholeFlat ? 'in the whole flat' : 'on this floor';
    st.toast(
      total <= 0
        ? 'There are no other rooms to copy this floor to.'
        : `${how} is now the floor in ${total} other ${total === 1 ? 'room' : 'rooms'} ${where}${changed < total ? ` (${total - changed} already had it)` : ''}.`,
      'info',
      total > 0 && changed > 0 ? { label: 'Undo', run: () => useStore.getState().undo() } : undefined,
    );
  };

  return (
    <div className="field column" data-testid="floor-copy">
      <span className="field-label">Use this floor elsewhere</span>
      <div className="actions">
        <button
          className="btn small"
          disabled={others < 1}
          title={`Give every other room on ${level.name} this room's floor, pattern and direction`}
          onClick={() => copy(false)}
        >
          Use this floor in every room on this floor
        </button>
        <button className="btn small" title="Give every room on every floor this room's floor, pattern and direction" onClick={() => copy(true)}>
          Use this floor in the whole flat
        </button>
      </div>
      <p className="note">Copies the floor, its pattern and its direction. Walls, ceilings and woodwork stay as they are. You can undo it.</p>
    </div>
  );
}
