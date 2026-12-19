// Layout ideas: ready-made alternative layouts for each floor of the flat, built from the floor's
// current main layout. `addLayoutIdeas` appends them as extra layouts; nothing she has is changed.

import type { Id, Level, Project } from '../types';
import { LEVEL_IDS } from '../seed';
import { groupOf, optionsOf } from '../schemes';
import { mainLayout } from '../layouts';
import { uid } from '../ids';
import type { Built, FloorKind, IdeaDef } from './types';
import { FIRST_IDEAS } from './first';
import { HALF_IDEAS } from './half';
import { SECOND_IDEAS } from './second';
import { LOFT_IDEAS } from './loft';

export type { IdeaDef, FloorKind } from './types';

export const IDEAS: IdeaDef[] = [...FIRST_IDEAS, ...HALF_IDEAS, ...SECOND_IDEAS, ...LOFT_IDEAS];

/** What a layout made from an idea is called in the layout pill. */
export const IDEA_PREFIX = 'Idea · ';
export const ideaLayoutName = (idea: IdeaDef): string => `${IDEA_PREFIX}${idea.name}`;

export function buildIdea(idea: IdeaDef, main: Level): Built {
  return idea.build(main);
}

/** Which floor of the house a level is: by the id the seed gave it, else by its name. */
export function floorKindOf(level: Level): FloorKind | undefined {
  const id = groupOf(level);
  for (const k of Object.keys(LEVEL_IDS) as FloorKind[]) if (LEVEL_IDS[k] === id) return k;
  const n = level.name.toLowerCase();
  if (/half/.test(n)) return 'half';
  if (/ground/.test(n)) return 'ground';
  if (/first/.test(n)) return 'first';
  if (/second/.test(n)) return 'second';
  if (/loft/.test(n)) return 'loft';
  return undefined;
}

export function mainOf(project: Pick<Project, 'levels'>, group: Id): Level | undefined {
  return mainLayout(project, group);
}

export interface AddResult {
  /** Layouts added. */
  added: number;
  /** Ideas left out because a layout of that name is already on the floor. */
  already: number;
  /** Steps of an idea that could not be done on a floor she has changed. */
  skipped: string[];
}

/**
 * Append every idea as an extra layout of its floor (mutates the project, e.g. inside an immer
 * recipe). Each is built from the floor's main layout. Layouts she has are not touched, and an
 * idea whose name is already on the floor is skipped, so running it twice adds nothing.
 */
export function addLayoutIdeas(project: Project): AddResult {
  const out: AddResult = { added: 0, already: 0, skipped: [] };
  const groups: Id[] = [];
  for (const l of project.levels) if (!groups.includes(groupOf(l))) groups.push(groupOf(l));
  for (const group of groups) {
    const main = mainLayout(project, group);
    if (!main) continue;
    const kind = floorKindOf(main);
    for (const idea of IDEAS.filter((i) => i.floor === kind)) {
      const name = ideaLayoutName(idea);
      if (optionsOf(project, group).some((o) => o.scheme?.name === name)) {
        out.already++;
        continue;
      }
      const built = idea.build(JSON.parse(JSON.stringify(main)) as Level);
      out.skipped.push(...built.skipped.map((s) => `${idea.name}: ${s}`));
      // The first extra layout turns a plain floor into "Layout A" plus the idea.
      for (const o of optionsOf(project, group)) if (!o.scheme) o.scheme = { group, name: 'Layout A' };
      const level = built.level;
      level.scheme = { group, name };
      level.id = uid('lvl');
      const opts = optionsOf(project, group);
      project.levels.splice(project.levels.indexOf(opts[opts.length - 1]) + 1, 0, level);
      out.added++;
    }
  }
  return out;
}
