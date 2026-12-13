// The bottom sheet: the room's three views, saving photos, and a note that editing is for a bigger screen.
// Collapsed by default so the 3D stays visible. Drag the handle down, or tap it, to close.

import { useRef, useState } from 'react';
import type { Vec2 } from '../../model/types';
import type { Still } from '../cameraViews';
import { ViewsPanel } from '../ViewsPanel';
import { downloadBlob, takePhoto } from '../Photo';
import { useSiteMeasure } from '../../sitemeasure/state';

export function PhoneSheet({
  roomName,
  poly,
  stills,
  thumbs,
  active,
  busy,
  note,
  floorName,
  onPick,
  onPhotos,
  onClose,
}: {
  roomName: string;
  poly: Vec2[];
  stills: Still[];
  thumbs: (string | null)[];
  active: number | null;
  busy: boolean;
  note: string;
  floorName: string;
  onPick: (i: number) => void;
  onPhotos: () => void;
  onClose: () => void;
}) {
  const start = useRef<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');

  const saveThis = async () => {
    setSaving(true);
    setSaved('');
    const blob = await takePhoto(1600, 0);
    if (blob) {
      downloadBlob(blob, `${floorName.replace(/[^\w-]+/g, '-').toLowerCase() || 'view'}.png`);
      setSaved('Saved. Check your downloads.');
    } else setSaved('Sorry, the photo could not be made on this device.');
    setSaving(false);
  };

  return (
    <section className="phone-sheet" aria-label="Views and photos" data-testid="phone-sheet">
      <button
        type="button"
        className="phone-handle"
        aria-label="Close views"
        data-testid="phone-handle"
        onClick={onClose}
        onPointerDown={(e) => {
          start.current = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (start.current !== null && e.clientY - start.current > 36) {
            start.current = null;
            onClose();
          }
        }}
        onPointerUp={() => (start.current = null)}
        onPointerCancel={() => (start.current = null)}
      >
        <span aria-hidden />
      </button>
      <div className="phone-sheet-body">
        <ViewsPanel roomName={roomName} poly={poly} stills={stills} thumbs={thumbs} active={active} busy={busy} note={note} onPick={onPick} onPhotos={onPhotos} />
        <button className="btn phone-save" disabled={saving} onClick={() => void saveThis()} data-testid="phone-save-photo">
          Save a photo of this view
        </button>
        {saved && (
          <p className="note" role="status">
            {saved}
          </p>
        )}
        <div className="phone-foot">
          <p>To edit, open this on an iPad or laptop.</p>
          <button type="button" className="phone-link" onClick={() => useSiteMeasure.getState().setOpen(true)}>
            Measure on site
          </button>
        </div>
      </div>
    </section>
  );
}
