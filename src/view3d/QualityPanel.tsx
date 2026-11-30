import { useState } from 'react';
import { useQuality } from './quality';
import { downloadBlob, PHOTO_WIDTH, takePhoto } from './Photo';
import { QualitySetting } from './QualitySetting';

/**
 * Save a photo of what is on screen, and an "Advanced" fold for the things most people never need:
 * the cut-away walls toggle and the picture quality override (also in Menu > Settings).
 */
export function QualityPanel({ levelName, cutaway, onCutaway }: { levelName: string; cutaway?: boolean; onCutaway?: (v: boolean) => void }) {
  const quality = useQuality((s) => s.quality);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const shoot = async () => {
    setBusy(true);
    setNote('Taking the photo…');
    // Let the note paint before the heavy drawing starts.
    await new Promise((r) => setTimeout(r, 60));
    const blob = await takePhoto(PHOTO_WIDTH[quality], quality === 'beautiful' ? 4 : 0);
    if (blob) {
      downloadBlob(blob, `${levelName.replace(/[^\w-]+/g, '-').toLowerCase()}-photo.png`);
      setNote('Saved. Check your downloads.');
    } else setNote('Sorry, the photo could not be made on this device. Try Fast quality under Advanced.');
    setBusy(false);
  };

  return (
    <section className="panel-section" data-testid="quality-panel" aria-label="Photo">
      <button className="btn" disabled={busy} onClick={() => void shoot()} data-testid="photo-button" title="Save a large, high-quality picture of what you see now">
        Save a photo
      </button>
      {note && (
        <p className="note" role="status">
          {note}
        </p>
      )}
      <details className="fold advanced" data-testid="advanced-3d">
        <summary>Advanced</summary>
        {onCutaway && (
          <label className="toggle">
            <input type="checkbox" checked={!!cutaway} onChange={(e) => onCutaway(e.target.checked)} data-testid="cutaway" />
            Cut-away walls in the overview (1.2 m high)
          </label>
        )}
        <h3 className="mini-h">Picture quality</h3>
        <QualitySetting />
      </details>
    </section>
  );
}
