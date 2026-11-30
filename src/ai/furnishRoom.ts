// "Furnish this room": ask Claude for layouts, check them against the room, show the first as a ghost,
// and put it in the plan as ONE undo step when she keeps it. Loaded only when she asks.

import { useStore, currentLevel } from '../model/store';
import { findCatalogueItem } from '../catalogue/catalogue';
import { runRules } from '../rules/engine';
import { askClaudeJson, type ClaudeClient } from './claudeClient';
import { useAiUi } from './aiUi';
import { lastEntry, undoToast } from './undoToast';
import { buildRoomContext, furnishReference } from './roomContext';
import { checkLayout, FURNISH_SYSTEM, furnishSchema, parseFurnishAnswer, type CheckedLayout, type FurnishAnswer } from './furnishModel';

/** Tests set this to a mock client; normally the real one is built from her saved key. */
/**
 * Drop catalogue pieces that don't belong in this room (a sink in a bedroom), keeping the rest of each
 * layout. Unknown ids are left in, so the layout check reports them as dropped.
 */
export function onlyAllowed(answer: FurnishAnswer, known: Set<string>, allowed: Set<string>): FurnishAnswer {
  const keep = (id: string) => !known.has(id) || allowed.has(id);
  return { ...answer, layouts: answer.layouts.map((l) => ({ ...l, placements: l.placements.filter((p) => keep(p.catalogueId)) })) };
}

export const testHooks: { client?: ClaudeClient } = {};

async function requestLayouts(prompt: string, roomId: string, avoid: CheckedLayout[]): Promise<{ answer: FurnishAnswer; layouts: CheckedLayout[] }> {
  const s = useStore.getState();
  const level = currentLevel();
  if (!level) throw new Error('There is no floor to furnish.');
  const ctx = buildRoomContext(level, s.project, roomId, prompt);
  if (!ctx) throw new Error('That room has no closed outline yet. Close the walls round it first.');
  const note = avoid.length ? `\n\nGive 2 NEW layouts that are clearly different from these earlier ones: ${avoid.map((l) => l.name).join(', ')}.` : '';
  // The catalogue and rules go in a cached block, and the schema lists every catalogue id, so both
  // stay byte-identical between calls. Pieces that don't belong in this room are dropped below.
  const ref = furnishReference(s.project);
  const raw = await askClaudeJson(
    {
      system: FURNISH_SYSTEM,
      cachedReference: ref.text,
      content: [{ type: 'text', text: `${ctx.json}${note}` }],
      schema: furnishSchema(ref.ids),
      maxTokens: 6000,
    },
    testHooks.client,
  );
  const answer = onlyAllowed(parseFurnishAnswer(raw), new Set(ref.ids), new Set(ctx.ids));
  const find = (id: string) => findCatalogueItem(s.project, id);
  const layouts = answer.layouts.map((l) => checkLayout(level, s.project, roomId, l, find)).filter((l) => l.items.length > 0);
  if (layouts.length === 0) throw new Error('None of those layouts fit the room once checked against the walls and doors. Try a simpler request.');
  return { answer, layouts };
}

/** The room to furnish: the one named, else the selected room, else the only room on the floor. */
export function roomToFurnish(roomId?: string): { id: string; name: string } | undefined {
  const level = currentLevel();
  const sel = useStore.getState().selection;
  const id = roomId ?? (sel?.kind === 'room' ? sel.id : level?.rooms.length === 1 ? level.rooms[0].id : undefined);
  const room = level?.rooms.find((r) => r.id === id);
  return room ? { id: room.id, name: room.name || 'Room' } : undefined;
}

/** Ask for layouts for one room and show the first as a preview. Errors are shown on the preview or thrown when there is none yet. */
export async function startFurnish(prompt: string, roomId?: string): Promise<void> {
  const ui = useAiUi.getState();
  const room = roomToFurnish(roomId);
  if (!room) throw new Error('Choose a room first: click its floor on the plan.');
  const text = prompt.trim() || 'Furnish this room sensibly for how it is used.';
  ui.setFurnishBusy(true);
  try {
    const { answer, layouts } = await requestLayouts(text, room.id, []);
    useAiUi.getState().setFurnish({
      levelId: useStore.getState().levelId,
      roomId: room.id,
      roomName: room.name,
      prompt: text,
      summary: answer.summary,
      options: layouts,
      index: 0,
      loading: false,
    });
  } finally {
    useAiUi.getState().setFurnishBusy(false);
  }
}

/** The next layout; when all have been seen, ask Claude for new ones. */
export async function tryAnother(): Promise<void> {
  const f = useAiUi.getState().furnish;
  if (!f || f.loading) return;
  if (f.index + 1 < f.options.length) {
    useAiUi.getState().patchFurnish({ index: f.index + 1, error: undefined });
    return;
  }
  useAiUi.getState().patchFurnish({ loading: true, error: undefined });
  try {
    const { layouts } = await requestLayouts(f.prompt, f.roomId, f.options);
    const now = useAiUi.getState().furnish;
    if (!now) return; // she cancelled meanwhile
    useAiUi.getState().patchFurnish({ options: [...now.options, ...layouts], index: now.options.length, loading: false });
  } catch (e) {
    useAiUi.getState().patchFurnish({ loading: false, error: (e as Error).message });
  }
}

export function cancelFurnish(): void {
  useAiUi.getState().setFurnish(null);
}

/** Put the shown layout in the plan as one undo step. Re-checks it against the plan as it is now. */
export function keepFurnish(): void {
  const f = useAiUi.getState().furnish;
  const s = useStore.getState();
  const level = currentLevel();
  if (!f || !level || level.id !== f.levelId) return;
  const shown = f.options[f.index];
  const find = (id: string) => findCatalogueItem(s.project, id);
  const fresh = checkLayout(
    level,
    s.project,
    f.roomId,
    { name: shown.name, placements: shown.items.map((i) => ({ catalogueId: i.catalogueId, x: i.pos.x, y: i.pos.y, rotationDeg: i.rotationDeg, ...(i.tint ? { colorHex: i.tint } : {}) })) },
    find,
  );
  if (fresh.items.length === 0) {
    s.toast('Nothing from that layout fits any more. Try another.', 'warn');
    return;
  }
  const ids = new Set(fresh.items.map((i) => i.id));
  s.editLevel(f.kind === 'starter' ? 'Start this room' : `Furnish ${f.roomName}`, (L) => void L.items.push(...fresh.items));
  const entry = lastEntry();
  useAiUi.getState().setFurnish(null);
  const after = currentLevel();
  const worries = after ? runRules(after, useStore.getState().project).filter((i) => i.severity === 'error' && i.itemIds.some((x) => ids.has(x))).length : 0;
  const text = `Added ${fresh.items.length} piece${fresh.items.length === 1 ? '' : 's'} to ${f.roomName}${worries ? `. ${worries} spacing check${worries === 1 ? '' : 's'} to look at in Checks` : ''}`;
  undoToast(text, entry, worries ? 'warn' : 'info');
}
