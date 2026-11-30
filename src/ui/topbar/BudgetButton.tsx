import { useBudgetUi } from '../budgetUi';
import { IconBudget } from '../icons';

export function BudgetButton() {
  const open = useBudgetUi((s) => s.open);
  return (
    <button
      type="button"
      className={open ? 'chip-btn on' : 'chip-btn'}
      aria-pressed={open}
      aria-label="Budget and shopping list"
      title="Budget and shopping list"
      onClick={() => useBudgetUi.getState().setOpen(!open)}
      data-testid="budget-button"
    >
      <IconBudget />
      <span className="chip-text">Budget</span>
    </button>
  );
}
