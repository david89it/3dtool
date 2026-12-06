import { useMemo } from 'react';
import type { Level } from '../../model/types';
import { useStore } from '../../model/store';
import { findOpenEnds, OPEN_END_NOTE } from '../../geometry/openEnds';

/** One gentle line when walls on this floor almost close a room but don't: the room has no floor in 3D. `wallId` limits it to one wall. */
export function OpenEndNote({ level, wallId }: { level: Level; wallId?: string }) {
  const select = useStore((s) => s.select);
  const ends = useMemo(() => findOpenEnds(level), [level.nodes, level.walls]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = wallId ? ends.filter((e) => e.wallId === wallId) : ends;
  if (mine.length === 0) return null;
  const first = mine[0];
  return (
    <div className="badge-amber open-end-note" data-testid="open-end-note">
      <span>{OPEN_END_NOTE}</span>
      {!wallId && (
        <button className="btn small" onClick={() => select({ kind: 'wall', id: first.wallId })}>
          Show me the loose end
        </button>
      )}
    </div>
  );
}
