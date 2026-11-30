// An Ask bar request: send it to Claude with the floor's rooms and pieces, check the actions it picks,
// apply the changes as ONE undo step and say what happened, with Undo. Loaded only when she asks.

import { useStore, currentLevel } from '../model/store';
import { askClaudeJson, type ClaudeClient } from './claudeClient';
import { buildCommandContext, COMMAND_SYSTEM, commandSchema, parseCommandAnswer, type Action } from './commandModel';
import { findRoom, planActions } from './commandApply';
import { lastEntry, undoToast } from './undoToast';
import { startFurnish } from './furnishRoom';
import { useAiUi } from './aiUi';

/** Tests set this to a mock client; normally the real one is built from her saved key. */
export const commandTestHooks: { client?: ClaudeClient } = {};

/** Switch modes, select rooms and start furnishing, in the order Claude gave them. */
async function runUi(actions: Action[], done: string[]): Promise<void> {
  const s = () => useStore.getState();
  for (const a of actions) {
    const level = currentLevel();
    if (!level) return;
    if (a.type === 'switchMode' && a.mode) {
      s().setMode(a.mode);
      done.push(`Switched to ${a.mode === 'plan' ? 'Plan' : a.mode === 'furnish' ? 'Furnish & finish' : '3D'}`);
    } else if (a.type === 'selectRoom') {
      const room = findRoom(level, a.room, undefined);
      if (room) {
        s().select({ kind: 'room', id: room.id });
        done.push(`Selected ${room.name || 'the room'}`);
      }
    } else if (a.type === 'furnishRoom') {
      const sel = s().selection;
      const room = findRoom(level, a.room, sel?.kind === 'room' ? sel.id : undefined);
      if (!room) {
        done.push('Could not tell which room to furnish');
        continue;
      }
      if (s().mode !== 'furnish') s().setMode('furnish');
      s().select({ kind: 'room', id: room.id });
      await startFurnish(a.prompt ?? '', room.id);
      done.push(`Laid out ${room.name || 'the room'}: check the preview`);
    }
  }
}

/** Do what she typed. Resolves after the toast is shown; errors become a toast too. */
export async function runAsk(request: string): Promise<void> {
  const s = useStore.getState();
  const level = currentLevel();
  if (!level) return;
  s.toast('Asking Claude…');
  try {
    const ctx = buildCommandContext(s.project, level, s.mode, s.selection, request);
    const raw = await askClaudeJson(
      { system: COMMAND_SYSTEM, content: [{ type: 'text', text: ctx.json }], schema: commandSchema(ctx.catalogueIds), maxTokens: 1500, tier: 'fast' },
      commandTestHooks.client,
    );
    const answer = parseCommandAnswer(raw);
    const st = useStore.getState();
    const sel = st.selection;
    const plan = planActions(level, st.project, answer.actions, {
      roomId: sel?.kind === 'room' ? sel.id : undefined,
      itemId: sel?.kind === 'item' ? sel.id : undefined,
    });
    // The floor must still be the one she asked about.
    const levelId = level.id;
    let entry = undefined as ReturnType<typeof lastEntry>;
    if (plan.level !== level && useStore.getState().levelId === levelId) {
      const before = lastEntry();
      useStore.getState().editLevel(`Ask: ${request.slice(0, 50)}`, (L) => {
        if (plan.level.rooms !== level.rooms) L.rooms = plan.level.rooms as typeof L.rooms;
        if (plan.level.items !== level.items) L.items = plan.level.items as typeof L.items;
      });
      const after = lastEntry();
      if (after && after !== before) entry = after;
    }
    const done = [...plan.done];
    await runUi(plan.ui, done);
    if (done.length === 0) {
      useStore.getState().toast([answer.reply, ...plan.skipped].filter(Boolean).join(' ') || 'Claude could not do that with the tools it has. Try different words.', 'warn');
      return;
    }
    const note = plan.skipped.length ? `. Skipped: ${plan.skipped.join('; ')}` : '';
    const text = `${done.join('. ')}${note}`;
    if (entry) undoToast(text, entry, plan.skipped.length ? 'warn' : 'info');
    else useStore.getState().toast(text, plan.skipped.length ? 'warn' : 'info');
  } catch (e) {
    useStore.getState().toast((e as Error).message, 'warn');
  }
}

/** Used by the register file to know a furnish request is already on screen. */
export const furnishShowing = () => !!useAiUi.getState().furnish;
