import { useMarkup } from '../../editor2d/markup/state';
import { IconPen } from '../icons';

/** Turns markup mode on and off: draw and write comments on the plan, then send them to Claude. */
export function MarkupButton() {
  const active = useMarkup((s) => s.active);
  const setActive = useMarkup((s) => s.setActive);
  return (
    <button
      type="button"
      className={active ? 'chip-btn on' : 'chip-btn'}
      aria-pressed={active}
      aria-label="Markup"
      title="Markup: draw and write comments on the plan (M)"
      onClick={() => toggleMarkup(!active, setActive)}
      data-testid="markup-button"
    >
      <IconPen />
      <span className="chip-text">Markup</span>
    </button>
  );
}

function toggleMarkup(on: boolean, setActive: (v: boolean) => void) {
  setActive(on);
}
