// The look-book: a magazine-style document of the flat, one spread per room. It reuses the print
// pack's full-screen page view, its print styles and its offscreen 3D renderer, so "Print or
// save as PDF" gives a clean document.

import { lazy, Suspense, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../model/store';
import { usePackModalBehaviour } from '../print/usePackState';
import '../print/print.css';
import './lookbook.css';
import { useLookbook } from './state';
import { buildLookbook } from './data';
import { useLookbookMedia } from './useLookbookMedia';
import { LookCover, RoomSpread } from './pages';

const Offscreen3D = lazy(() => import('../view3d/Offscreen3D').then((m) => ({ default: m.Offscreen3D })));

export function Lookbook() {
  const open = useLookbook((s) => s.open);
  if (!open) return null;
  return createPortal(<LookbookView />, document.body);
}

function LookbookView() {
  const setOpen = useLookbook((s) => s.setOpen);
  const [snap] = useState(() => {
    const s = useStore.getState();
    return {
      project: s.project,
      units: s.units,
      date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    };
  });
  const rooms = useMemo(() => buildLookbook(snap.project, snap.units), [snap]);
  const { media, done, total, finished } = useLookbookMedia(snap.project, rooms);
  usePackModalBehaviour(() => setOpen(false));

  const hero = rooms.map((r) => media[r.key]?.stills[0]).find((u) => !!u);
  return (
    <div className="print-root look-root" role="dialog" aria-label="Look-book" data-testid="lookbook-view">
      <div className="print-toolbar">
        <div>
          <strong>Look-book</strong>
          <span className="print-status" role="status" data-testid="lookbook-status">
            {rooms.length === 0
              ? 'There are no rooms to show yet. Draw a closed room first.'
              : finished
                ? 'Ready. In the print window, choose “Save as PDF” as the printer.'
                : `Taking pictures… ${done} of ${total}`}
          </span>
          {!finished && rooms.length > 0 && <progress className="look-progress" max={total} value={done} aria-label="Progress" />}
        </div>
        <div className="print-toolbar-actions">
          <button className="btn primary" disabled={!finished && rooms.length > 0} onClick={() => window.print()} data-testid="lookbook-print">
            Print or save as PDF
          </button>
          <button title="Close and go back to the plan (Esc)" className="btn" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
      </div>
      {rooms.length > 0 && (
        <Suspense fallback={null}>
          <Offscreen3D />
        </Suspense>
      )}
      <div className="print-pages">
        <LookCover name={snap.project.name} date={snap.date} hero={hero} rooms={rooms.length} />
        {rooms.map((r) => (
          <RoomSpread key={r.key} room={r} media={media[r.key]} />
        ))}
      </div>
    </div>
  );
}
