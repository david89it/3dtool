import { useEffect } from 'react';
import { useStore } from '../model/store';
import { useAiUi } from './aiUi';

const mood = () => import('./moodRequest');

/** Over the plan while a colour scheme from a photo is on trial: Before / After, Keep and Cancel. */
export function MoodBar() {
  const m = useAiUi((s) => s.mood);
  // The scheme is a real undo step. If other edits have buried it, the trial is over and the scheme stays.
  const alive = useStore((s) => !!m && (s.past.at(-1) === m.entry || s.future.at(-1) === m.entry));
  useEffect(() => {
    if (m && !alive) useAiUi.getState().setMood(null);
  }, [m, alive]);
  if (!m || !alive) return null;
  const r = m.result;
  return (
    <div className="ai-bar mood-bar" role="group" aria-label="Colour scheme from your photo" data-testid="mood-bar">
      <div className="ai-bar-main">
        <img className="mood-thumb" src={m.thumb} alt="Your inspiration photo" />
        <div className="ai-bar-text">
          <strong>
            {r.name} · {m.scopeLabel}
          </strong>
          <span className="muted">
            Walls {r.walls.name}
            {r.floorId ? ' · new floor' : ''}
            {r.fabrics.length ? ` · ${r.fabrics.length} fabric colour${r.fabrics.length === 1 ? '' : 's'}` : ''}
          </span>
          <span className="swatch-row" aria-label="Palette">
            {[...r.palette, r.walls].slice(0, 7).map((p, i) => (
              <i key={i} className="swatch-dot" style={{ background: p.hex }} title={`${p.name} ${p.hex}`} />
            ))}
          </span>
        </div>
        <div className="segmented" role="radiogroup" aria-label="Compare">
          {(['before', 'after'] as const).map((w) => (
            <button key={w} type="button" role="radio" aria-checked={m.showing === w} className={m.showing === w ? 'on' : ''} onClick={() => void mood().then((x) => x.showMood(w))}>
              {w === 'before' ? 'Before' : 'After'}
            </button>
          ))}
        </div>
      </div>
      {r.summary && <p className="note ai-bar-note">{r.summary}</p>}
      <div className="ai-bar-actions">
        <button className="btn primary" onClick={() => void mood().then((x) => x.keepMood())}>
          Keep
        </button>
        <button className="btn" onClick={() => void mood().then((x) => x.cancelMood())}>
          Cancel
        </button>
      </div>
    </div>
  );
}
