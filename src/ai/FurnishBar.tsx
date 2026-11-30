import { useEffect } from 'react';
import { useStore } from '../model/store';
import { useAiUi } from './aiUi';

const furnish = () => import('./furnishRoom');

/** Over the plan while a furnishing preview is showing: which layout, and Keep all, Try another and Cancel. */
export function FurnishBar() {
  const f = useAiUi((s) => s.furnish);
  const levelId = useStore((s) => s.levelId);
  const mode = useStore((s) => s.mode);
  const stale = !!f && (f.levelId !== levelId || mode === '3d');

  useEffect(() => {
    if (stale) useAiUi.getState().setFurnish(null);
  }, [stale]);

  const showing = !!f;
  useEffect(() => {
    if (!showing) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === 'Escape' && !e.defaultPrevented && !(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'))) useAiUi.getState().setFurnish(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showing]);

  if (!f || stale) return null;
  const option = f.options[f.index];
  const n = option.items.length;
  return (
    <div className="ai-bar" role="group" aria-label="Furnishing preview" data-testid="furnish-bar">
      <div className="ai-bar-main">
        <div className="ai-bar-text">
          <strong>
            {f.roomName}: {option.name}
          </strong>
          <span className="muted" data-testid="furnish-count">
            {n} piece{n === 1 ? '' : 's'}
            {option.dropped.length > 0 && ` · ${option.dropped.length} left out (${option.dropped.map((d) => `${d.name}: ${d.reason}`).join('; ')})`}
            {option.nudged > 0 && ` · ${option.nudged} nudged to fit`}
          </span>
        </div>
        {f.options.length > 1 && (
          <div className="segmented" role="radiogroup" aria-label="Layout">
            {f.options.map((o, i) => (
              <button key={i} type="button" role="radio" aria-checked={i === f.index} className={i === f.index ? 'on' : ''} title={o.name} onClick={() => useAiUi.getState().patchFurnish({ index: i })}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
      {f.summary && <p className="note ai-bar-note">{f.summary}</p>}
      {f.error && (
        <p className="error" role="alert">
          {f.error}
        </p>
      )}
      <div className="ai-bar-actions">
        <button className="btn primary" disabled={f.loading} onClick={() => void furnish().then((m) => m.keepFurnish())}>
          {f.kind === 'starter' ? 'Use this' : 'Keep all'}
        </button>
        {f.kind !== 'starter' && (
          <button className="btn" disabled={f.loading} onClick={() => void furnish().then((m) => m.tryAnother())}>
            {f.loading ? 'Asking Claude…' : 'Try another'}
          </button>
        )}
        <button className="btn" onClick={() => useAiUi.getState().setFurnish(null)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
