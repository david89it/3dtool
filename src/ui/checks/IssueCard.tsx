import { useStore } from '../../model/store';
import type { Issue } from '../../rules/engine';
import { fixIssueNow, SEVERITY_LABEL, showIssue } from '../advice';

/** One layout problem: click to see it on the plan, Fix to nudge the things named. */
export function IssueCard({ issue, compact }: { issue: Issue; compact?: boolean }) {
  const active = useStore((s) => s.highlight?.issueId === issue.id);
  return (
    <li className={`issue ${issue.severity}${active ? ' active' : ''}`} data-testid="issue">
      <button className="issue-main" onClick={() => showIssue(issue)} title="Show on the plan">
        <span className={`sev-chip ${issue.severity}`}>{SEVERITY_LABEL[issue.severity]}</span>
        <span className="issue-text">{issue.message}</span>
        {!compact && <span className="issue-rule">{issue.ruleTitle}</span>}
      </button>
      {issue.fixable && (
        <button title="Move it to the nearest spot that works. Undo puts it back" className="btn small fix-btn" onClick={() => fixIssueNow(issue)}>
          Fix
        </button>
      )}
    </li>
  );
}
