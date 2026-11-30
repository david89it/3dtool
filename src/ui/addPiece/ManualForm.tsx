import { useState } from 'react';
import type { CatalogueItem } from '../../model/types';
import { useStore } from '../../model/store';
import { CATEGORY_LABEL } from '../../catalogue/items';
import { buildCustomItem } from '../../catalogue/customItem';
import { formatLength, lengthHint, parseLength } from '../../model/units';
import { parsePrice } from '../../model/costs';
import { PieceButtons } from './PieceButtons';

type Cat = CatalogueItem['category'];

interface Field {
  key: 'w' | 'd' | 'h' | 'frontMin' | 'frontIdeal' | 'sideMin' | 'sideIdeal';
  label: string;
  initial: number;
  min: number;
  max: number;
}

const SIZE_FIELDS: Field[] = [
  { key: 'w', label: 'Width', initial: 800, min: 50, max: 6000 },
  { key: 'd', label: 'Depth', initial: 500, min: 20, max: 6000 },
  { key: 'h', label: 'Height', initial: 900, min: 5, max: 3500 },
];

const CLEAR_FIELDS: Field[] = [
  { key: 'frontMin', label: 'In front: at least', initial: 600, min: 0, max: 3000 },
  { key: 'frontIdeal', label: 'In front: ideally', initial: 800, min: 0, max: 3000 },
  { key: 'sideMin', label: 'Each side: at least', initial: 0, min: 0, max: 3000 },
  { key: 'sideIdeal', label: 'Each side: ideally', initial: 0, min: 0, max: 3000 },
];

/** Name, shape, sizes and group: the plain form, for when she types the sizes herself or has no Claude key. */
export function ManualForm({ initialName = '', onAdd, onCancel }: { initialName?: string; onAdd: (item: CatalogueItem, place: boolean) => void; onCancel?: () => void }) {
  const units = useStore((s) => s.units);
  const [name, setName] = useState(initialName);
  const [mount, setMount] = useState<CatalogueItem['mount']>('floor');
  const [category, setCategory] = useState<Cat>('storage');
  const [reason, setReason] = useState('Room to use it');
  const [text, setText] = useState<Record<string, string>>(() => Object.fromEntries([...SIZE_FIELDS, ...CLEAR_FIELDS].map((f) => [f.key, formatLength(f.initial, units, 'small')])));
  const [error, setError] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');
  const [round, setRound] = useState(false);

  const submit = (place: boolean) => {
    if (!name.trim()) {
      setError('Give it a name, for example "Grandma\'s trunk".');
      return;
    }
    const price = priceText.trim() ? parsePrice(priceText) : undefined;
    if (priceText.trim() && price === undefined) {
      setError('Price: type an amount in pounds, like 250 or 79.99. Or leave it empty.');
      return;
    }
    const v = { w: 0, d: 0, h: 0, frontMin: 0, frontIdeal: 0, sideMin: 0, sideIdeal: 0 };
    for (const f of [...SIZE_FIELDS, ...CLEAR_FIELDS]) {
      if (round && f.key === 'd') continue;
      const mm = parseLength(text[f.key] ?? '', units, 'small');
      if (mm === null || mm < f.min || mm > f.max) {
        setError(`${f.label}: type a size like 60 cm or 600 mm (between ${formatLength(f.min, units, 'small')} and ${formatLength(f.max, units)}).`);
        return;
      }
      v[f.key] = Math.round(mm);
    }
    onAdd(buildCustomItem({ ...v, name, category, mount, round, reason, ...(price !== undefined ? { price } : {}) }), place);
  };

  const input = (f: Field, label = f.label) => (
    <label key={f.key} className="form-row">
      <span className="field-label">{label}</span>
      <input className="text-field" aria-label={label} value={text[f.key]} onChange={(e) => setText({ ...text, [f.key]: e.target.value })} />
    </label>
  );

  return (
    <form
      className="piece-manual"
      data-testid="piece-manual"
      onSubmit={(e) => {
        e.preventDefault();
        submit(true);
      }}
    >
      <label className="form-row">
        <span className="field-label">Name</span>
        <input className="text-field" aria-label="Item name" value={name} autoFocus onChange={(e) => setName(e.target.value)} placeholder="e.g. Grandma's trunk" />
      </label>
      <div className="form-grid">
        <label className="form-row">
          <span className="field-label">Shape</span>
          <select className="text-field" aria-label="Shape" value={round ? 'round' : 'rect'} onChange={(e) => setRound(e.target.value === 'round')}>
            <option value="rect">Square or rectangular</option>
            <option value="round">Round</option>
          </select>
        </label>
        <label className="form-row">
          <span className="field-label">Group</span>
          <select className="text-field" aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value as Cat)}>
            {(Object.keys(CATEGORY_LABEL) as Cat[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <p className="field-hint">{lengthHint(units, 'small')}.</p>
        {SIZE_FIELDS.filter((f) => !round || f.key !== 'd').map((f) => input(f, round && f.key === 'w' ? 'Diameter' : f.label))}
      </div>
      <details className="piece-more">
        <summary>More options</summary>
        <label className="form-row">
          <span className="field-label">Price in £ (optional)</span>
          <input className="text-field" aria-label="Price in pounds" inputMode="decimal" value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder="e.g. 250" />
        </label>
        <label className="form-row">
          <span className="field-label">Stands on</span>
          <select className="text-field" aria-label="Mounted on" value={mount} onChange={(e) => setMount(e.target.value as CatalogueItem['mount'])}>
            <option value="floor">The floor</option>
            <option value="wall">A wall</option>
            <option value="ceiling">The ceiling</option>
          </select>
        </label>
        <span className="field-label">Space it needs</span>
        <div className="form-grid two">{CLEAR_FIELDS.map((f) => input(f))}</div>
        <label className="form-row">
          <span className="field-label">Why it needs that space</span>
          <input className="text-field" aria-label="Why it needs that space" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      </details>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <PieceButtons onPlace={() => submit(true)} onSave={() => submit(false)} onCancel={onCancel} />
    </form>
  );
}
