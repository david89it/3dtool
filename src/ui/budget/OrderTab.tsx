import { approx, formatLitres, formatM2, QUANTITY_NOTE, type Budget } from '../../model/costs';
import { Setting } from './Setting';

/** "What to order": quantities from the plan's measurements (no prices here). */
export function OrderTab({ budget }: { budget: Budget }) {
  const s = budget.settings;
  return (
    <>
      <div className="budget-settings" data-testid="order-settings">
        <Setting label="One litre covers" unit="m² per coat" value={s.coverage} k="coverage" min={0.1} />
        <Setting label="Coats" unit="on walls and ceilings" value={s.coats} k="coats" min={1} />
        <Setting label="Extra flooring for cuts" unit="%" value={s.flooringWastagePct} k="flooringWastagePct" />
      </div>
      {budget.decorating.length === 0 ? (
        <p>There are no rooms yet. Draw the walls in Plan and each room will be listed here.</p>
      ) : (
        <div className="budget-scroll">
          <table className="budget-table" data-testid="decorating-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Wall paint</th>
                <th>Ceiling paint</th>
                <th>Flooring to buy</th>
              </tr>
            </thead>
            <tbody>
              {budget.decorating.map((d) => {
                const ap = approx(d.estimated);
                return (
                  <tr key={`${d.levelId}-${d.room}-${d.floorM2}`} data-testid="deco-row">
                    <td>
                      <strong>{d.room}</strong>
                      <div className="note">{d.floor}</div>
                    </td>
                    <td>
                      {ap}
                      {formatM2(d.wallM2)}
                      <div className="note">
                        {ap}
                        {formatLitres(d.wallLitres)}
                      </div>
                    </td>
                    <td>
                      {ap}
                      {formatM2(d.ceilingM2)}
                      <div className="note">
                        {ap}
                        {formatLitres(d.ceilingLitres)}
                      </div>
                    </td>
                    <td>
                      {d.floorFinishName}
                      <div className="note">
                        {ap}
                        {formatM2(d.floorBuyM2)} to buy, including waste
                      </div>
                      {d.floorNote && (
                        <div className="note" data-testid="floor-note">
                          {d.floorNote}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="note" data-testid="quantity-note">
        {budget.summary.anyEstimated ? `${QUANTITY_NOTE} ` : ''}Wall area is each inside wall face times the ceiling height, minus doors, windows and openings. Litres cover every coat.
      </p>
    </>
  );
}
