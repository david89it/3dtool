import { describe, expect, it } from 'vitest';
import type { Opening } from '../model/types';
import { doorLayout, doorStyleOf, foldZone, isGlazed, leafEnd, swings } from './doorStyles';
import { mullionPositions, screenCells, screenColumns, screenRows } from './glazedScreen';
import { buildSeedProject } from '../model/seed';
import { buildGeometry } from '../rules/context';

const door = (over: Partial<Opening> = {}): Opening => ({ id: 'd', type: 'door', offset: 400, width: 900, height: 2100, sill: 0, swing: { hinge: 'start', side: 'left', angle: 90 }, ...over });
const wall = { length: 3000, thickness: 100, height: 2400 };

describe('door styles', () => {
  it('a door with no style is hinged and swings; the others do not', () => {
    expect(doorStyleOf(door())).toBe('hinged');
    expect(swings(door())).toBe(true);
    for (const style of ['sliding', 'pocket', 'bifold'] as const) expect(swings(door({ style }))).toBe(false);
    expect(isGlazed(door({ glazed: true }))).toBe(true);
    expect(isGlazed(door())).toBe(false);
  });

  it('a narrow sliding door has one leaf, a wide one two, all alongside the wall face and inside the wall length', () => {
    expect(doorLayout(door({ style: 'sliding' }), wall).leaves).toHaveLength(1);
    const wide = doorLayout(door({ style: 'sliding', width: 2400, offset: 300 }), wall);
    expect(wide.leaves).toHaveLength(2);
    for (const l of wide.leaves) {
      expect(Math.abs(l.n)).toBeGreaterThan(wall.thickness / 2); // outside the wall, not through it
      expect(l.u).toBeGreaterThanOrEqual(0);
      expect(l.u + l.len).toBeLessThanOrEqual(wall.length);
    }
    expect(wide.track!.u1).toBeGreaterThan(wide.track!.u0);
    expect(wide.track!.v1).toBeLessThanOrEqual(wall.height);
  });

  it('sliding on the right side of the wall puts the leaf on the right', () => {
    const l = doorLayout(door({ style: 'sliding', swing: { hinge: 'start', side: 'right', angle: 90 } }), wall).leaves[0];
    expect(l.n).toBeLessThan(0);
  });

  it('a pocket leaf is mostly inside the wall: only a short edge stands in the opening', () => {
    const o = door({ style: 'pocket' });
    const lay = doorLayout(o, wall);
    const l = lay.leaves[0];
    expect(l.n).toBe(0);
    expect(l.t).toBeLessThan(wall.thickness);
    const visible = l.u + l.len - o.offset;
    expect(visible).toBeGreaterThan(0);
    expect(visible).toBeLessThan(o.width * 0.3);
    expect(lay.pocket!.u1).toBe(o.offset);
  });

  it('a folding door stacks its panels at the hinge jamb and zigzags across the wall line', () => {
    const o = door({ style: 'bifold', width: 1200 });
    const lay = doorLayout(o, wall);
    expect(lay.leaves).toHaveLength(4);
    const tip = (l: (typeof lay.leaves)[number]) => leafEnd(l);
    // Folded: the stack is narrower than half the opening.
    const us = lay.leaves.flatMap((l) => [l.u, tip(l).u]);
    expect(Math.max(...us) - Math.min(...us)).toBeLessThan(o.width / 2);
    const ns = lay.leaves.map((l) => tip(l).n);
    expect(ns[0]).toBeGreaterThan(100); // out into the room, then back to the wall line
    expect(Math.abs(ns[1])).toBeLessThan(1);
    const atEnd = doorLayout(door({ style: 'bifold', width: 1200, swing: { hinge: 'end', side: 'left', angle: 90 } }), wall);
    expect(atEnd.leaves[0].u).toBeGreaterThan(o.offset + o.width / 2);
  });

  it('a folding door needs a small floor strip, not a full swing', () => {
    const z = foldZone(door({ style: 'bifold' }), wall);
    expect(z.n1 - z.n0).toBeLessThanOrEqual(300);
    expect(z.u1 - z.u0).toBeLessThan(900);
  });
});

describe('door swing rule geometry', () => {
  const level = structuredClone(buildSeedProject().levels.find((l) => l.name === 'First floor')!);
  const w = level.walls.find((x) => x.openings.some((o) => o.type === 'door'))!;
  const op = w.openings.find((o) => o.type === 'door')!;
  const sectors = (style?: Opening['style']) => {
    if (style) op.style = style;
    else delete op.style;
    return buildGeometry(level).doors.filter((d) => d.openingId === op.id);
  };

  it('keeps the swing area for hinged doors, none for sliding and pocket, a small strip for folding', () => {
    expect(sectors()).toHaveLength(1);
    const full = sectors()[0].radius;
    expect(sectors('sliding')).toHaveLength(0);
    expect(sectors('pocket')).toHaveLength(0);
    const fold = sectors('bifold');
    expect(fold).toHaveLength(1);
    expect(fold[0].radius).toBeLessThan(full);
  });
});

describe('glazed screen grid', () => {
  it('splits a wall into bays of about 600 mm with a frame line at every opening edge', () => {
    const cols = screenColumns(0, 3000, []);
    expect(cols[0]).toBe(0);
    expect(cols[cols.length - 1]).toBe(3000);
    expect(cols).toHaveLength(6);
    const withDoor = screenColumns(0, 3000, [{ u0: 1000, u1: 1900, v0: 0, v1: 2100 }]);
    expect(withDoor).toContain(1000);
    expect(withDoor).toContain(1900);
  });

  it('puts a transom at 2100 and panes of about 700 below it', () => {
    const rows = screenRows(2600, []);
    expect(rows).toContain(2100);
    expect(rows[rows.length - 1]).toBe(2600);
    expect(rows.slice(0, 4).map(Math.round)).toEqual([0, 700, 1400, 2100]);
    expect(screenRows(1200, [])[screenRows(1200, []).length - 1]).toBe(1200);
  });

  it('leaves no panes inside an opening, but glazes above it', () => {
    const hole = { u0: 1000, u1: 1900, v0: 0, v1: 2100 };
    const cells = screenCells(0, 3000, 2600, [hole]);
    expect(cells.some((c) => c.u0 >= 1000 && c.u1 <= 1900 && c.v1 <= 2100)).toBe(false);
    expect(cells.some((c) => c.u0 >= 1000 && c.u1 <= 1900 && c.v0 >= 2100)).toBe(true);
    // A pane next to the opening has a full-width bar on that side.
    const beside = cells.find((c) => c.u1 === 1000 && c.v0 === 0)!;
    expect(beside.full.r).toBe(true);
    expect(cells.find((c) => c.u0 === 0 && c.v0 === 0)!.full.l).toBe(true); // the wall end
    expect(mullionPositions(0, 3000, [hole]).length).toBeGreaterThan(3);
  });
});
