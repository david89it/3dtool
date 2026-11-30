import { usePalette } from '../paletteState';
import { IconSearch } from '../icons';

/**
 * The "Ask or search…" bar. It opens the command palette; features that plug in through
 * askBar.ts (natural-language commands, "Furnish this room") answer inside the same box.
 */
export function AskBar() {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button
      type="button"
      className="askbar"
      onClick={() => usePalette.getState().setOpen(true)}
      aria-label="Search"
      title="Ask or search: rooms, furniture and actions (Ctrl/⌘ K)"
      data-testid="search-button"
    >
      <IconSearch />
      <span className="askbar-text">Ask or search…</span>
      <kbd className="askbar-key">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  );
}
