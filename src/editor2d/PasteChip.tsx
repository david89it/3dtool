// A visible "Paste" button for touch (no Ctrl/⌘ V on an iPad): it shows on the plan while pieces are
// copied. It pastes into the layout or floor on screen, then goes away until she copies again.

import { useStore } from '../model/store';
import { pieces } from '../model/clipboard';
import { pasteClipboard } from './selectionActions';

export function PasteChip({ hidden }: { hidden: boolean }) {
  const clip = useStore((s) => s.clipboard);
  const mode = useStore((s) => s.mode);
  const tool = useStore((s) => s.tool);
  if (!clip || hidden || mode === '3d' || tool === 'draw') return null;
  return (
    <button
      type="button"
      className="btn paste-chip"
      data-testid="paste-chip"
      title="Paste the copied pieces into this layout (Ctrl/⌘ V)"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={pasteClipboard}
    >
      Paste {pieces(clip.items.length)}
    </button>
  );
}
