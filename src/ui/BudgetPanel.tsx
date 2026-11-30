import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../model/store';
import { budgetCsv, budgetHeadline, budgetText, buildBudget, formatGBP } from '../model/costs';
import { safeFileName, downloadText } from '../model/persistence';
import { useBudgetUi, type BudgetTab } from './budgetUi';
import { SpendTab } from './budget/SpendTab';
import { OrderTab } from './budget/OrderTab';

const TABS: { id: BudgetTab; label: string }[] = [
  { id: 'spend', label: 'Your spend' },
  { id: 'order', label: 'What to order' },
];

export function BudgetPanel() {
  const open = useBudgetUi((s) => s.open);
  if (!open) return null;
  return <PanelBody />;
}

function PanelBody() {
  const setOpen = useBudgetUi((s) => s.setOpen);
  const tab = useBudgetUi((s) => s.tab);
  const setTab = useBudgetUi((s) => s.setTab);
  const project = useStore((s) => s.project);
  const units = useStore((s) => s.units);
  const budget = useMemo(() => buildBudget(project), [project]);
  const [fallback, setFallback] = useState<string | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A field with an unsaved edit stops Esc itself (it undoes the edit first), so any Esc that gets here closes.
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => {
    if (fallback !== null) fallbackRef.current?.select();
  }, [fallback]);

  const copy = async () => {
    const text = budgetText(budget, project.name, units);
    try {
      await navigator.clipboard.writeText(text);
      setFallback(null);
      useStore.getState().toast('Copied. Paste it into a message or a note.');
    } catch {
      // Clipboard blocked (some viewers and insecure pages): show the text, selected, to copy by hand.
      setFallback(text);
    }
  };

  const download = () => {
    downloadText(budgetCsv(budget, units), `${safeFileName(project.name)}-budget.csv`, 'text/csv;charset=utf-8');
  };

  return (
    <div className="modal-backdrop fixed" onPointerDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="modal budget" role="dialog" aria-label="Budget and shopping list" data-testid="budget-panel">
        <div className="versions-head">
          <h2>Budget and shopping list</h2>
          <button title="Close the budget (Esc)" className="btn" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <p className="budget-headline" data-testid="budget-headline">
          {budgetHeadline(budget.summary)}
        </p>
        <p className="note">Only prices you typed are added up, in pounds. “What to order” lists quantities from your measurements.</p>
        <div className="budget-actions">
          <div className="segmented" role="tablist" aria-label="Budget sections">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <button title="Copy the shopping list so you can paste it into a message" className="btn" onClick={copy}>
            Copy as a list
          </button>
          <button title="Save the list as a spreadsheet file (CSV)" className="btn" onClick={download}>
            Download as spreadsheet (CSV)
          </button>
        </div>
        {fallback !== null && (
          <div className="budget-fallback" data-testid="budget-fallback">
            <p>Your browser would not copy it for you. The list is selected below: press Ctrl+C (or ⌘C) to copy it.</p>
            <textarea ref={fallbackRef} readOnly value={fallback} aria-label="The list to copy" onFocus={(e) => e.currentTarget.select()} />
          </div>
        )}
        <div className="budget-body">
          {tab === 'spend' && <SpendTab budget={budget} units={units} />}
          {tab === 'order' && <OrderTab budget={budget} />}
        </div>
        <p className="budget-grand" data-testid="budget-grand-bar">
          Total with {budget.summary.contingencyPct}% spare money: <strong>{formatGBP(budget.summary.grandTotal)}</strong>
        </p>
      </div>
    </div>
  );
}
