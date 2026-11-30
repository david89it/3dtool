// Moodboard to finishes: send the photo to Claude, apply the scheme to the plan as ONE undo step and
// show it as a preview with before / after, Keep and Cancel. Loaded only when she asks.

import { useStore, currentLevel } from '../model/store';
import { makeScheme } from '../model/finishSchemes';
import { uid } from '../model/ids';
import type { Level } from '../model/types';
import { askClaudeJson, type ClaudeClient } from './claudeClient';
import { useAiUi, type MoodPicture } from './aiUi';
import { applyMood, moodSchema, moodSystem, moodTargets, parseMood, type MoodResult } from './moodModel';
import { lastEntry, undoToast } from './undoToast';
import { finishName } from '../ui/PaintGrid';

/** Tests set this to a mock client; normally the real one is built from her saved key. */
export const moodTestHooks: { client?: ClaudeClient } = {};

function describeRooms(level: Level, roomId: string | null): string {
  const rooms = roomId ? level.rooms.filter((r) => r.id === roomId) : level.rooms;
  return rooms
    .map((r) => `${r.name || 'Room'} (floor ${finishName(r.floorFinish) || 'default'}, walls ${finishName(r.wallFinish) || 'default'})`)
    .join('; ');
}

/** Ask Claude about the photo for one room (or the whole floor when roomId is null) and show the scheme as a preview. */
export async function startMood(picture: MoodPicture, roomId: string | null, note = ''): Promise<void> {
  const s = useStore.getState();
  const level = currentLevel();
  if (!level) throw new Error('There is no floor to colour.');
  const room = roomId ? level.rooms.find((r) => r.id === roomId) : undefined;
  if (roomId && !room) throw new Error('That room is not on this floor any more.');
  const scopeLabel = room ? room.name || 'this room' : `all of ${level.name}`;
  const text = `Inspiration photo for: ${scopeLabel}.\nThe rooms are now: ${describeRooms(level, roomId)}.${note.trim() ? `\nThe person adds: ${note.trim().slice(0, 300)}` : ''}`;
  const raw = await askClaudeJson(
    {
      tier: 'fast',
      system: moodSystem(),
      content: [{ type: 'image', source: { type: 'base64', media_type: picture.mime, data: picture.b64 } }, { type: 'text', text }],
      schema: moodSchema(),
      maxTokens: 2500,
    },
    moodTestHooks.client,
  );
  const mood = parseMood(raw);
  const targets = moodTargets(level, s.project, roomId);
  if (targets.roomIds.length === 0) throw new Error('There are no rooms to colour on this floor.');
  const levelId = s.levelId;
  const prev = lastEntry();
  s.commit(`Finishes from a photo: ${mood.name}`, (draft) => {
    const L = draft.levels.find((l) => l.id === levelId);
    if (!L) return;
    applyMood(L as Level, mood, targets);
    (draft.schemes ??= []).push(makeScheme(L as Level, `Photo: ${mood.name}`));
    (draft.moodboards ??= []).push({ id: uid('mood'), name: mood.name, thumb: picture.thumb, palette: mood.palette.map((p) => ({ ...p })), at: Date.now() });
  });
  const entry = lastEntry();
  if (!entry || entry === prev) throw new Error('Those colours were already on the plan. Try a different photo.');
  useAiUi.getState().setMood({ levelId, roomIds: targets.roomIds, entry, result: mood, scopeLabel, showing: 'after', thumb: picture.thumb });
}

/** Switch the plan between the old look and the scheme. Returns false when the history has moved on. */
export function showMood(which: 'before' | 'after'): boolean {
  const m = useAiUi.getState().mood;
  if (!m) return false;
  const st = useStore.getState();
  if (m.showing === which) return true;
  if (which === 'before' && st.past.at(-1) === m.entry) st.undo();
  else if (which === 'after' && st.future.at(-1) === m.entry) st.redo();
  else return false;
  useAiUi.getState().patchMood({ showing: which });
  return true;
}

export function keepMood(): void {
  const m = useAiUi.getState().mood;
  if (!m) return;
  if (!showMood('after')) {
    useAiUi.getState().setMood(null);
    return;
  }
  useAiUi.getState().setMood(null);
  undoToast(`Applied “${m.result.name}” to ${m.scopeLabel}`, m.entry);
}

export function cancelMood(): void {
  const m = useAiUi.getState().mood;
  if (!m) return;
  showMood('before');
  // Forget the undone step so Redo does not bring the scheme back by accident.
  useStore.setState({ future: useStore.getState().future.filter((e) => e !== m.entry) });
  useAiUi.getState().setMood(null);
}

export type { MoodResult };
