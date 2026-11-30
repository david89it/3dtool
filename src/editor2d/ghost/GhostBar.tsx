import { useEffect } from 'react';
import { useStore } from '../../model/store';
import { useGhostDrafts } from './ghostStore';
import './ghost.css';

/** "Use this" / "Cancel" for whatever ghost preview is showing. Esc cancels; so does changing floor or mode. */
export function GhostBar() {
  const req = useGhostDrafts((s) => s.req);
  const levelId = useStore((s) => s.levelId);
  const mode = useStore((s) => s.mode);

  useEffect(() => {
    if (!req) return;
    if (req.levelId !== levelId || mode === '3d') useGhostDrafts.getState().cancel();
  }, [req, levelId, mode]);

  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        useGhostDrafts.getState().cancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [req]);

  if (!req) return null;
  const n = req.items.length;
  return (
    <div className="ghost-bar" role="group" aria-label="Preview" data-testid="ghost-bar">
      <div className="ghost-text">
        <strong>{req.title}</strong>
        <span>{req.note ?? `${n} piece${n === 1 ? '' : 's'} shown on the plan. Nothing is added until you say so.`}</span>
      </div>
      <button className="btn" onClick={() => useGhostDrafts.getState().cancel()}>
        {req.cancelLabel ?? 'Cancel'}
      </button>
      <button className="btn primary" onClick={() => useGhostDrafts.getState().keep()} autoFocus>
        {req.keepLabel ?? 'Use this'}
      </button>
    </div>
  );
}
