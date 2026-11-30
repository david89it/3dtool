import type { PlacedItem } from '../../model/types';
import { formatGBP, STATUS_LABEL } from '../../model/costs';
import { CostSection } from './CostSection';
import type { Change } from './shared';

/** Cost, shop, link and status, folded away: looking and sizing come first, buying is a later job. */
export function BuyingSection({ item, change, name }: { item: PlacedItem; change: Change; name: string }) {
  const bits = [item.price !== undefined ? formatGBP(item.price) : '', item.status && item.status !== 'idea' ? STATUS_LABEL[item.status] : ''].filter(Boolean);
  return (
    <details className="buying" data-testid="buying-section">
      <summary>
        <span>Buying</span>
        {bits.length > 0 && <span className="muted">{bits.join(' · ')}</span>}
      </summary>
      <CostSection item={item} change={change} name={name} />
    </details>
  );
}
