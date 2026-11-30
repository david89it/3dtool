import { useRef, useState } from 'react';
import { guidance, detectInput } from '../../advice/pieceInput';
import { imageFrom, preparePhoto, type PiecePhoto } from '../../advice/pieceImage';

interface Props {
  text: string;
  photo: PiecePhoto | null;
  busy: boolean;
  /** Highlight "Choose photo" (the shop could not be read). */
  nudgePhoto: boolean;
  /** A plain-words problem, shown in place of the guidance line. */
  error: string | null;
  onText: (t: string) => void;
  onPhoto: (p: PiecePhoto | null) => void;
  onError: (message: string) => void;
  onGo: () => void;
  onManual: () => void;
}

/** The one smart box: a link, a photo, or a few words. Drop, paste or choose a picture. */
export function PieceInputBox({ text, photo, busy, nudgePhoto, error, onText, onPhoto, onError, onGo, onManual }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = async (file: File | undefined) => {
    if (!file) return;
    try {
      onPhoto(await preparePhoto(file));
    } catch (e) {
      onError((e as Error).message);
    }
  };

  return (
    <div
      className={over ? 'piece-box over' : 'piece-box'}
      data-testid="piece-box"
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation(); // the Furnish-wide photo drop must not also open "Colours from a photo"
        setOver(false);
        void take(imageFrom(e.dataTransfer));
      }}
      onPaste={(e) => {
        const f = imageFrom(e.clipboardData);
        if (f) {
          e.preventDefault();
          void take(f);
        }
        e.stopPropagation();
      }}
    >
      <textarea
        className="text-field piece-text"
        aria-label="Your piece"
        rows={3}
        autoFocus
        placeholder="Paste a product link, drop a photo, or describe it"
        value={text}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onGo();
          }
        }}
      />
      {photo && (
        <div className="piece-photo" data-testid="piece-photo">
          <img src={photo.thumb} alt="Your photo" width={48} height={48} />
          <span className="note">Photo ready. Add a few words if you like, such as “but 80 cm wide”.</span>
          <button type="button" className="remove-custom" aria-label="Remove the photo" onClick={() => onPhoto(null)}>
            ×
          </button>
        </div>
      )}
      {error ? (
        <p className="piece-error" role="alert" data-testid="piece-error">
          {error}
        </p>
      ) : (
        <p className="note piece-guidance" data-testid="piece-guidance">
          {guidance(detectInput(text, !!photo))}
        </p>
      )}
      <div className="piece-row">
        <button type="button" className={nudgePhoto ? 'btn primary' : 'btn'} onClick={() => fileRef.current?.click()}>
          {photo ? 'Choose another photo' : 'Choose photo'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Photo file" data-testid="piece-file" onChange={(e) => {
            const el = e.target;
            void take(el.files?.[0]).then(() => (el.value = ''));
          }} />
        <button type="button" className={nudgePhoto ? 'btn' : 'btn primary'} disabled={busy} onClick={onGo}>
          {busy ? 'Reading…' : 'Find it'}
        </button>
      </div>
      <button type="button" className="link-btn" onClick={onManual}>
        Enter sizes myself
      </button>
    </div>
  );
}
