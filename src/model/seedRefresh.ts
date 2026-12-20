// Bringing a saved copy of the owners' plan up to date with changes to the starting plan.
// There was no such mechanism before: a plan saved in the browser kept the old starting walls
// forever. `Project.seedRevision` now records what a plan has taken. Only reachable from
// non-public builds (see persistence.ts), like the seed itself.
//
// Revision 4: the loft's real roof shape (0.5 m knee walls, 47 degree slopes, 2.05 m ridge, from the owner's photo).
// A loft that is still exactly what revision 1, 2 or 3 gave is replaced in place; an edited one stays and the new one
// is added as the layout "Loft · roof shape from photo".
//
// Revision 3 does the same for the owner's own measurements of the first, half-landing and
// second floors; a floor she has changed gets an extra layout "<Floor> · measured".
//
// Revision 2: the loft was copied from the floor below; it was then measured off the agent's floor plan.

import { produce } from 'immer';
import type { Level, Project } from './types';
import { LEVEL_IDS, SEED_REVISION, buildLoft, buildSeedLevel } from './seed';
import { buildLoftV1 } from './seedLoftV1';
import { buildLoftV2 } from './seedLoftV2';
import { addLevelAsOption, optionsOf } from './schemes';

export const LOFT_ROOF_LAYOUT = 'Loft · roof shape from photo';

/** A level with ids and bookkeeping left out, so two levels can be compared by what they contain. */
function shape(l: Level): string {
  const at = (id: string) => {
    const n = l.nodes.find((x) => x.id === id)?.pos;
    return n ? `${Math.round(n.x)},${Math.round(n.y)}` : '?';
  };
  const walls = l.walls
    .map((w) => {
      const { id: _id, a, b, openings, ...rest } = w;
      return JSON.stringify([at(a), at(b), rest, openings.map(({ id: _o, ...o }) => o)]);
    })
    .sort();
  const rooms = l.rooms
    .map((r) => {
      const { id: _id, boundary, slopes, ...rest } = r;
      return JSON.stringify([boundary.map(at).sort(), rest, (slopes ?? []).map(({ id: _s, wallId, ...s }) => [s, l.walls.find((w) => w.id === wallId) ? at(l.walls.find((w) => w.id === wallId)!.a) : '?'])]);
    })
    .sort();
  const items = l.items.map(({ id: _id, mountedTo, ...it }) => ({ ...it, mountedTo: mountedTo ? { offset: mountedTo.offset } : undefined })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const stairs = l.stairs.map(({ id: _id, ...s }) => s);
  const markers = (l.markers ?? []).map(({ id: _id, ...m }) => m).sort((a, b) => a.text.localeCompare(b.text));
  // The floor plan picture under a level is laid on by the app, not part of the plan itself.
  const { nodes: _n, walls: _w, rooms: _r, stairs: _s, items: _it, markers: _m, id: _i, underlay: _u, ...level } = l;
  return JSON.stringify({ level, walls, rooms, items, stairs, markers });
}

/** True when the saved floor is still exactly what the starting plan gave it (`was`). */
function untouched(project: Pick<Project, 'levels'>, id: string, was: Level | Level[]): boolean {
  const opts = optionsOf(project, id);
  if (opts.length !== 1 || opts[0].id !== id || opts[0].scheme) return false;
  return (Array.isArray(was) ? was : [was]).some((w) => shape(opts[0]) === shape(w));
}

/** True when the saved loft is still exactly the loft the starting plan used to have. */
export function loftIsUntouched(project: Project): boolean {
  return untouched(project, LEVEL_IDS.loft, [buildLoftV1(), buildLoftV2()]);
}

export interface RefreshResult {
  project: Project;
  /** Plain sentences for her, when something changed. */
  notices: string[];
}

const FLOOR_STEPS = [LEVEL_IDS.first, LEVEL_IDS.half, LEVEL_IDS.second] as const;

export function refreshSeed(project: Project): RefreshResult {
  const rev = project.seedRevision ?? 1;
  if (rev >= SEED_REVISION) return { project, notices: [] };
  if (!project.levels.some((l) => l.id === LEVEL_IDS.loft)) return { project, notices: [] }; // not the owners' plan
  const notices: string[] = [];
  // What each step does to one floor: swap it in place when she has not touched it, otherwise add a layout.
  const apply = (p: Project, id: string, was: Level | Level[], now: Level, layoutName: string, done: string, extra: string) => {
    const old = p.levels.find((l) => l.id === id);
    if (untouched(project, id, was)) {
      const i = p.levels.findIndex((l) => l.id === id);
      if (old?.underlay) now.underlay = old.underlay;
      p.levels[i] = now;
      notices.push(done);
    } else if (!optionsOf(p, id).some((l) => l.scheme?.name === layoutName)) {
      if (old?.underlay) now.underlay = JSON.parse(JSON.stringify(old.underlay));
      addLevelAsOption(p, id, now, layoutName);
      notices.push(extra);
    }
  };
  const next = produce(project, (p) => {
    if (rev < 4) {
      apply(
        p,
        LEVEL_IDS.loft,
        [buildLoftV1(), buildLoftV2()],
        buildLoft(),
        LOFT_ROOF_LAYOUT,
        'The loft now has its real roof shape from your photo: low side walls and a narrow high strip along the middle.',
        `Your loft is unchanged. A new loft layout, "${LOFT_ROOF_LAYOUT}", was added to compare.`,
      );
    }
    if (rev < 3) {
      for (const id of FLOOR_STEPS) {
        const name = project.levels.find((l) => l.id === id)?.name;
        if (!name) continue;
        apply(
          p,
          id,
          buildSeedLevel(id, false),
          buildSeedLevel(id, true),
          `${name} · measured`,
          `${name} now has your own measurements.`,
          `Your ${name.toLowerCase()} is unchanged. A new layout, "${name} · measured", has your measurements to compare.`,
        );
      }
    }
    p.seedRevision = SEED_REVISION;
  });
  return { project: next, notices };
}
