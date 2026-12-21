// "Send to Claude": a picture of the floor with her marks on it, and a message that says what each
// comment is about. Nothing is sent anywhere by the app: she shares it into the Claude app (iPad,
// iPhone) or copies it and pastes it into her chat with Claude (Mac).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../../model/store';
import { downloadDataUrl, safeFileName } from '../../model/persistence';
import { useDialogEsc } from '../../ui/useDialogEsc';
import { copyPicture, copyText, dataUrlToBlob } from '../../report/picture';
import { buildMarkupText } from '../../report/markupText';
import { canvasApi } from '../canvasApi';
import { levelBounds } from '../view';
import { layoutName } from '../../model/layouts';
import { useMarkup } from './state';
import './markup.css';

/** The picture file and whether this device can hand it to another app (iPad, iPhone). */
function shareableFile(dataUrl: string, name: string): File | null {
  try {
    const f = new File([dataUrlToBlob(dataUrl)], name, { type: 'image/png' });
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] }) ? f : null;
  } catch {
    return null;
  }
}

function canCopyBoth(): boolean {
  const Item = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
  return !!Item && !!navigator.clipboard?.write;
}

export function SendDialog() {
  const open = useMarkup((s) => s.sendOpen);
  const setOpen = useMarkup((s) => s.setSendOpen);
  const project = useStore((s) => s.project);
  const levelId = useStore((s) => s.levelId);
  const level = project.levels.find((l) => l.id === levelId);
  const [picture, setPicture] = useState<string | null | undefined>(undefined);
  const [msg, setMsg] = useState('');
  const boxRef = useRef<HTMLTextAreaElement>(null);
  useDialogEsc(open, () => setOpen(false));

  // Built when the window opens, so it describes the plan as she sent it.
  const text = useMemo(() => (open && level ? buildMarkupText(project, level) : ''), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const fileName = `${safeFileName(project.name)}-${safeFileName(level?.name ?? 'plan')}-${safeFileName(level ? layoutName(level) : 'layout')}-markup.png`;

  useEffect(() => {
    if (!open || !level) return;
    setMsg('');
    setPicture(undefined);
    let dead = false;
    // A tall floor gets a tall picture, a wide one a wide picture.
    const b = levelBounds(level);
    const tall = !!b && b.max.y - b.min.y > (b.max.x - b.min.x) * 1.15;
    void canvasApi
      .renderLevelImage(level.id, { width: tall ? 1100 : 1600, height: tall ? 1500 : 1100, pixelRatio: 1, furniture: true, markup: true })
      .then((u) => !dead && setPicture(u))
      .catch(() => !dead && setPicture(null));
    return () => {
      dead = true;
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !level) return null;

  const file = picture ? shareableFile(picture, fileName) : null;
  const title = `${project.name}: ${level.name}, ${layoutName(level)}`;

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text, title });
      setOpen(false);
    } catch (e) {
      // Closing the share sheet is not a problem.
      if ((e as Error)?.name !== 'AbortError') setMsg('Sharing did not work. Use Copy picture and Copy text instead.');
    }
  };
  const doCopyPicture = async () => setMsg((await copyPicture(picture!)) ? 'Picture copied. Paste it into your chat with Claude.' : 'Your browser would not copy the picture. Use Download picture instead.');
  const doCopyText = async () => setMsg((await copyText(text, boxRef.current)) === 'copied' ? 'Text copied. Paste it into your chat with Claude.' : 'Press Ctrl/⌘ C to copy the selected text.');
  const doCopyBoth = async () => {
    try {
      const Item = (window as unknown as { ClipboardItem: typeof ClipboardItem }).ClipboardItem;
      await navigator.clipboard.write([new Item({ 'image/png': dataUrlToBlob(picture!), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      setMsg('Picture and text copied. Paste them into your chat with Claude.');
    } catch {
      setMsg('Your browser would not copy both at once. Copy the picture and the text one at a time.');
    }
  };

  return (
    <div className="modal-backdrop fixed">
      <div className="modal report" role="dialog" aria-label="Send to Claude" aria-modal="true" data-testid="send-dialog">
        <div className="row">
          <h2>Send to Claude</h2>
          <button type="button" className="btn" title="Close (Esc)" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <p className="note">Paste both the picture and the text into your chat with Claude. Nothing is sent from here.</p>
        {picture === undefined && <p className="note">Making the picture…</p>}
        {picture === null && <p className="note">A picture is not available right now. You can still copy the text.</p>}
        {picture && <img className="send-picture" src={picture} alt="The floor plan with your marks" data-testid="send-picture" />}
        <div className="send-actions">
          {file && (
            <button type="button" className="btn primary" onClick={share} data-testid="send-share">
              Share to the Claude app…
            </button>
          )}
          {picture && (
            <button type="button" className="btn" onClick={doCopyPicture} data-testid="send-copy-picture">
              Copy picture
            </button>
          )}
          <button type="button" className="btn" onClick={doCopyText} data-testid="send-copy-text">
            Copy text
          </button>
          {picture && canCopyBoth() && (
            <button type="button" className="btn" onClick={doCopyBoth} data-testid="send-copy-both">
              Copy both
            </button>
          )}
          {picture && (
            <button type="button" className="btn" onClick={() => downloadDataUrl(picture, fileName)} data-testid="send-download">
              Download picture
            </button>
          )}
        </div>
        {msg && (
          <p className="note" role="status">
            {msg}
          </p>
        )}
        <textarea ref={boxRef} className="text-field area send-text" readOnly value={text} aria-label="Message for Claude" data-testid="send-text" onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()} />
      </div>
    </div>
  );
}
