// The strip of markup tools over the plan: pen, comment, eraser, colours, width, clear, send.
import { useState } from 'react';
import { useStore } from '../../model/store';
import { useLevel } from '../../model/store';
import { clearMarkup, hasMarkup, MARKUP_COLORS } from '../../model/markup';
import { useMarkup, type MarkupTool } from './state';
import { IconPen } from '../../ui/icons';
import './markup.css';

const TOOLS: { id: MarkupTool; label: string; hint: string }[] = [
  { id: 'pen', label: 'Draw', hint: 'Draw on the plan with a finger, the mouse or Apple Pencil' },
  { id: 'comment', label: 'Comment', hint: 'Tap the plan to drop a numbered pin and write a comment' },
  { id: 'eraser', label: 'Eraser', hint: 'Tap a drawn mark to remove it' },
];

export function MarkupToolbar() {
  const ui = useMarkup();
  const level = useLevel();
  const [confirmClear, setConfirmClear] = useState(false);
  const any = hasMarkup(level);
  return (
    <div className="markup-toolbar" role="toolbar" aria-label="Markup tools" data-testid="markup-toolbar" onPointerDown={(e) => e.stopPropagation()}>
      <div className="mt-group">
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className={ui.tool === t.id ? 'btn on' : 'btn'} aria-pressed={ui.tool === t.id} title={t.hint} onClick={() => ui.setTool(t.id)} data-testid={`markup-tool-${t.id}`}>
            {t.id === 'pen' && <IconPen />}
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      {ui.tool !== 'eraser' && (
        <div className="mt-group">
          {MARKUP_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={ui.color === c.value ? 'mt-dot on' : 'mt-dot'}
              style={{ background: c.value }}
              aria-label={c.label}
              aria-pressed={ui.color === c.value}
              title={c.label}
              onClick={() => ui.setColor(c.value)}
            />
          ))}
          {ui.tool === 'pen' && (
            <button type="button" className="btn" aria-pressed={ui.thick} title="Switch between a thin and a thick pen" onClick={() => ui.setThick(!ui.thick)}>
              {ui.thick ? 'Thick' : 'Thin'}
            </button>
          )}
        </div>
      )}
      <div className="mt-group">
        {confirmClear ? (
          <>
            <span className="mt-ask">Clear all marks on this layout?</span>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                useStore.getState().editLevel('Clear markup', (L) => clearMarkup(L));
                setConfirmClear(false);
              }}
              data-testid="markup-clear-yes"
            >
              Clear
            </button>
            <button type="button" className="btn" onClick={() => setConfirmClear(false)}>
              Keep
            </button>
          </>
        ) : (
          <button type="button" className="btn" disabled={!any} onClick={() => setConfirmClear(true)} data-testid="markup-clear">
            Clear markup on this layout
          </button>
        )}
      </div>
      <div className="mt-group">
        <button type="button" className="btn primary" disabled={!any} title="Make a picture and a message to give to Claude" onClick={() => ui.setSendOpen(true)} data-testid="markup-send">
          Send to Claude
        </button>
        <button type="button" className="btn" onClick={() => ui.setActive(false)} title="Leave markup (Esc)" data-testid="markup-exit">
          Close markup
        </button>
      </div>
    </div>
  );
}
