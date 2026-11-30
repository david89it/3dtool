import { useEffect, useRef, useState } from 'react';
import { useAiUi } from './aiUi';
import { CONNECT_HINT, openConnectClaude, useClaudeConnected } from './connect';

/** In a room's details (Furnish & finish): a sentence furnishes the room, a photo colours it. */
export function FurnishRoomBox({ roomId, roomName }: { roomId: string; roomName: string }) {
  const connected = useClaudeConnected();
  const busy = useAiUi((s) => s.furnishBusy);
  const tick = useAiUi((s) => s.focusTick);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (tick > 0) ref.current?.focus();
  }, [tick]);

  if (!connected) {
    return (
      <div className="ai-box" data-testid="ai-room-box">
        <button type="button" className="btn wide" data-testid="furnish-hint" title={CONNECT_HINT} onClick={openConnectClaude}>
          Furnish this room with Claude…
        </button>
        <button type="button" className="btn wide" data-testid="mood-open" title={CONNECT_HINT} onClick={openConnectClaude}>
          Colours from a photo…
        </button>
        <p className="note">{CONNECT_HINT}</p>
      </div>
    );
  }
  const run = async () => {
    setError('');
    try {
      const { startFurnish } = await import('./furnishRoom');
      await startFurnish(text, roomId);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="ai-box" data-testid="ai-room-box">
      <label className="field column">
        <span className="field-label">Furnish {roomName || 'this room'}</span>
        <textarea
          ref={ref}
          className="text-field"
          rows={2}
          aria-label="Describe how to furnish this room"
          placeholder="Cosy reading corner and a dining table for 4"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void run();
            }
          }}
        />
      </label>
      <button className="btn primary wide" disabled={busy} onClick={() => void run()}>
        {busy ? 'Asking Claude…' : 'Furnish this room'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn wide" data-testid="mood-open" onClick={() => useAiUi.getState().setMoodOpen(true)}>
        Colours from a photo…
      </button>
    </div>
  );
}
