import { beforeEach, describe, expect, it } from 'vitest';
import { findCatalogueItem, newPlacedItem } from '../catalogue/catalogue';
import { Space } from './space';
import { useStore } from '../model/store';
import { livingRoomLevel, projectOf } from './aiFixtures';
import { buildRoomContext, catalogueLines, furnishReference } from './roomContext';
import { checkLayout, furnishSchema, parseFurnishAnswer, type Placement } from './furnishModel';
import { keepFurnish, onlyAllowed, startFurnish, testHooks, tryAnother } from './furnishRoom';
import { useAiUi } from './aiUi';
import type { ClaudeClient } from './claudeClient';

const level = livingRoomLevel();
const project = projectOf(level);
const roomId = level.rooms[0].id;
const find = (id: string) => findCatalogueItem(project, id);
const P = (catalogueId: string, x: number, y: number, rotationDeg = 0, colorHex?: string): Placement => ({ catalogueId, x, y, rotationDeg, ...(colorHex ? { colorHex } : {}) });
const check = (placements: Placement[]) => checkLayout(level, project, roomId, { name: 'T', placements }, find);

describe('checkLayout', () => {
  it('keeps pieces that fit and gives them a colour', () => {
    const r = check([P('sofa-3', 2000, 600, 0, '#7a8f6b'), P('table-coffee', 2000, 1700)]);
    expect(r.items.length).toBe(2);
    expect(r.dropped).toEqual([]);
    expect(r.items[0].tint).toBe('#7a8f6b');
  });

  it('drops a piece that is nowhere near the room, and unknown or wall-hung ones', () => {
    const r = check([P('sofa-3', 9000, 9000), P('nonsense', 2000, 2000), P('artwork', 2000, 2000)]);
    expect(r.items).toEqual([]);
    expect(r.dropped.map((d) => d.reason)).toEqual(expect.arrayContaining([expect.stringContaining('inside'), 'not in the catalogue']));
    expect(r.dropped.length).toBe(3);
  });

  it('nudges a piece that pokes into a wall back inside', () => {
    const r = check([P('sofa-3', 2000, 100)]); // centre too close to the top wall
    expect(r.items.length).toBe(1);
    expect(r.nudged).toBe(1);
    expect(r.items[0].pos.y).toBeGreaterThan(100);
  });

  it('does not let two pieces overlap: the second is moved or dropped', () => {
    const r = check([P('sofa-3', 2000, 600), P('sofa-3', 2000, 600)]);
    const both = r.items.length === 2;
    if (both) expect(Math.hypot(r.items[1].pos.x - r.items[0].pos.x, r.items[1].pos.y - r.items[0].pos.y)).toBeGreaterThan(800);
    else expect(r.dropped.length).toBe(1);
  });

  it('keeps pieces out of the door swing and the doorway', () => {
    // The door is in the bottom wall (y = 4000), 2800 to 3600 from the left (walls run right to left along the bottom), so the floor just inside it is its swing.
    const space = new Space(level, project, roomId);
    const cat = find('table-coffee')!;
    const blocked = newPlacedItem(cat, { x: 3200, y: 3600 }, 0);
    expect(space.problem(blocked, cat)).toMatch(/door/);
    expect(space.problem(newPlacedItem(cat, { x: 2600, y: 2000 }, 0), cat)).toBeNull();
    const r = check([P('table-coffee', 3200, 3600)]);
    for (const it of r.items) expect(space.problem(it, cat)).toBeNull();
    expect(r.nudged + r.dropped.length).toBe(1);
  });

  it('lets a rug lie under other pieces', () => {
    const r = check([P('sofa-3', 2000, 600), P('rug', 2000, 700)]);
    expect(r.items.length).toBe(2);
  });
});

describe('parseFurnishAnswer', () => {
  it('snaps rotations to 90, drops bad entries and bad colours', () => {
    const a = parseFurnishAnswer({
      summary: ' Cosy ',
      layouts: [{ name: 'A', placements: [{ catalogueId: 'sofa-3', x: 1, y: 2, rotationDeg: 100, colorHex: 'green' }, { catalogueId: 5 }, { catalogueId: 'rug', x: 'a', y: 2 }] }],
    });
    expect(a.summary).toBe('Cosy');
    expect(a.layouts[0].placements).toEqual([{ catalogueId: 'sofa-3', x: 1, y: 2, rotationDeg: 90 }]);
  });
  it('accepts a bare placements list and rejects nonsense', () => {
    expect(parseFurnishAnswer({ placements: [{ catalogueId: 'rug', x: 1, y: 1, rotationDeg: -90 }] }).layouts[0].placements[0].rotationDeg).toBe(270);
    expect(() => parseFurnishAnswer({ layouts: [] })).toThrow(/did not suggest/);
    expect(() => parseFurnishAnswer('hello')).toThrow();
  });
  it('the schema only allows catalogue ids and right-angle turns', () => {
    const s = furnishSchema(['a', 'b']) as any;
    expect(s.properties.layouts.items.properties.placements.items.properties.catalogueId.enum).toEqual(['a', 'b']);
    expect(s.properties.layouts.items.properties.placements.items.properties.rotationDeg.enum).toEqual([0, 90, 180, 270]);
  });
});

describe('buildRoomContext', () => {
  it('describes the outline, the door with its swing, the catalogue and the rules', () => {
    const c = buildRoomContext(level, project, roomId, 'cosy reading corner')!;
    const j = JSON.parse(c.json);
    expect(j.request).toBe('cosy reading corner');
    expect(j.room.name).toBe('Living room');
    expect(j.room.outline.length).toBe(4);
    expect(j.room.bounds).toMatchObject({ minX: 50, minY: 50, maxX: 3950, maxY: 3950 });
    expect(j.doors.length).toBe(1);
    expect(j.doors[0].swingArea.length).toBeGreaterThan(3);
    expect(j.catalogueNote).toContain('Kitchen pieces only');
    expect(c.ids).toContain('sofa-3');
    // The catalogue and rules live in the cached reference, not in the room part.
    const ref = JSON.parse(furnishReference(project).text.replace(/^<reference>\n|\n<\/reference>$/g, ''));
    expect(ref.clearanceRules.length).toBeGreaterThan(10);
    expect(ref.catalogue.pieces.some((l: string) => l.startsWith('sofa-3 |'))).toBe(true);
  });
  it('leaves out kitchen and bathroom fittings from a living room, and wall-hung pieces', () => {
    const { ids } = catalogueLines(project, 'Living room');
    expect(ids).not.toContain('artwork');
    expect(ids.some((i) => /^bath|toilet|^wc/.test(i))).toBe(false);
    expect(catalogueLines(project, 'Bathroom').ids.length).toBeGreaterThan(0);
  });
});

function mock(answers: unknown[]): ClaudeClient & { calls: any[] } {
  const calls: any[] = [];
  return {
    calls,
    beta: {
      messages: {
        create: async (params: any) => {
          calls.push(params);
          const a = answers[Math.min(calls.length - 1, answers.length - 1)];
          return { content: [{ type: 'text', text: JSON.stringify(a) }], stop_reason: 'end_turn' };
        },
      },
    },
  };
}

const answer = (name: string, placements: Placement[]) => ({ summary: 'ok', layouts: [{ name, placements }, { name: `${name} 2`, placements: [P('armchair', 1000, 1000)] }] });

describe('start, try another and keep', () => {
  beforeEach(() => {
    useStore.getState().loadProject(structuredClone(project));
    useStore.getState().select({ kind: 'room', id: roomId });
    useAiUi.getState().setFurnish(null);
  });

  it('shows a checked preview, sends the right request, and keeping is one undo step', async () => {
    const client = mock([answer('Reading corner', [P('sofa-3', 2000, 600), P('armchair', 3200, 2000, 270), P('nonsense', 1, 1)])]);
    testHooks.client = client;
    await startFurnish('cosy reading corner', roomId);
    const f = useAiUi.getState().furnish!;
    expect(f.options.length).toBe(2);
    expect(f.options[0].items.length).toBe(2); // the made-up id is left out
    expect(f.options[0].dropped.length).toBe(1);
    const req = client.calls[0];
    expect(req.model).toBe('claude-opus-5-5');
    expect(req.betas).toEqual(['server-side-fallback-2026-07-01']);
    expect(req.fallbacks).toBe('default');
    expect(req.output_config.format.type).toBe('json_schema');
    expect(JSON.parse(req.messages[0].content[0].text).request).toBe('cosy reading corner');
    // The catalogue and rules are a cached system block, identical on the next call.
    expect(req.system[1].cache_control).toEqual({ type: 'ephemeral' });
    expect(req.system[1].text).toContain('sofa-3');
    expect(req.messages[0].content[0].text).not.toContain('"catalogue"');
    const before = useStore.getState().past.length;
    expect(useStore.getState().project.levels[0].items.length).toBe(0); // a preview changes nothing
    keepFurnish();
    expect(useStore.getState().project.levels[0].items.length).toBe(2);
    expect(useStore.getState().past.length).toBe(before + 1);
    expect(useAiUi.getState().furnish).toBeNull();
    useStore.getState().undo();
    expect(useStore.getState().project.levels[0].items.length).toBe(0);
  });

  it('Try another walks through the layouts, then asks again for new ones', async () => {
    const client = mock([answer('First', [P('sofa-3', 2000, 600)]), answer('Second', [P('table-dining', 2000, 2000)])]);
    testHooks.client = client;
    await startFurnish('', roomId);
    expect(useAiUi.getState().furnish!.index).toBe(0);
    await tryAnother();
    expect(useAiUi.getState().furnish!.index).toBe(1);
    expect(client.calls.length).toBe(1);
    await tryAnother();
    expect(client.calls.length).toBe(2);
    expect(client.calls[1].messages[0].content[0].text).toContain('NEW layouts');
    expect(useAiUi.getState().furnish!.options.length).toBe(4);
    expect(useAiUi.getState().furnish!.index).toBe(2);
  });

  it('says so when nothing Claude suggested fits', async () => {
    testHooks.client = mock([{ summary: '', layouts: [{ name: 'Nope', placements: [P('sofa-3', 9000, 9000)] }] }]);
    await expect(startFurnish('x', roomId)).rejects.toThrow(/None of those layouts fit/);
    expect(useAiUi.getState().furnish).toBeNull();
  });
});

describe('cost: cached reference and room filtering', () => {
  it('the reference block is byte-identical between calls and rooms', () => {
    expect(furnishReference(project).text).toBe(furnishReference(project).text);
    expect(furnishReference(project).ids.length).toBeGreaterThanOrEqual(catalogueLines(project, 'Bedroom').ids.length);
  });
  it('drops kitchen pieces in a bedroom but leaves unknown ids for the check to report', () => {
    const a = { summary: '', layouts: [{ name: 'x', placements: [P('sofa-3', 1, 1), P('sink', 1, 1), P('nonsense', 1, 1)] }] };
    const out = onlyAllowed(a as any, new Set(['sofa-3', 'sink']), new Set(['sofa-3']));
    expect(out.layouts[0].placements.map((p) => p.catalogueId)).toEqual(['sofa-3', 'nonsense']);
  });
});
