import { useMemo, useRef } from 'react';
import { isRound } from '../../catalogue/catalogue';
import { CATALOGUE } from '../../catalogue/items';
import { buildAiItem, type ItemDescription } from '../../advice/describeModel';
import { sourceNote, storedSource, type PieceKind } from '../../advice/pieceInput';
import { useStore } from '../../model/store';
import { formatLength } from '../../model/units';
import { EditableLength } from '../EditableLength';
import { ItemPreview } from '../FurnishPanel';
import { PieceButtons } from './PieceButtons';

export interface PieceSource {
  text?: string;
  url?: string;
  kind: PieceKind;
}

/** "84 × 86 × 78 cm" in her units. */
function sizeLine(w: number, d: number, h: number, round: boolean, units: 'metric' | 'imperial'): string {
  const f = (mm: number) => formatLength(mm, units, 'small');
  if (units === 'metric') return `${round ? 'Ø ' : ''}${[w, ...(round ? [] : [d]), h].map((mm) => Math.round(mm / 10)).join(' × ')} cm`;
  return [w, ...(round ? [] : [d]), h].map(f).join(' × ');
}

/** What Claude found: name, sizes she can still change, colour, and where the sizes came from. */
export function PieceResult({ desc, source, onChange, onAdd, onCancel }: { desc: ItemDescription; source: PieceSource; onChange: (d: ItemDescription) => void; onAdd: (place: boolean) => void; onCancel?: () => void }) {
  const units = useStore((s) => s.units);
  const base = CATALOGUE.find((c) => c.id === desc.baseItemId);
  const round = !!base && isRound(base);
  const store = useMemo(() => storedSource(source.kind, source.text ?? '', source.url), [source.kind, source.text, source.url]);
  const item = useMemo(() => buildAiItem(desc, store, 'ai-preview'), [desc, store]);
  const first = useRef(desc.sizeConfidence);
  const estimated = desc.sizeConfidence !== 'stated';
  // Once she has typed a size herself, it is hers, not the page's or the photo's.
  const noteKind: PieceKind = first.current !== desc.sizeConfidence ? 'description' : source.kind;
  const { w, d, h } = desc.dims;

  const setDim = (axis: 'w' | 'd' | 'h', mm: number) => {
    const v = Math.round(mm);
    onChange({ ...desc, sizeConfidence: 'stated', dims: round && axis === 'w' ? { ...desc.dims, w: v, d: v } : { ...desc.dims, [axis]: v } });
  };

  return (
    <div className="piece-result" data-testid="piece-result">
      <div className="row">
        <ItemPreview item={item} size={56} />
        <div className="piece-found">
          <p className="piece-headline" data-testid="piece-found">
            Found: {desc.name} ·{' '}
            <span className="size">
              {estimated && <span className="approx" title="Estimated. Measure on site.">≈ </span>}
              {sizeLine(w, d, h, round, units)}
            </span>
          </p>
          <p className={estimated ? 'note warn' : 'note'} data-testid="piece-source">
            <span className="swatch-chip" style={{ background: desc.colorHex ?? '#c7d5ea' }} aria-label={`Colour ${desc.colorHex ?? 'not chosen'}`} />{' '}
            {sourceNote(desc.sizeConfidence, noteKind)}
            {estimated ? ' · measure me' : ''}
          </p>
        </div>
      </div>
      <label className="form-row">
        <span className="field-label">Name</span>
        <input className="text-field" aria-label="Item name" value={desc.name} onChange={(e) => onChange({ ...desc, name: e.target.value })} onKeyDown={(e) => e.stopPropagation()} />
      </label>
      <div className="piece-sizes">
        {(['w', 'd', 'h'] as const)
          .filter((axis) => !round || axis !== 'd')
          .map((axis) => {
            const label = round && axis === 'w' ? 'Diameter' : axis === 'w' ? 'Width' : axis === 'd' ? 'Depth' : 'Height';
            return (
              <div className="field" key={axis}>
                <span className="field-label">{label}</span>
                <EditableLength label={`New item ${label.toLowerCase()}`} ctx="small" value={desc.dims[axis]} min={50} max={6000} onChange={(mm) => setDim(axis, mm)} />
              </div>
            );
          })}
      </div>
      {item.price !== undefined && (
        <p className="note" data-testid="describe-price">
          £{item.price} (from the shop page)
        </p>
      )}
      {desc.notes && <p className="note">{desc.notes}</p>}
      <PieceButtons disabled={!desc.name.trim()} onPlace={() => onAdd(true)} onSave={() => onAdd(false)} onCancel={onCancel} />
    </div>
  );
}
