import { describe, expect, it } from 'vitest';
import { firstStep, nextStep, snapOf, TOUR_STEPS, type TourSnap } from './steps';
import type { Project } from '../model/types';

const base: TourSnap = {
  mode: 'plan',
  levelId: 'a',
  levelCount: 2,
  selection: null,
  rooms: 2,
  items: 0,
  itemIds: '',
  layout: '',
  finishes: '[]',
  connected: false,
};
const step = (id: string) => TOUR_STEPS.find((s) => s.id === id)!;

describe('tour steps', () => {
  it('waits for the thing to be done', () => {
    expect(step('floor').done({ ...base, levelId: 'b' }, base)).toBe(true);
    expect(step('floor').done(base, base)).toBe(false);
    expect(step('room').done({ ...base, selection: { kind: 'room', id: 'r' } }, base)).toBe(true);
    expect(step('room').done({ ...base, selection: { kind: 'wall', id: 'w' } }, base)).toBe(false);
    expect(step('starter').done({ ...base, items: 4 }, base)).toBe(true);
    expect(step('3d').done({ ...base, mode: '3d' }, base)).toBe(true);
    expect(step('claude').done({ ...base, connected: true }, base)).toBe(true);
  });

  it('counts a move or turn, but not a delete or an add, as moving a piece', () => {
    const from = { ...base, items: 2, itemIds: 'x,y', layout: '0,0,0,500,500;10,10,0,500,500' };
    expect(step('move').done({ ...from, layout: '0,0,90,500,500;10,10,0,500,500' }, from)).toBe(true);
    expect(step('move').done({ ...from, layout: '5,0,0,500,500;10,10,0,500,500' }, from)).toBe(true);
    expect(step('move').done(from, from)).toBe(false);
    expect(step('move').done({ ...from, itemIds: 'x', layout: '0,0,0,500,500' }, from)).toBe(false);
  });

  it('notices a changed finish', () => {
    expect(step('finish').done({ ...base, finishes: '[[1]]' }, base)).toBe(true);
    expect(step('finish').done(base, base)).toBe(false);
  });

  it('skips the floor step with one floor, and the draw step when there are rooms', () => {
    expect(firstStep({ ...base, levelCount: 1 })).toBe(TOUR_STEPS.findIndex((s) => s.id === 'room'));
    expect(firstStep({ ...base, levelCount: 1, rooms: 0 })).toBe(TOUR_STEPS.findIndex((s) => s.id === 'draw'));
    expect(firstStep(base)).toBe(0);
    expect(nextStep(TOUR_STEPS.length - 1, base)).toBeNull();
  });

  it('ends with the optional Connect Claude step', () => {
    const last = TOUR_STEPS[TOUR_STEPS.length - 1];
    expect(last.id).toBe('claude');
    expect(last.optional).toBe(true);
    expect(TOUR_STEPS.filter((s) => !s.optional).length).toBeLessThanOrEqual(7);
  });

  it('reads a snapshot from the store state', () => {
    const project = {
      version: 1,
      name: 'p',
      catalogueOverrides: [],
      levels: [
        { id: 'l1', name: 'G', elevation: 0, ceilingHeight: 2400, nodes: [], walls: [], rooms: [{ id: 'r', name: 'R', boundary: [], floorFinish: 'oak' }], items: [{ id: 'i', catalogueId: 'sofa-2', pos: { x: 1, y: 2 }, rotationDeg: 90, dims: { w: 1, d: 2, h: 3 } }], stairs: [] },
      ],
    } as unknown as Project;
    const snap = snapOf({ mode: 'furnish', levelId: 'l1', selection: null, project }, true);
    expect(snap).toMatchObject({ levelCount: 1, rooms: 1, items: 1, itemIds: 'i', connected: true });
    expect(snap.finishes).toContain('oak');
  });
});
