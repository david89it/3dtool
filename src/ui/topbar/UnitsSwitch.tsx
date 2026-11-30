import { useStore } from '../../model/store';

/** Metres or feet and inches. Lives in the Menu and in Settings, not on the bar. */
export function UnitsSwitch() {
  const units = useStore((s) => s.units);
  const setUnits = useStore((s) => s.setUnits);
  return (
    <div className="segmented menu-units" role="radiogroup" aria-label="Units">
      <button type="button" role="radio" aria-checked={units === 'metric'} aria-label="Metres and millimetres" title="Show lengths in metres and millimetres" className={units === 'metric' ? 'on' : ''} onClick={() => setUnits('metric')}>
        Metric
      </button>
      <button type="button" role="radio" aria-checked={units === 'imperial'} aria-label="Feet and inches" title="Show lengths in feet and inches" className={units === 'imperial' ? 'on' : ''} onClick={() => setUnits('imperial')}>
        Feet &amp; inches
      </button>
    </div>
  );
}
