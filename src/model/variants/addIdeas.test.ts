import { describe, expect, it } from 'vitest';
import type { Project } from '../types';
import { buildSeedProject, LEVEL_IDS } from '../seed';
import { groupOf, optionsOf } from '../schemes';
import { IDEAS, IDEA_PREFIX, addLayoutIdeas, removeIdeaLayouts } from './index';
import { ideasToast } from '../../ui/layouts/layoutActions';

const fresh = (): Project => JSON.parse(JSON.stringify(buildSeedProject()));

describe('addLayoutIdeas', () => {
  it('adds every idea as an extra layout of its floor, after the layouts she has', () => {
    const p = fresh();
    const before = JSON.parse(JSON.stringify(p.levels));
    const r = addLayoutIdeas(p);
    expect(r.added).toBe(IDEAS.length);
    expect(r.replaced).toBe(0);
    expect(r.skipped).toEqual([]);
    expect(p.levels.length).toBe(before.length + IDEAS.length);
    for (const floor of ['first', 'half', 'second'] as const) {
      const opts = optionsOf(p, LEVEL_IDS[floor]);
      expect(opts[0].id).toBe(LEVEL_IDS[floor]);
      expect(opts[0].scheme?.name).toBe('Layout A');
      expect(opts.length).toBe(1 + IDEAS.filter((i) => i.floor === floor).length);
      expect(opts.slice(1).every((o) => o.scheme?.name.startsWith(IDEA_PREFIX) && groupOf(o) === LEVEL_IDS[floor])).toBe(true);
    }
    // The ground floor and the loft have no ideas and are left alone.
    for (const floor of ['ground', 'loft'] as const) {
      expect(optionsOf(p, LEVEL_IDS[floor])).toHaveLength(1);
      expect(p.levels.find((l) => l.id === LEVEL_IDS[floor])).toEqual(before.find((l: { id: string }) => l.id === LEVEL_IDS[floor]));
    }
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

  it('replaces the ideas of an earlier run instead of adding to them', () => {
    const p = fresh();
    addLayoutIdeas(p);
    const count = p.levels.length;
    const again = addLayoutIdeas(p);
    expect(again.replaced).toBe(IDEAS.length);
    expect(again.added).toBe(IDEAS.length);
    expect(p.levels.length).toBe(count);
  });

  it('removes older ideas of any name that starts with "Idea · ", and keeps her own layouts', () => {
    const p = fresh();
    const first = p.levels.find((l) => l.id === LEVEL_IDS.first)!;
    first.scheme = { group: LEVEL_IDS.first, name: 'Layout A' };
    for (const name of ['Idea · Open plan with steel beam', 'Idea · Glass bricks and a wide doorway', 'My own try']) {
      const copy = JSON.parse(JSON.stringify(first));
      copy.id = `old-${name.length}`;
      copy.scheme = { group: LEVEL_IDS.first, name };
      p.levels.push(copy);
    }
    const r = addLayoutIdeas(p);
    expect(r.replaced).toBe(2);
    const names = optionsOf(p, LEVEL_IDS.first).map((o) => o.scheme?.name);
    expect(names).toContain('My own try');
    expect(names.some((n) => n === 'Idea · Open plan with steel beam')).toBe(false);
    expect(names.filter((n) => n?.startsWith(IDEA_PREFIX)).length).toBe(IDEAS.filter((i) => i.floor === 'first').length);
  });

  it('a floor that was showing an old idea goes back to its main layout, and stairs follow', () => {
    const p = fresh();
    addLayoutIdeas(p);
    const idea = optionsOf(p, LEVEL_IDS.half)[1];
    p.activeSchemes = { [LEVEL_IDS.half]: idea.id };
    const second = p.levels.find((l) => l.id === LEVEL_IDS.second)!;
    second.stairs[0].toLevelId = idea.id;
    expect(removeIdeaLayouts(p)).toBe(IDEAS.length);
    expect(p.activeSchemes?.[LEVEL_IDS.half]).toBeUndefined();
    expect(second.stairs[0].toLevelId).toBe(LEVEL_IDS.half);
    expect(p.levels.every((l) => !l.scheme)).toBe(true); // back to plain floors
  });

  it('never removes the last layout of a floor', () => {
    const p = fresh();
    const l = p.levels.find((x) => x.id === LEVEL_IDS.first)!;
    l.scheme = { group: LEVEL_IDS.first, name: 'Idea · Old' };
    expect(removeIdeaLayouts(p)).toBe(0);
    expect(optionsOf(p, LEVEL_IDS.first)).toHaveLength(1);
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

  it('the toast says how many were replaced and how many were added', () => {
    expect(ideasToast(4, 0)).toBe('Added 4 layout ideas. Flip through them with the layout pill.');
    expect(ideasToast(1, 0)).toContain('Added 1 layout idea.');
    expect(ideasToast(4, 13)).toBe('Replaced 13 older ideas with 4 layout ideas. Flip through them with the layout pill.');
    expect(ideasToast(4, 1)).toContain('Replaced 1 older idea with');
  });
});
