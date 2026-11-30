// Plugs the AI features into the Ask bar (src/ui/askBar.ts). Called once at start-up. Light on purpose:
// the Claude code (and the SDK) loads only when she picks an entry. Without a key the entries still show,
// saying "Connect Claude to use this", and open Settings.

import { useStore } from '../model/store';
import { registerAskExtension } from '../ui/askBar';
import { useAiUi } from './aiUi';
import { claudeConnected, CONNECT_HINT, openConnectClaude } from './connect';

const MIN_WORDS_CHARS = 4;

function furnishThisRoom(): void {
  if (!claudeConnected()) return openConnectClaude();
  const s = useStore.getState();
  const level = s.project.levels.find((l) => l.id === s.levelId);
  const id = s.selection?.kind === 'room' ? s.selection.id : level?.rooms.length === 1 ? level.rooms[0].id : undefined;
  if (!id) {
    s.toast('Click the floor of a room first, then ask again.');
    return;
  }
  if (s.mode !== 'furnish') s.setMode('furnish');
  useStore.getState().select({ kind: 'room', id });
  useAiUi.getState().askFurnishFocus();
}

export function registerAiAskBar(): () => void {
  return registerAskExtension({
    id: 'ai',
    commands: () => {
      const detail = claudeConnected() ? undefined : CONNECT_HINT;
      return [
        {
          id: 'cmd:ai-furnish',
          label: 'Furnish this room…',
          detail,
          keywords: ['arrange', 'layout', 'ai', 'claude', 'decorate', 'fill'],
          run: furnishThisRoom,
        },
        {
          id: 'cmd:ai-photo',
          label: 'Use a photo for colours and finishes…',
          detail,
          keywords: ['moodboard', 'inspiration', 'palette', 'use this photo', 'ai', 'claude', 'paint'],
          run: () => (claudeConnected() ? useAiUi.getState().setMoodOpen(true) : openConnectClaude()),
        },
      ];
    },
    freeText: (q) => {
      if (q.length < MIN_WORDS_CHARS) return null;
      const label = `Ask Claude: “${q}”`;
      if (!claudeConnected()) return { label, detail: CONNECT_HINT, run: openConnectClaude };
      return {
        label,
        detail: 'Paint, move, add or furnish',
        run: async () => {
          const { runAsk } = await import('./commandRun');
          await runAsk(q);
        },
      };
    },
  });
}
