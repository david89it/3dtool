import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../model/store';
import { markTourSeen } from '../model/persistence';
import { useClaude } from '../advice/claudeStatus';
import { nextStep, snapOf, TOUR_STEPS, type TourSnap } from '../tour/steps';
import './tour.css';

const getSnap = (): TourSnap => snapOf(useStore.getState(), useStore.getState().adviceKeySaved);

function useTargetRect(selectors: string[] | undefined, tick: number) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!selectors) return;
    const update = () => {
      const el = selectors.map((q) => document.querySelector(q)).find((e) => !!e);
      setRect(el ? el.getBoundingClientRect() : null);
    };
    update();
    // Panels can mount a moment after the mode switch or a selection.
    const timer = window.setTimeout(update, 150);
    window.addEventListener('resize', update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectors?.join('|'), tick]);
  return rect;
}

/** Closes the tour and remembers it was seen (finished or skipped). */
export function closeTour() {
  useStore.getState().setTourStep(null);
  void markTourSeen();
}

/**
 * First-run tour. Each card asks her to do one thing and moves on by itself when she has.
 * It never blocks the plan, can be skipped at any time, and restarts from Menu > Help.
 */
export function Tour() {
  const step = useStore((s) => s.tourStep);
  const selection = useStore((s) => s.selection);
  const claude = useClaude();
  const def = step === null ? undefined : TOUR_STEPS[step];
  const from = useRef<TourSnap | null>(null);
  const [done, setDone] = useState(false);
  const rect = useTargetRect(def?.target, (step ?? 0) * 10 + (selection ? 1 : 0) + (done ? 2 : 0));

  const advance = useCallback(() => {
    const cur = useStore.getState().tourStep;
    if (cur === null) return;
    const next = nextStep(cur, getSnap());
    if (next === null) closeTour();
    else useStore.getState().setTourStep(next);
  }, []);

  // Arriving at a step: skip it if it is already true, otherwise switch mode and remember where she started.
  useEffect(() => {
    setDone(false);
    from.current = null;
    if (step === null || !def) return;
    if (def.skip?.(getSnap())) {
      advance();
      return;
    }
    if (def.mode && useStore.getState().mode !== def.mode) useStore.getState().setMode(def.mode);
    from.current = getSnap();
  }, [step, def, advance]);

  // Watching for her to do it.
  useEffect(() => {
    if (!def) return;
    const check = () => {
      if (from.current && def.done(getSnap(), from.current)) setDone(true);
    };
    check();
    return useStore.subscribe(check);
  }, [def]);

  // A short "Nice." before the next card.
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(advance, 900);
    return () => window.clearTimeout(t);
  }, [done, advance]);

  if (step === null || !def) return null;

  const small = !!rect && rect.width < window.innerWidth * 0.6;
  const beside = small && !def.corner;
  const W = 340;
  const roomRight = beside && window.innerWidth - rect!.right > W + 24;
  const style: React.CSSProperties = beside
    ? {
        width: W,
        left: roomRight ? rect!.right + 16 : Math.max(16, Math.min(rect!.left, window.innerWidth - W - 16)),
        top: roomRight ? Math.max(76, Math.min(rect!.top, window.innerHeight - 300)) : Math.min(rect!.bottom + 12, window.innerHeight - 300),
      }
    : { width: W, left: 16, bottom: 16 };

  return (
    <div className="tour-layer" aria-live="polite">
      {small && rect && (
        <div className="tour-ring" style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }} />
      )}
      <div className={done ? 'tour-card done' : 'tour-card'} role="dialog" aria-label="Quick tour" style={style} data-testid="tour" data-step={def.id}>
        <div className="tour-progress" aria-hidden>
          {TOUR_STEPS.map((_, i) => (
            <span key={i} className={i === step ? 'dot on' : i < step ? 'dot past' : 'dot'} />
          ))}
        </div>
        <h2>{def.title}</h2>
        <p>{def.body}</p>
        {def.optional ? (
          done || claude.connected ? (
            <p className="tour-ask ok">Connected. Claude is ready.</p>
          ) : null
        ) : (
          <p className={done ? 'tour-ask ok' : 'tour-ask'} data-testid="tour-ask">
            {done ? 'Nice.' : def.ask}
          </p>
        )}
        <div className="modal-actions">
          <button title="Close the tour. It stays in the Menu under Help" className="btn" onClick={closeTour}>
            Skip tour
          </button>
          {def.optional ? (
            <>
              <button className="btn" onClick={closeTour}>
                Not now
              </button>
              <button className="btn primary" onClick={() => useStore.getState().setSettingsOpen(true)} title="Add your Claude key in Settings">
                Connect Claude
              </button>
            </>
          ) : (
            <button className="btn" title="Move on without doing this one" onClick={advance}>
              Skip this step
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
