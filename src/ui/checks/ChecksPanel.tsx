import { useEffect } from 'react';
import { useLevel, useStore } from '../../model/store';
import { countBySeverity, groupByRoom } from '../../rules/engine';
import { useLevelIssues } from '../useIssues';
import { useChecksUi } from '../checksUi';
import { IssueCard } from './IssueCard';
import { AskClaude } from './AskClaude';

/**
 * Checks, as a panel that floats over the plan (not a mode): every layout problem on this floor by
 * room, with Fix where there is a simple one. Opened from the Checks button in the strip above.
 */
export function ChecksPanel() {
  const open = useChecksUi((s) => s.open);
  if (!open) return null;
  return <PanelBody />;
}

function PanelBody() {
  const level = useLevel();
  const issues = useLevelIssues();
  const close = () => useChecksUi.getState().setOpen(false);
  const groups = groupByRoom(issues);
  const counts = countBySeverity(issues);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        useChecksUi.getState().setOpen(false);
        useStore.getState().setHighlight(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!level) return null;
  return (
    <aside className="checks-panel" aria-label="Layout checks" data-testid="advice-panel">
      <div className="checks-head">
        <h2>Checks: {level.name}</h2>
        <button type="button" className="icon-btn" aria-label="Close checks" title="Close checks (Esc)" onClick={close}>
          ×
        </button>
      </div>
      <div className="checks-body">
        <div className="sev-counts" aria-label="Problems by severity">
          <span className="sev-chip error">{counts.error} block use</span>
          <span className="sev-chip warning">{counts.warning} uncomfortable</span>
          <span className="sev-chip tip">{counts.tip} {counts.tip === 1 ? 'tip' : 'tips'}</span>
        </div>
        {issues.length === 0 && <p className="note">No problems found on this floor. The layout rules are in Settings if you want to change them.</p>}
        {issues.length > 0 && <p className="note">Click a problem to see it on the plan. “Fix” nudges only the things named.</p>}
        {groups.map((g) => (
          <section className="checks-section" key={g.roomName}>
            <h3>{g.roomName}</h3>
            <ul className="issue-list">
              {g.issues.map((i) => (
                <IssueCard key={i.id} issue={i} />
              ))}
            </ul>
          </section>
        ))}
        <AskClaude />
      </div>
    </aside>
  );
}
