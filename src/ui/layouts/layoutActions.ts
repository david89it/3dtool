// What the layout pill, the L key and the compare view do. Each one goes
// through the store, so it can be undone, except switching (which only changes
// what is showing).

import type { Project } from '../../model/types';
import { useStore, currentLevel } from '../../model/store';
import { deleteOption, duplicateAsOption, groupOf } from '../../model/schemes';
import { layoutName, mainLayout, makeMainLayout, renameLayout, stepLayout } from '../../model/layouts';
import { addLayoutIdeas, IDEA_PREFIX, type AddResult } from '../../model/variants';

const s = () => useStore.getState();

/** Show another layout of the floor. */
export function showLayout(levelId: string): void {
  s().setLevel(levelId);
}

/** Copy the layout on screen into a new one and switch to it. */
export function tryAlternative(): void {
  const level = currentLevel();
  if (!level) return;
  let newId: string | null = null;
  s().commit(`Try an alternative to ${layoutName(level)}`, (d) => void (newId = duplicateAsOption(d as Project, level.id)));
  if (!newId) return;
  s().setLevel(newId);
  const name = s().project.levels.find((l) => l.id === newId)?.scheme?.name;
  s().toast(`${name} is a copy of ${layoutName(level)}. Change it freely: ${layoutName(level)} stays as it was.`);
}

export function deleteCurrentLayout(): void {
  const level = currentLevel();
  if (!level?.scheme) return;
  const name = layoutName(level);
  let next: string | null = null;
  s().commit(`Delete ${name}`, (d) => void (next = deleteOption(d as Project, level.id)));
  if (next) s().setLevel(next);
}

export function renameCurrentLayout(name: string): void {
  const level = currentLevel();
  if (!level) return;
  s().commit('Rename layout', (d) => void renameLayout(d as Project, level.id, name));
}

export function makeCurrentMain(): void {
  const level = currentLevel();
  if (!level) return;
  s().commit(`Make ${layoutName(level)} the main layout`, (d) => void makeMainLayout(d as Project, level.id));
  s().toast(`${layoutName(level)} is now the main layout.`);
}

/** The L key: flip to the next layout of this floor (Shift for the previous one). */
export function cycleLayout(dir: 1 | -1 = 1): void {
  const level = currentLevel();
  if (!level) return;
  const next = stepLayout(s().project, groupOf(level), dir);
  if (!next) {
    s().toast('This floor has one layout. Use "Try an alternative" in the layout pill to make another.');
    return;
  }
  s().setLevel(next.id);
  s().toast(`Showing ${layoutName(next)}`);
}

/**
 * "Add Claude's layout ideas": every floor gets a few ready-made alternative layouts, built from its main
 * layout, as extra layouts in the pill. Older ideas ("Idea · …" from earlier runs) are replaced, and a floor that
 * was showing one goes back to its main layout first. Layouts she made herself are not touched. One undo step.
 */
export function addIdeaLayouts(): void {
  const level = currentLevel();
  if (level?.scheme?.name.startsWith(IDEA_PREFIX)) {
    const main = mainLayout(s().project, groupOf(level));
    if (main && main.id !== level.id && !main.scheme?.name.startsWith(IDEA_PREFIX)) s().setLevel(main.id);
  }
  let result: AddResult | undefined;
  s().commit("Add Claude's layout ideas", (d) => void (result = addLayoutIdeas(d as Project)));
  if (!result) return;
  // The floor on screen may have been one of the removed ideas (only when it was the only one left to keep).
  const shown = s().project.levels.some((l) => l.id === s().levelId);
  if (!shown) {
    const first = s().project.levels[0];
    if (first) s().setLevel(first.id);
  }
  const { added, replaced } = result;
  s().toast(ideasToast(added, replaced));
}

/** What the toast says after the ideas are added: how many were replaced and how many are new. */
export function ideasToast(added: number, replaced: number): string {
  const n = `${added} layout idea${added === 1 ? '' : 's'}`;
  if (replaced > 0) return `Replaced ${replaced} older idea${replaced === 1 ? '' : 's'} with ${n}. Flip through them with the layout pill.`;
  return `Added ${n}. Flip through them with the layout pill.`;
}
