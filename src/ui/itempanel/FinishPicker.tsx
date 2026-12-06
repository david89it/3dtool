import type { PlacedItem } from '../../model/types';
import { FINISH_SWATCHES } from '../../catalogue/colors';
import { Change } from './shared';

interface Props {
  item: PlacedItem;
  change: Change;
  name: string;
  /** `finish` colours the painted and wooden parts; `tint` colours the upholstery, cushions and rugs. */
  field: 'finish' | 'tint';
  /** Shown above the swatches and as the group's name. */
  label?: string;
}

/** A colour for part of a piece. Changing it is one undo step; "As made" takes it off again. */
export function FinishPicker({ item, change, name, field, label = 'Colour' }: Props) {
  const value = item[field];
  const setFinish = (hex: string | undefined, what: string) =>
    change(`${what}: ${name}`, (i) => {
      const next = { ...i };
      if (hex) next[field] = hex;
      else delete next[field];
      return next;
    });
  return (
    <div className="field column">
      <span className="field-label">{label}</span>
      <div className="swatches" role="radiogroup" aria-label={label}>
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          className={!value ? 'swatch on' : 'swatch'}
          title="As made"
          aria-label="As made"
          onClick={() => setFinish(undefined, 'Original colour')}
        >
          <span className="swatch-chip as-made" />
        </button>
        {FINISH_SWATCHES.map((sw) => (
          <button
            key={sw.hex}
            type="button"
            role="radio"
            aria-checked={value === sw.hex}
            className={value === sw.hex ? 'swatch on' : 'swatch'}
            title={sw.name}
            aria-label={sw.name}
            onClick={() => setFinish(sw.hex, sw.name)}
          >
            <span className="swatch-chip" style={{ background: sw.hex }} />
          </button>
        ))}
        <label className="swatch custom" title="Any colour">
          <input
            type="color"
            aria-label={`Any ${label.toLowerCase()}`}
            value={value ?? '#e7e1d6'}
            onChange={(e) => setFinish(e.target.value, 'Colour')}
          />
        </label>
      </div>
    </div>
  );
}
