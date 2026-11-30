import { useState } from 'react';
import { useLevel, useStore } from '../../model/store';
import type { RuleFact } from '../../advice/claudeAdvice';
import { loadApiKey } from '../../advice/keyStore';
import { useLevelIssues } from '../useIssues';
import { renderAdvice } from '../advice';

/** Optional written advice from Claude for this floor, at the foot of the Checks panel. */
export function AskClaude() {
  const level = useLevel();
  const project = useStore((s) => s.project);
  const enabled = useStore((s) => s.adviceEnabled);
  const keySaved = useStore((s) => s.adviceKeySaved);
  const issues = useLevelIssues();
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<{ html: string; model: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    if (!level) return;
    setBusy(true);
    setError(null);
    try {
      const key = await loadApiKey();
      if (!key) throw new Error('No API key saved. Add one in Settings.');
      const facts: RuleFact[] = issues.map((i) => ({ severity: i.severity, roomName: i.roomName, message: i.message }));
      const { askForAdvice } = await import('../../advice/claudeAdvice');
      const r = await askForAdvice(key, level, project, facts, question);
      setAnswer({ html: renderAdvice(r.text), model: r.servedBy });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!enabled || !keySaved) {
    return (
      <section className="checks-section" aria-label="Ask Claude">
        <h3>Ask Claude</h3>
        <p className="note">Connect Claude in Settings to get written suggestions for this floor. The checks above work without it.</p>
        <button title="Open Settings to connect Claude" className="btn" onClick={() => useStore.getState().setSettingsOpen(true)}>
          Connect Claude
        </button>
      </section>
    );
  }
  return (
    <section className="checks-section" aria-label="Ask Claude">
      <h3>Ask Claude for advice</h3>
      <p className="note">Sends this floor and the problems above to Claude. The measurements are given as facts.</p>
      <label className="field column">
        <span className="field-label">Your question (optional)</span>
        <textarea
          className="text-field area"
          aria-label="Your question"
          value={question}
          placeholder="e.g. Where should the dining table go once the kitchen wall is open?"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </label>
      <button className="btn primary wide" disabled={busy} onClick={() => void ask()}>
        {busy ? 'Asking Claude…' : 'Ask for advice'}
      </button>
      {error && <p className="error">{error}</p>}
      {answer && (
        <div className="advice-answer" data-testid="advice-answer">
          <div dangerouslySetInnerHTML={{ __html: answer.html }} />
          <p className="note">Answered by {answer.model}. Suggestions, not measurements: check them against the plan.</p>
        </div>
      )}
    </section>
  );
}
