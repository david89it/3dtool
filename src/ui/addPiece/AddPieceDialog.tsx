import { useEffect, useState } from 'react';
import type { CatalogueItem } from '../../model/types';
import { useStore } from '../../model/store';
import { CONNECT_CLAUDE_READ, useClaude } from '../../advice/claudeStatus';
import { loadApiKey } from '../../advice/keyStore';
import { buildAiItem, type ItemDescription } from '../../advice/describeModel';
import { FETCH_FAILED, NOTHING_TO_READ, PINTEREST_MESSAGE, detectInput, stageLabel, storedSource, type PieceInput } from '../../advice/pieceInput';
import type { PiecePhoto } from '../../advice/pieceImage';
import { useDialogEsc } from '../useDialogEsc';
import { ManualForm } from './ManualForm';
import { PieceInputBox } from './PieceInputBox';
import { PieceResult } from './PieceResult';
import './addPiece.css';

type Phase = { k: 'input' } | { k: 'loading'; kind: PieceInput['kind'] } | { k: 'result'; desc: ItemDescription; input: PieceInput };

/** Put a new piece in "Your items", and (when asked) start placing it on the plan. */
function addToMine(item: CatalogueItem, place: boolean) {
  const s = useStore.getState();
  s.commit(`Add “${item.name}”`, (draft) => {
    draft.catalogueOverrides.push(item);
  });
  if (place) s.armItem(item.id);
  else s.toast(`“${item.name}” added. Find it under Your items.`);
}

/** "＋ Add your own piece": one box for a link, a photo or a few words; or the sizes typed by hand. */
export function AddPieceDialog({ onClose }: { onClose: () => void }) {
  const claude = useClaude();
  const enabled = useStore((s) => s.adviceEnabled);
  const ai = claude.connected && enabled;
  // Without a key the sizes form is all there is; with one it is her choice (and follows a key saved meanwhile).
  const [chosen, setChosen] = useState<boolean | null>(null);
  const manual = chosen ?? !ai;
  const setManual = (v: boolean) => setChosen(v);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<PiecePhoto | null>(null);
  const [phase, setPhase] = useState<Phase>({ k: 'input' });
  const [error, setError] = useState<{ message: string; nudge: boolean } | null>(null);
  const [measuring, setMeasuring] = useState(false);
  useDialogEsc(true, onClose);

  useEffect(() => {
    if (phase.k !== 'loading') return;
    setMeasuring(false);
    const t = setTimeout(() => setMeasuring(true), 3500);
    return () => clearTimeout(t);
  }, [phase.k]);

  const go = async () => {
    const input = detectInput(text, !!photo);
    if (input.kind === 'empty') return setError({ message: NOTHING_TO_READ, nudge: false });
    if (input.kind === 'pinterest') return setError({ message: PINTEREST_MESSAGE, nudge: true });
    setError(null);
    setPhase({ k: 'loading', kind: input.kind });
    try {
      const key = await loadApiKey();
      if (!key) throw new Error('No API key saved. Add one in Settings.');
      const { describeItem } = await import('../../advice/describeItem');
      const desc = await describeItem(key, {
        text: input.text,
        ...(photo ? { photo } : {}),
        ...(input.url ? (input.kind === 'image' ? { imageUrl: input.url } : { pageUrl: input.url }) : {}),
      });
      setPhase({ k: 'result', desc, input });
    } catch (e) {
      const message = (e as Error).message;
      setError({ message, nudge: message === FETCH_FAILED });
      setPhase({ k: 'input' });
    }
  };

  const finish = (item: CatalogueItem, place: boolean) => {
    addToMine(item, place);
    onClose();
  };

  return (
    <div className="modal-backdrop fixed" onPointerDown={(e) => e.stopPropagation()}>
      <div className="modal add-piece" role="dialog" aria-label="Add your own piece" onKeyDown={(e) => e.stopPropagation()}>
        <h2>Add your own piece</h2>
        {!ai && (
          <button type="button" className="link-btn" data-testid="connect-hint" title="Opens Settings, where you add your Claude key" onClick={() => useStore.getState().setSettingsOpen(true)}>
            {CONNECT_CLAUDE_READ}
          </button>
        )}
        {manual ? (
          <>
            <ManualForm initialName={phase.k === 'input' ? detectInput(text, false).text : ''} onAdd={finish} onCancel={onClose} />
            {ai && (
              <button type="button" className="link-btn" onClick={() => setManual(false)}>
                Use a link or photo instead
              </button>
            )}
          </>
        ) : phase.k === 'result' ? (
          <PieceResult
            onCancel={onClose}
            desc={phase.desc}
            source={{ text: phase.input.text, ...(phase.input.url ? { url: phase.input.url } : {}), kind: phase.input.kind }}
            onChange={(desc) => setPhase({ ...phase, desc })}
            onAdd={(place) => finish(buildAiItem(phase.desc, storedSource(phase.input.kind, phase.input.text, phase.input.url)), place)}
          />
        ) : (
          <>
            <PieceInputBox
              text={text}
              photo={photo}
              busy={phase.k === 'loading'}
              nudgePhoto={!!error?.nudge}
              error={error?.message ?? null}
              onText={(t) => {
                setText(t);
                setError(null);
              }}
              onPhoto={(p) => {
                setPhoto(p);
                setError(null);
              }}
              onError={(message) => setError({ message, nudge: false })}
              onGo={() => void go()}
              onManual={() => setManual(true)}
            />
            {phase.k === 'loading' && (
              <p className="note" role="status" data-testid="piece-stage">
                {measuring ? 'Measuring…' : stageLabel(phase.kind)}
              </p>
            )}
          </>
        )}
        {!manual && phase.k !== 'result' && (
          <div className="modal-actions">
            <button title="Close without adding (Esc)" type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
