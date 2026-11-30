import { countBySeverity } from '../../rules/engine';
import { useLevelIssues } from '../useIssues';
import { useChecksUi } from '../checksUi';
import { IconChecks } from '../icons';

/** Opens the Checks panel; the badge counts this floor's problems, coloured by the worst one. */
export function ChecksButton() {
  const issues = useLevelIssues();
  const open = useChecksUi((s) => s.open);
  const toggle = useChecksUi((s) => s.toggle);
  const c = countBySeverity(issues);
  const n = c.error + c.warning + c.tip;
  const worst = c.error ? 'error' : c.warning ? 'warning' : 'tip';
  return (
    <button
      type="button"
      className={open ? 'chip-btn on' : 'chip-btn'}
      aria-pressed={open}
      aria-label={n > 0 ? `Checks, ${n} ${n === 1 ? 'problem' : 'problems'}` : 'Checks'}
      title="Checks: how the layout of this floor measures up"
      onClick={toggle}
      data-testid="checks-button"
    >
      <IconChecks />
      <span className="chip-text">Checks</span>
      {n > 0 && (
        <span className={`mode-badge ${worst}`} data-testid="advice-badge" aria-hidden>
          {n}
        </span>
      )}
    </button>
  );
}
