// The small boxes that float over a pin: one to type the comment, one with what you can do to a pin.
import { useEffect, useRef, useState } from 'react';
import type { MarkupNote, Vec2 } from '../../model/types';
import type { View } from '../view';

function screenOf(view: View, at: Vec2): Vec2 {
  return { x: at.x * view.scale + view.x, y: at.y * view.scale + view.y };
}

export function NoteBox({ at, view, initial, number, onSave, onCancel }: { at: Vec2; view: View; initial: string; number?: number; onSave: (t: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial);
  const closed = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const s = screenOf(view, at);
  const finish = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    if (save) onSave(text);
    else onCancel();
  };
  return (
    <div
      className="markup-box"
      style={{ left: s.x, top: s.y + 20 }}
      onPointerDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-label="Write a comment"
      data-testid="markup-note-box"
    >
      <input
        ref={input}
        type="text"
        value={text}
        placeholder={number ? `Comment ${number}` : 'Write a comment'}
        aria-label="Comment"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') finish(true);
          else if (e.key === 'Escape') finish(false);
        }}
        onBlur={() => finish(true)}
      />
      <button type="button" className="btn primary" onMouseDown={(e) => e.preventDefault()} onClick={() => finish(true)}>
        Done
      </button>
    </div>
  );
}

export function PinMenu({ note, view, onEdit, onDone, onDelete, onClose }: { note: MarkupNote; view: View; onEdit: () => void; onDone: () => void; onDelete: () => void; onClose: () => void }) {
  const s = screenOf(view, note.at);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="markup-box pin-menu" style={{ left: s.x, top: s.y + 20 }} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label={`Comment ${note.n}`} data-testid="markup-pin-menu">
      <div className="pin-text">
        <b>{note.n}.</b> {note.text}
        {note.done && <span className="pin-done"> (done)</span>}
      </div>
      <div className="pin-actions">
        <button type="button" className="btn" onClick={onEdit}>
          Edit
        </button>
        <button type="button" className="btn" onClick={onDone}>
          {note.done ? 'Not done' : 'Mark done'}
        </button>
        <button type="button" className="btn" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
