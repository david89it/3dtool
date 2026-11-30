import type { PackModel } from './model';
import { approx, budgetHeadline, formatGBP, formatLitres, formatM2, QUANTITY_NOTE, sizeText, STATUSES, STATUS_LABEL } from '../../model/costs';

export function BudgetPage({ m }: { m: PackModel }) {
  const { units, budget } = m;
  return (
    <section className="print-page flow" data-testid="print-budget">
      <h2>Budget</h2>
      <p data-testid="print-budget-headline">
        <strong>{budgetHeadline(budget.summary)}</strong>
      </p>
      <h3>Your spend (only prices that were entered)</h3>
      <table className="print-table">
        <tbody>
          {STATUSES.map((st) => (
            <tr key={st}>
              <td>
                Furniture: {STATUS_LABEL[st].toLowerCase()} ({budget.summary.byStatus[st].count})
              </td>
              <td className="num">{formatGBP(budget.summary.byStatus[st].total)}</td>
            </tr>
          ))}
          <tr>
            <td>Furniture total</td>
            <td className="num">{formatGBP(budget.summary.furnitureTotal)}</td>
          </tr>
          <tr>
            <td>Decorating you have priced: wall paint, ceiling paint and flooring</td>
            <td className="num">{formatGBP(budget.summary.decoratingTotal)}</td>
          </tr>
          <tr>
            <td>Spare money ({budget.summary.contingencyPct}%)</td>
            <td className="num">{formatGBP(budget.summary.contingency)}</td>
          </tr>
          <tr>
            <td>
              <strong>Grand total (with spare money)</strong>
            </td>
            <td className="num">
              <strong>{formatGBP(budget.summary.grandTotal)}</strong>
            </td>
          </tr>
        </tbody>
      </table>
      <h3>Furniture list</h3>
      {budget.furniture.length === 0 ? (
        <p>No furniture has been placed yet.</p>
      ) : (
        <table className="print-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Size</th>
              <th>Status</th>
              <th>Supplier</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {budget.furniture.flatMap((f) =>
              f.rooms.flatMap((g) => [
                <tr key={`${f.levelId}-${g.room}`}>
                  <th colSpan={4}>
                    {f.floor}: {g.room}
                  </th>
                  <th className="num">{formatGBP(g.total)}</th>
                </tr>,
                ...g.rows.map((r) => (
                  <tr key={r.itemId}>
                    <td>{r.name}</td>
                    <td>{sizeText(r.dims, units)}</td>
                    <td>{STATUS_LABEL[r.status]}</td>
                    <td>{r.supplier ?? ''}</td>
                    <td className="num">{r.price !== undefined ? formatGBP(r.price) : 'add a price'}</td>
                  </tr>
                )),
              ]),
            )}
          </tbody>
        </table>
      )}
      <h3>What to order</h3>
      {budget.decorating.length === 0 ? (
        <p>No rooms yet.</p>
      ) : (
        <table className="print-table">
          <thead>
            <tr>
              <th>Room</th>
              <th>Wall paint</th>
              <th>Ceiling paint</th>
              <th>Flooring to buy (with waste)</th>
            </tr>
          </thead>
          <tbody>
            {budget.decorating.map((d) => {
              const ap = approx(d.estimated);
              return (
                <tr key={`${d.levelId}-${d.room}-${d.floorM2}`}>
                  <td>
                    {d.floor}: {d.room}
                  </td>
                  <td>
                    {ap}
                    {formatM2(d.wallM2)}, {ap}
                    {formatLitres(d.wallLitres)}
                  </td>
                  <td>
                    {ap}
                    {formatM2(d.ceilingM2)}, {ap}
                    {formatLitres(d.ceilingLitres)}
                  </td>
                  <td>
                    {d.floorFinishName}: {ap}
                    {formatM2(d.floorBuyM2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="print-small">
        Prices are in pounds and only ones that were typed in are added up. {budget.summary.anyEstimated ? QUANTITY_NOTE : 'Quantities follow the plan’s measurements.'}
      </p>
    </section>
  );
}
