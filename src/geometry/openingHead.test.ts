import { describe, expect, it } from 'vitest';
import { headCurve, headHeightAt, headOf, headRise, offsetCurve, openingRise, springing } from './openingHead';
import { wallProfile } from '../view3d/wallProfile';
import type { Opening } from '../model/types';

const op = (o: Partial<Opening>): Opening => ({ id: 'o1', type: 'opening', offset: 500, width: 1700, height: 2350, sill: 0, ...o });

describe('arched heads', () => {
  it('missing head means square, with no rise', () => {
    expect(headOf(op({}))).toBe('square');
    expect(openingRise(op({}))).toBe(0);
    expect(springing(op({}))).toBe(2350);
  });

  it('a wide round arch is flat-ish: the rise is capped so the springing is at least 2.0 m', () => {
    const o = op({ head: 'arch' });
    expect(openingRise(o)).toBe(350);
    expect(springing(o)).toBe(2000);
    expect(headOf(o)).toBe('arch');
  });

  it('a narrow opening gets a full semicircle when the head is high enough', () => {
    const o = op({ head: 'arch', width: 600, height: 2900 });
    expect(openingRise(o)).toBe(300);
    expect(springing(o)).toBe(2600);
  });

  it('a shallow arch rises an eighth of the width, never past the cap', () => {
    expect(headRise('segmental', 1600, 2600)).toBe(200);
    expect(headRise('segmental', 4000, 2400)).toBe(400);
  });

  it('a door head under 2.2 m still gets a visible curve (the cap is dropped, 40% of the height at most)', () => {
    expect(headRise('arch', 800, 2040)).toBe(400);
    expect(headRise('arch', 2400, 2040)).toBeCloseTo(0.4 * 2040);
  });

  it('a tiny rise is not worth a curve', () => {
    expect(headRise('segmental', 200, 2400)).toBe(0);
  });

  it('the curve runs springing to springing and peaks at the crown, for both shapes', () => {
    for (const shape of ['arch', 'segmental'] as const) {
      const c = headCurve(shape, 1700, 2000, 350, 24);
      expect(c[0].u).toBeCloseTo(0);
      expect(c[0].v).toBeCloseTo(2000);
      expect(c[c.length - 1].u).toBeCloseTo(1700);
      expect(c[c.length - 1].v).toBeCloseTo(2000);
      expect(Math.max(...c.map((p) => p.v))).toBeCloseTo(2350);
      expect(c[12].u).toBeCloseTo(850);
      expect(c[12].v).toBeCloseTo(2350);
    }
  });

  it('a semicircle really is a circle (every point is half the width from the centre)', () => {
    const c = headCurve('arch', 800, 1600, 400, 16);
    for (const p of c) expect(Math.hypot(p.u - 400, p.v - 1600)).toBeCloseTo(400, 3);
  });

  it('headHeightAt follows the curve', () => {
    const o = op({ head: 'arch' });
    expect(headHeightAt(o, 850)).toBeCloseTo(2350);
    expect(headHeightAt(o, 0)).toBeCloseTo(2000);
    expect(headHeightAt(o, 425)).toBeGreaterThan(2000);
    expect(headHeightAt(o, 425)).toBeLessThan(2350);
    const s = op({ head: 'segmental' });
    expect(headHeightAt(s, 850)).toBeCloseTo(2350);
  });

  it('offsetCurve pushes the top outwards and the sides outwards', () => {
    const c = headCurve('arch', 800, 1600, 400, 16);
    const out = offsetCurve(c, 50);
    expect(out[8].v).toBeCloseTo(2050, 0);
    expect(out[0].u).toBeCloseTo(-50, 0);
  });

  it('the wall profile hole carries the head', () => {
    const p = wallProfile(4000, 2600, [op({ head: 'arch' }), op({ id: 'o2', offset: 2600, width: 700 })]);
    expect(p.holes[0].head).toEqual({ shape: 'arch', rise: 350 });
    expect(p.holes[1].head).toBeUndefined();
  });

  it('a head clipped by the wall end goes square', () => {
    const p = wallProfile(1800, 2600, [op({ head: 'arch', offset: 100 })]);
    expect(p.holes[0].head).toBeUndefined();
  });
});
