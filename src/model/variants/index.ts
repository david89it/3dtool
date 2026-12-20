// Layout ideas: ready-made alternative layouts for each floor of the flat, built from the floor's
// current main layout. `addLayoutIdeas` appends them as extra layouts; nothing she has is changed.

import type { Id, Level, Project } from '../types';
import { LEVEL_IDS } from '../seed';
import { groupOf, optionsOf } from '../schemes';
import { mainLayout } from '../layouts';
import { uid } from '../ids';
import type { Built, FloorKind, IdeaDef } from './types';
import { FIRST_FLOOR_IDEAS } from './interior';
import { HALF_IDEAS } from './half';
import { SECOND_IDEAS } from './second';
import { LOFT_IDEAS } from './loft';

export type { IdeaDef, FloorKind } from './types';
export { firstFloorBase, FIRST } from './first';
export { musicWall } from './interior';
export type { FirstVariant } from './first';
export { halfLandingBase, HALF } from './half';
export { secondFloorBase, SECOND } from './second';

export const IDEAS: IdeaDef[] = [...FIRST_FLOOR_IDEAS, ...HALF_IDEAS, ...SECOND_IDEAS, ...LOFT_IDEAS];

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
  /** Older ideas ("Idea · …") that were removed first. */
  replaced: number;
  /** Steps of an idea that could not be done on a floor she has changed. */
  skipped: string[];
}

const isIdeaLayout = (l: Level): boolean => !!l.scheme?.name.startsWith(IDEA_PREFIX);

/**
 * Remove every layout whose name starts with "Idea · " (they came from this menu item, perhaps in an earlier
 * version). A floor that was showing one goes back to its main layout; stairs that led to one lead to what is left.
 * Never removes the last layout of a floor. Returns how many were removed.
 */
export function removeIdeaLayouts(project: Project): number {
  const groups: Id[] = [];
  for (const l of project.levels) if (!groups.includes(groupOf(l))) groups.push(groupOf(l));
  let removed = 0;
  for (const group of groups) {
    const opts = optionsOf(project, group);
    const gone = opts.filter(isIdeaLayout);
    if (!gone.length) continue;
    // If everything on the floor is an idea (she made one the main layout), the first stays.
    const drop = gone.length === opts.length ? gone.slice(1) : gone;
    if (!drop.length) continue;
    const ids = new Set(drop.map((l) => l.id));
    project.levels = project.levels.filter((l) => !ids.has(l.id));
    const rest = optionsOf(project, group);
    const keep = rest[0];
    const active = project.activeSchemes?.[group];
    if (project.activeSchemes && (!active || ids.has(active))) delete project.activeSchemes[group];
    for (const lv of project.levels) for (const st of lv.stairs) if (ids.has(st.toLevelId)) st.toLevelId = keep.id;
    if (rest.length === 1 && !isIdeaLayout(keep)) delete keep.scheme; // back to a plain floor
    removed += drop.length;
  }
  return removed;
}

/**
 * Replace the layout ideas: older "Idea · …" layouts are removed, then every idea is appended as an extra
 * layout of its floor (mutates the project, e.g. inside an immer recipe). Each is built from the floor's
 * main layout. Layouts she made herself are not touched.
 */
export function addLayoutIdeas(project: Project): AddResult {
  const out: AddResult = { added: 0, replaced: removeIdeaLayouts(project), skipped: [] };
  const groups: Id[] = [];
  for (const l of project.levels) if (!groups.includes(groupOf(l))) groups.push(groupOf(l));
  for (const group of groups) {
    const main = mainLayout(project, group);
    if (!main) continue;
    const kind = floorKindOf(main);
    for (const idea of IDEAS.filter((i) => i.floor === kind)) {
      const name = ideaLayoutName(idea);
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
