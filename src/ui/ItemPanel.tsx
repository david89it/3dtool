import type { Level, PlacedItem } from '../model/types';
import { useStore } from '../model/store';
import { findCatalogueItem, itemParts } from '../catalogue/catalogue';
import { FINISHABLE, TINTABLE } from '../catalogue/colors';
import { ItemHeader } from './itempanel/ItemHeader';
import { SizeFields } from './itempanel/SizeFields';
import { TurnFields } from './itempanel/TurnFields';
import { ClearanceList } from './itempanel/ClearanceList';
import { ItemActions } from './itempanel/ItemActions';
import { ItemIssues } from './itempanel/ItemIssues';
import { ModuleFields } from './itempanel/ModuleFields';
import { SurroundFields } from './itempanel/SurroundFields';
import { FinishPicker } from './itempanel/FinishPicker';
import { ItemSource } from './itempanel/ItemSource';
import { BuyingSection } from './itempanel/BuyingSection';

export function ItemPanel({ level, itemId }: { level: Level; itemId: string }) {
  const project = useStore((s) => s.project);
  const editLevel = useStore((s) => s.editLevel);
  const item = level.items.find((i) => i.id === itemId);
  const cat = item ? findCatalogueItem(project, item.catalogueId) : undefined;
  if (!item || !cat) return null;

  const change = (label: string, fn: (i: PlacedItem) => PlacedItem) =>
    editLevel(label, (L) => {
      const idx = L.items.findIndex((x) => x.id === itemId);
      if (idx >= 0) L.items[idx] = fn(L.items[idx] as PlacedItem);
    });

  const name = cat.name.toLowerCase();
  // Painted and wooden parts take `finish`; upholstery, cushions and rugs take `tint` (see catalogue/colors.ts).
  const tokens = itemParts(item, cat).map((p) => p.colorToken);
  const hasPaint = tokens.some((t) => FINISHABLE.has(t));
  const hasFabric = tokens.some((t) => TINTABLE.has(t) && !FINISHABLE.has(t));

  return (
    <div className="panel-section" data-testid="item-panel">
      <ItemHeader level={level} item={item} cat={cat} change={change} name={name} />

      {cat.source && <ItemSource source={cat.source} />}

      {cat.builder === 'modules' && <ModuleFields item={item} change={change} locked={!!item.locked} />}

      {cat.builder === 'opening-surround' && <SurroundFields level={level} item={item} change={change} locked={!!item.locked} />}

      {hasPaint && <FinishPicker item={item} change={change} name={name} field="finish" />}
      {hasFabric && <FinishPicker item={item} change={change} name={name} field="tint" label={hasPaint ? 'Fabric colour' : 'Colour'} />}

      <SizeFields item={item} cat={cat} change={change} name={name} />

      <TurnFields item={item} name={name} change={change} handed={cat.handed} />

      <ItemIssues itemId={itemId} />

      <ClearanceList cat={cat} />

      <BuyingSection item={item} change={change} name={name} />

      <ItemActions item={item} cat={cat} />
    </div>
  );
}
