import { useQualitySetting, type QualityMode } from './quality';

const CHOICES: { id: QualityMode; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Picks the best for this device and keeps the view smooth.' },
  { id: 'fast', label: 'Fast', hint: 'Smooth on any iPad or laptop.' },
  { id: 'beautiful', label: 'Beautiful', hint: 'Soft shadows, shaded corners and rounded furniture. Needs a faster device.' },
];

/**
 * The 3D picture quality choice. Small and self-contained so it can sit in the 3D
 * panel's "Advanced" area or in Menu > Settings; it needs no props.
 */
export function QualitySetting() {
  const { mode, summary, setMode } = useQualitySetting();
  return (
    <div data-testid="quality-setting">
      <div className="segmented" role="radiogroup" aria-label="Picture quality">
        {CHOICES.map((c) => (
          <button key={c.id} role="radio" aria-checked={mode === c.id} className={mode === c.id ? 'on' : ''} title={c.hint} onClick={() => setMode(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <p className="note" data-testid="quality-summary">
        {summary}
      </p>
    </div>
  );
}
