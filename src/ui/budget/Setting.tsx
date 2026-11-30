import { useStore } from '../../model/store';
import { parsePrice } from '../../model/costs';
import { editCostSetting } from '../../model/costEdits';
import type { CostSettings } from '../../model/types';
import { CommitInput } from '../budgetFields';

type NumKey = Exclude<keyof CostSettings, 'floorPerM2'>;

/**
 * One number she can change. `optional` ones (prices) start empty and say "add a price";
 * the others (coverage, coats, extra for cuts, spare money) always have a value.
 */
export function Setting({ label, unit, value, k, min = 0, optional }: { label: string; unit: string; value: number | undefined; k: NumKey; min?: number; optional?: boolean }) {
  return (
    <label className="budget-setting">
      <span>{label}</span>
      <span className="budget-setting-input">
        <CommitInput
          className="text-field money"
          label={label}
          inputMode="decimal"
          placeholder={optional ? 'add a price' : undefined}
          value={value !== undefined ? String(value) : ''}
          onCommit={(t) => {
            if (optional && !t.trim()) return editCostSetting(k, undefined, `Clear ${label.toLowerCase()}`);
            const n = parsePrice(t);
            if (n === undefined || n < min || (min > 0 && n === 0)) return useStore.getState().toast('Type a number, like 12.', 'warn');
            editCostSetting(k, n, `Change ${label.toLowerCase()}`);
          }}
        />
        <span className="note">{unit}</span>
      </span>
    </label>
  );
}
