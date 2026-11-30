import { useEffect, useRef, useState } from 'react';
import { useStore, useLevel } from '../model/store';
import { useDialogEsc } from '../ui/useDialogEsc';
import { useAiUi } from './aiUi';
import { pictureFrom, preparePicture } from './moodImage';

/** "Colours from a photo": drop, paste or choose an inspiration photo, pick where it applies, and ask Claude. */
export function MoodDialog() {
  const open = useAiUi((s) => s.moodOpen);
  if (!open) return null;
  return <Body />;
}

function Body() {
  const picture = useAiUi((s) => s.moodPicture);
  const level = useLevel();
  const selection = useStore((s) => s.selection);
  const selectedRoom = selection?.kind === 'room' ? level?.rooms.find((r) => r.id === selection.id) : undefined;
  const [scope, setScope] = useState<'room' | 'floor'>(selectedRoom ? 'room' : 'floor');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const close = () => {
    useAiUi.getState().setMoodOpen(false);
    useAiUi.getState().setMoodPicture(null);
  };
  useDialogEsc(true, close);

  const take = async (file: Blob | undefined) => {
    if (!file) return;
    setError('');
    try {
      useAiUi.getState().setMoodPicture(await preparePicture(file));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = pictureFrom(e.clipboardData);
      if (f) {
        e.preventDefault();
        void take(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const go = async () => {
    if (!picture) return;
    setBusy(true);
    setError('');
    try {
      const { startMood } = await import('./moodRequest');
      await startMood(picture, scope === 'room' && selectedRoom ? selectedRoom.id : null, note);
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop fixed" onPointerDown={close}>
      <div className="modal mood-dialog" role="dialog" aria-label="Colours from a photo" onPointerDown={(e) => e.stopPropagation()}>
        <div className="row">
          <h2>Colours from a photo</h2>
          <button className="btn" onClick={close} aria-label="Close">
            Close
          </button>
        </div>
        <div
          className={picture ? 'mood-drop has-picture' : 'mood-drop'}
          data-testid="mood-drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void take(pictureFrom(e.dataTransfer));
          }}
        >
          {picture ? (
            <img src={picture.thumb} alt="Your inspiration photo" className="mood-preview" />
          ) : (
            <p>Drop an inspiration photo here, paste one (Ctrl/⌘ V), or choose a file.</p>
          )}
          <button className="btn" onClick={() => fileRef.current?.click()}>
            {picture ? 'Use a different photo' : 'Choose a photo…'}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Inspiration photo" onChange={(e) => void take(e.target.files?.[0])} />
        </div>
        <div className="segmented" role="radiogroup" aria-label="Where to use it">
          <button type="button" role="radio" aria-checked={scope === 'room'} className={scope === 'room' ? 'on' : ''} disabled={!selectedRoom} onClick={() => setScope('room')}>
            {selectedRoom ? selectedRoom.name || 'This room' : 'Select a room first'}
          </button>
          <button type="button" role="radio" aria-checked={scope === 'floor'} className={scope === 'floor' ? 'on' : ''} onClick={() => setScope('floor')}>
            All of {level?.name ?? 'this floor'}
          </button>
        </div>
        <input
          className="text-field"
          aria-label="Anything to add (optional)"
          placeholder="Anything to add? e.g. keep the floor as it is"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button className="btn primary" disabled={!picture || busy} onClick={() => void go()}>
            {busy ? 'Asking Claude…' : 'Suggest colours'}
          </button>
        </div>
        <p className="note">The photo is sent to Claude to read its colours. Only a small thumbnail is kept in your plan. You can compare before and after, then keep or cancel.</p>
      </div>
    </div>
  );
}
