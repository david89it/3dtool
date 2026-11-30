import { useStore } from '../../model/store';
import { UndoButton } from '../UndoHistory';
import { IconRedo } from '../icons';

export function UndoRedo() {
  const future = useStore((s) => s.future);
  const redo = useStore((s) => s.redo);
  const lastRedo = future[future.length - 1];
  return (
    <div className="undo-group">
      <UndoButton />
      <button
        type="button"
        className="icon-btn"
        onClick={redo}
        disabled={!lastRedo}
        title={lastRedo ? `Redo: ${lastRedo.label} (Ctrl/⌘ Shift Z)` : 'Nothing to redo'}
        aria-label="Redo"
      >
        <IconRedo />
      </button>
    </div>
  );
}
