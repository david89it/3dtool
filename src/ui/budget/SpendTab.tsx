import { useMemo } from 'react';
import { useStore } from '../../model/store';
import { formatGBP, parsePrice, STATUSES, STATUS_LABEL, type Budget } from '../../model/costs';
import { editFloorPrice } from '../../model/costEdits';
import { FLOOR_FINISHES } from '../../view3d/finishes';
import { CommitInput } from '../budgetFields';
import { Setting } from './Setting';
import { FurnitureTab } from './FurnitureTab';

/** The prices she types for paint and for each floor in use. Empty until she does: there are no guesses. */
function PriceInputs({ budget }: { budget: Budget }) {
  const s = budget.settings;
  const finishes = useMemo(() => {
    const seen = new Map<string, string>();
    for (const d of budget.decorating) seen.set(d.floorFinishId, FLOOR_FINISHES.find((f) => f.id === d.floorFinishId)?.name ?? d.floorFinishName);
    return [...seen.entries()];
  }, [budget.decorating]);
  if (budget.decorating.length === 0) return null;
  return (
    <section className="budget-floor" aria-label="Decorating prices">
      <h3>Paint and flooring prices</h3>
      <p className="note">Add the prices you are quoted and the cost of each room appears. Leave one empty and it stays out of the total.</p>
      <div className="budget-settings" data-testid="budget-settings">
        <Setting label="Paint price" unit="£ per litre" value={s.paintPerLitre} k="paintPerLitre" optional />
        {finishes.map(([id, name]) => (
          <label className="budget-setting" key={id}>
            <span>{name}, price</span>
            <span className="budget-setting-input">
              <CommitInput
                className="text-field money"
                label={`Price of ${name} flooring per square metre`}
                inputMode="decimal"
                placeholder="add a price"
                value={s.floorPerM2[id] !== undefined ? String(s.floorPerM2[id]) : ''}
                onCommit={(t) => {
                  if (!t.trim()) return editFloorPrice(id, undefined, `Clear ${name.toLowerCase()} price`);
                  const n = parsePrice(t);
                  if (n === undefined) return useStore.getState().toast('Type a price in pounds, like 60.', 'warn');
                  editFloorPrice(id, n, `Change ${name.toLowerCase()} price`);
                }}
              />
              <span className="note">£ per m²</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

function SpendTable({ budget }: { budget: Budget }) {
  const s = budget.summary;
  const rows: [string, string, number | undefined][] = [
    ['Wall paint', 'sum-wall', s.wallPaint],
    ['Ceiling paint', 'sum-ceiling', s.ceilingPaint],
    ['Flooring', 'sum-flooring', s.flooring],
  ];
  const decoratingPriced = budget.decorating.length > 0 && (budget.settings.paintPerLitre !== undefined || s.flooring > 0);
  return (
    <table className="budget-table summary" data-testid="summary-table">
      <tbody>
        <tr className="head">
          <th colSpan={2}>Furniture you have priced</th>
        </tr>
        {STATUSES.map((st) => (
          <tr key={st} data-testid={`sum-${st}`}>
            <td>
              {STATUS_LABEL[st]} <span className="note">({s.byStatus[st].count})</span>
            </td>
            <td className="num">{formatGBP(s.byStatus[st].total)}</td>
          </tr>
        ))}
        <tr className="sub" data-testid="sum-furniture">
          <td>Furniture total{s.unpriced > 0 ? ` (${s.unpriced} without a price)` : ''}</td>
          <td className="num">{formatGBP(s.furnitureTotal)}</td>
        </tr>
        {budget.decorating.length > 0 && (
          <>
            <tr className="head">
              <th colSpan={2}>Decorating you have priced</th>
            </tr>
            {rows.map(([label, id, v]) => (
              <tr key={id}>
                <td>{label}</td>
                <td className="num">{v ? formatGBP(v) : <span className="note">add a price</span>}</td>
              </tr>
            ))}
            <tr className="sub" data-testid="sum-decorating">
              <td>Decorating total{decoratingPriced ? '' : ' (nothing priced yet)'}</td>
              <td className="num">{formatGBP(s.decoratingTotal)}</td>
            </tr>
          </>
        )}
        <tr data-testid="sum-contingency">
          <td>Spare money ({s.contingencyPct}% of the above)</td>
          <td className="num">{formatGBP(s.contingency)}</td>
        </tr>
        <tr className="grand" data-testid="sum-grand">
          <td>Total with spare money</td>
          <td className="num">{formatGBP(s.grandTotal)}</td>
        </tr>
      </tbody>
    </table>
  );
}

/** "Your spend": only prices she typed, with the furniture list to price and the totals. */
export function SpendTab({ budget, units }: { budget: Budget; units: 'metric' | 'imperial' }) {
  return (
    <>
      <PriceInputs budget={budget} />
      <FurnitureTab budget={budget} units={units} />
      <section className="budget-floor" aria-label="Totals">
        <h3>Totals</h3>
        <div className="budget-settings">
          <Setting label="Spare money on top" unit="% of what you priced" value={budget.settings.contingencyPct} k="contingencyPct" />
        </div>
        <SpendTable budget={budget} />
        <p className="note">Only prices you typed are added up. “Spare money” covers surprises: renovation costs usually run over.</p>
      </section>
    </>
  );
}
