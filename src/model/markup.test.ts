import { describe, expect, it } from 'vitest';
import { blankLevel } from '../geometry/testUtils';
import { buildSeedProject, LEVEL_IDS } from './seed';
import { duplicateAsOption, optionsOf } from './schemes';
import { repairProject } from './repair';
import { useStore } from './store';
import {
  addMarkupNote,
  addStroke,
  clearMarkup,
  deleteMarkupNote,
  deleteStroke,
  hasMarkup,
  nextNoteNumber,
  setMarkupNoteDone,
  setMarkupNoteText,
  smoothPoints,
  strokeAt,
} from './markup';
import type { Project } from './types';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('markup on a layout', () => {
  it('adds, finds and erases a stroke', () => {
    const L = blankLevel();
    expect(hasMarkup(L)).toBe(false);
    const s = addStroke(L, [0, 0, 1000, 0], '#d92d20', 30)!;
    expect(hasMarkup(L)).toBe(true);
    expect(strokeAt(L, { x: 500, y: 20 }, 10)?.id).toBe(s.id);
    expect(strokeAt(L, { x: 500, y: 400 }, 10)).toBeUndefined();
    deleteStroke(L, s.id);
    expect(L.markup!.strokes).toEqual([]);
  });

  it('ignores a stroke with fewer than two points', () => {
    const L = blankLevel();
    expect(addStroke(L, [5, 5], '#000', 10)).toBeNull();
    expect(L.markup).toBeUndefined();
  });

  it('numbers comments 1, 2, 3 per layout and keeps numbers when one is deleted', () => {
    const L = blankLevel();
    const a = addMarkupNote(L, { x: 0, y: 0 }, 'one', '#d92d20')!;
    const b = addMarkupNote(L, { x: 10, y: 0 }, 'two', '#d92d20')!;
    expect([a.n, b.n]).toEqual([1, 2]);
    deleteMarkupNote(L, a.id);
    expect(nextNoteNumber(L)).toBe(3);
    const other = blankLevel();
    expect(addMarkupNote(other, { x: 0, y: 0 }, 'x', '#000')!.n).toBe(1);
  });

  it('an empty comment is cancelled; edit and done work', () => {
    const L = blankLevel();
    expect(addMarkupNote(L, { x: 0, y: 0 }, '   ', '#000')).toBeNull();
    const n = addMarkupNote(L, { x: 0, y: 0 }, ' hello ', '#000')!;
    expect(n.text).toBe('hello');
    setMarkupNoteText(L, n.id, 'bye');
    setMarkupNoteText(L, n.id, '  ');
    expect(L.markup!.notes[0].text).toBe('bye');
    setMarkupNoteDone(L, n.id, true);
    expect(L.markup!.notes[0].done).toBe(true);
    setMarkupNoteDone(L, n.id, false);
    expect(L.markup!.notes[0].done).toBeUndefined();
  });

  it('clear removes everything', () => {
    const L = blankLevel();
    addStroke(L, [0, 0, 1, 1], '#000', 5);
    addMarkupNote(L, { x: 0, y: 0 }, 'x', '#000');
    clearMarkup(L);
    expect(L.markup).toBeUndefined();
  });

  it('smoothing keeps the ends and thins a crowded line', () => {
    const pts = Array.from({ length: 200 }, (_, i) => ({ x: i, y: 0 }));
    const out = smoothPoints(pts, 10);
    expect(out.slice(0, 2)).toEqual([0, 0]);
    expect(out.slice(-2)).toEqual([199, 0]);
    expect(out.length).toBeLessThan(200 * 2);
  });

  it('one undo step per stroke, per comment and per edit', () => {
    const p = buildSeedProject();
    useStore.getState().loadProject(p);
    const s = useStore.getState();
    const id = s.levelId;
    const get = () => useStore.getState().project.levels.find((l) => l.id === id)!.markup;
    s.editLevel('Draw mark', (L) => void addStroke(L, [0, 0, 500, 500], '#d92d20', 30));
    useStore.getState().editLevel('Add comment', (L) => void addMarkupNote(L, { x: 1, y: 1 }, 'a', '#d92d20'));
    const noteId = get()!.notes[0].id;
    useStore.getState().editLevel('Edit comment', (L) => setMarkupNoteText(L, noteId, 'b'));
    expect(get()!.notes[0].text).toBe('b');
    useStore.getState().undo();
    expect(get()!.notes[0].text).toBe('a');
    useStore.getState().undo();
    expect(get()!.notes).toHaveLength(0);
    expect(get()!.strokes).toHaveLength(1);
    useStore.getState().undo();
    expect(get() === undefined || get()!.strokes.length === 0).toBe(true);
    useStore.getState().redo();
    expect(get()!.strokes).toHaveLength(1);
  });

  it('a copy of a layout carries the markup', () => {
    const p: Project = buildSeedProject();
    const id = LEVEL_IDS.first;
    const L = p.levels.find((l) => l.id === id)!;
    addStroke(L, [0, 0, 100, 100], '#2563eb', 20);
    addMarkupNote(L, { x: 5, y: 5 }, 'keep me', '#2563eb');
    duplicateAsOption(p, id);
    const copy = optionsOf(p, id)[1];
    expect(copy.markup!.strokes).toHaveLength(1);
    expect(copy.markup!.notes[0].text).toBe('keep me');
    expect(copy.markup!.notes[0].id).not.toBe(L.markup!.notes[0].id);
  });
});

describe('markup in saved plans', () => {
  it('a healthy markup passes through untouched', () => {
    const p = clone(buildSeedProject());
    const L = p.levels[1];
    addStroke(L, [0, 0, 100, 100], '#d92d20', 30);
    addMarkupNote(L, { x: 5, y: 5 }, 'hi', '#d92d20', 123);
    const copy = clone(p);
    const r = repairProject(clone(p));
    expect(r.repairs).toEqual([]);
    expect(r.project).toEqual(copy);
  });

  it('drops damaged marks and comments, and says so, without crashing', () => {
    const p = clone(buildSeedProject());
    const L = p.levels[1] as unknown as { markup: unknown };
    L.markup = {
      strokes: [
        { id: 'ok', points: [0, 0, 5, 5], color: '#000', width: 20 },
        { id: 'odd', points: [0, 0, 5], color: '#000', width: 20 },
        { id: 'nan', points: [0, null, 5, 5], color: '#000', width: 20 },
        'rubbish',
      ],
      notes: [
        { id: 'n1', n: 1, at: { x: 1, y: 2 }, text: 'fine', color: '#000', createdAt: 1 },
        { id: 'n2', n: 2, at: { x: null, y: 2 }, text: 'bad', color: '#000', createdAt: 1 },
        { id: 'n3', n: 3, at: { x: 1, y: 2 }, color: '#000' },
      ],
    };
    const r = repairProject(p);
    const m = r.project.levels[1].markup!;
    expect(m.strokes.map((s) => s.id)).toEqual(['ok']);
    expect(m.notes.map((n) => n.id)).toEqual(['n1']);
    expect(r.repairs.join()).toMatch(/drawn marks/);
    expect(r.repairs.join()).toMatch(/comments/);
  });

  it('a markup that is not an object is removed', () => {
    const p = clone(buildSeedProject());
    (p.levels[1] as unknown as { markup: unknown }).markup = 'oops';
    const r = repairProject(p);
    expect(r.project.levels[1].markup).toBeUndefined();
  });
});
