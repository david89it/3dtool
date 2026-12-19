import { describe, expect, it } from 'vitest';
import type { Project } from '../types';
import { buildSeedProject, LEVEL_IDS } from '../seed';
import { groupOf, optionsOf } from '../schemes';
import { IDEAS, IDEA_PREFIX, addLayoutIdeas } from './index';

const fresh = (): Project => JSON.parse(JSON.stringify(buildSeedProject()));

describe('addLayoutIdeas', () => {
  it('adds every idea as an extra layout of its floor, after the layouts she has', () => {
    const p = fresh();
    const before = JSON.parse(JSON.stringify(p.levels));
    const r = addLayoutIdeas(p);
    expect(r.added).toBe(IDEAS.length);
    expect(r.skipped).toEqual([]);
    expect(p.levels.length).toBe(before.length + IDEAS.length);
    for (const floor of ['first', 'half', 'second', 'loft'] as const) {
      const opts = optionsOf(p, LEVEL_IDS[floor]);
      expect(opts[0].id).toBe(LEVEL_IDS[floor]);
      expect(opts[0].scheme?.name).toBe('Layout A');
      expect(opts.length).toBe(1 + IDEAS.filter((i) => i.floor === floor).length);
      expect(opts.slice(1).every((o) => o.scheme?.name.startsWith(IDEA_PREFIX) && groupOf(o) === LEVEL_IDS[floor])).toBe(true);
    }
    // The ground floor has no ideas and is left alone.
    expect(optionsOf(p, LEVEL_IDS.ground)).toHaveLength(1);
    expect(p.levels.find((l) => l.id === LEVEL_IDS.ground)).toEqual(before.find((l: { id: string }) => l.id === LEVEL_IDS.ground));
  });

  it('changes nothing she has: the main layouts keep their walls, items and notes', () => {
    const p = fresh();
    const before = JSON.parse(JSON.stringify(p.levels));
    addLayoutIdeas(p);
    for (const b of before) {
      const now = p.levels.find((l) => l.id === b.id)!;
      const { scheme, ...rest } = now;
      expect(rest).toEqual(b);
      if (scheme) expect(scheme.name).toBe('Layout A');
    }
    expect(p.activeSchemes).toBeUndefined();
  });

  it('does not duplicate when run again', () => {
    const p = fresh();
    addLayoutIdeas(p);
    const count = p.levels.length;
    const again = addLayoutIdeas(p);
    expect(again.added).toBe(0);
    expect(again.already).toBe(IDEAS.length);
    expect(p.levels.length).toBe(count);
  });

  it('adds only the ideas that are missing', () => {
    const p = fresh();
    addLayoutIdeas(p);
    const gone = optionsOf(p, LEVEL_IDS.first)[2];
    p.levels = p.levels.filter((l) => l.id !== gone.id);
    expect(addLayoutIdeas(p).added).toBe(1);
  });

  it('builds from the main layout she has now, and says what it could not do', () => {
    const p = fresh();
    const first = p.levels.find((l) => l.id === LEVEL_IDS.first)!;
    first.walls = first.walls.filter((w) => !(w.structural === 'loadBearing')); // she already took the wall out
    const r = addLayoutIdeas(p);
    expect(r.added).toBe(IDEAS.length);
    expect(r.skipped.length).toBeGreaterThan(0);
    expect(r.skipped.every((s) => /\w/.test(s))).toBe(true);
  });

  it('leaves a plan with unknown floors alone', () => {
    const p: Project = { version: 1, name: 'x', catalogueOverrides: [], levels: [{ id: 'a', name: 'Attic', elevation: 0, ceilingHeight: 2400, nodes: [], walls: [], rooms: [], items: [], stairs: [] }] };
    expect(addLayoutIdeas(p).added).toBe(0);
    expect(p.levels).toHaveLength(1);
    expect(p.levels[0].scheme).toBeUndefined();
  });

  it('first-run plans do not contain the ideas', () => {
    expect(buildSeedProject().levels.every((l) => !l.scheme)).toBe(true);
  });
});
