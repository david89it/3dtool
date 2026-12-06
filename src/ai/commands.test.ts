import { beforeEach, describe, expect, it } from 'vitest';
import { newPlacedItem, findCatalogueItem } from '../catalogue/catalogue';
import { useStore } from '../model/store';
import { twoRoomLevel, projectOf } from './aiFixtures';
import { commandSchema, parseCommandAnswer, buildCommandContext, type Action } from './commandModel';
import { findPiece, findRoom, planActions } from './commandApply';
import { commandTestHooks, runAsk } from './commandRun';
import type { ClaudeClient } from './claudeClient';

const base = twoRoomLevel();
const project = projectOf(base);
const kitchen = base.rooms.find((r) => r.name === 'Kitchen')!;
const bedroom = base.rooms.find((r) => r.name === 'Bedroom')!;
const put = (catalogueId: string, x: number, y: number, rot = 0) => newPlacedItem(findCatalogueItem(project, catalogueId)!, { x, y }, rot);

const withItems = () => {
  const L = structuredClone(base);
  L.items.push(put('sofa-3', 4500, 600), put('armchair', 5200, 2000));
  return L;
};

describe('parseCommandAnswer', () => {
  it('keeps valid actions, tidies values, and drops unknown or malformed ones', () => {
    const a = parseCommandAnswer({
      reply: ' Done ',
      actions: [
        { type: 'setWallColour', room: 'Kitchen', hex: '#B7C2A7', name: 'Sage green', finishId: null },
        { type: 'deleteEverything' },
        { type: 'moveItem', item: 'x', direction: 'sideways', distanceMm: 99999 },
        { type: 'rotateItem', item: 'x', degrees: 90.4 },
        'nonsense',
        { type: 'setWallColour', room: 'Hall', hex: 'green' },
      ],
    });
    expect(a.reply).toBe('Done');
    expect(a.actions.map((x) => x.type)).toEqual(['setWallColour', 'moveItem', 'rotateItem', 'setWallColour']);
    expect(a.actions[0].hex).toBe('#b7c2a7');
    expect(a.actions[1].direction).toBeUndefined();
    expect(a.actions[1].distanceMm).toBe(3000);
    expect(a.actions[2].degrees).toBe(90);
    expect(a.actions[3].hex).toBeUndefined();
  });
  it('allows at most 8 actions, and the schema lists only the safe action types', () => {
    const many = Array.from({ length: 20 }, () => ({ type: 'switchMode', mode: '3d' }));
    expect(parseCommandAnswer({ actions: many }).actions.length).toBe(8);
    const s = commandSchema(['a']) as any;
    expect(s.properties.actions.items.properties.type.enum).toEqual(['setWallColour', 'setFloorFinish', 'addItem', 'moveItem', 'rotateItem', 'removeItem', 'switchMode', 'selectRoom', 'furnishRoom']);
  });
  it('the context names rooms and pieces by id, and lists the finishes', () => {
    const c = JSON.parse(buildCommandContext(project, withItems(), 'furnish', { kind: 'room', id: kitchen.id }, 'paint it').json);
    expect(c.rooms.map((r: any) => r.name).sort()).toEqual(['Bedroom', 'Kitchen']);
    expect(c.pieces[0].room).toBe('Bedroom');
    expect(c.floorFinishes.some((f: any) => f.id === 'floor-oak')).toBe(true);
    expect(c.selection).toEqual({ kind: 'room', id: kitchen.id });
  });
});

describe('finding rooms and pieces', () => {
  it('matches by id, name, part of a name, and the selection', () => {
    expect(findRoom(base, kitchen.id)?.name).toBe('Kitchen');
    expect(findRoom(base, 'kitchen')?.id).toBe(kitchen.id);
    expect(findRoom(base, 'the bedroom')?.id).toBe(bedroom.id);
    expect(findRoom(base, 'selected', bedroom.id)?.id).toBe(bedroom.id);
    expect(findRoom(base, 'garage')).toBeUndefined();
    const L = withItems();
    expect(findPiece(L, project, 'sofa')?.catalogueId).toBe('sofa-3');
    expect(findPiece(L, project, 'this', L.items[1].id)?.catalogueId).toBe('armchair');
  });
});

describe('planActions', () => {
  const run = (actions: Partial<Action>[], L = withItems(), sel = {}) => planActions(L, project, actions as Action[], sel);

  it('paints walls: a palette colour becomes its paint id, other colours stay hex', () => {
    const p = run([{ type: 'setWallColour', room: 'Kitchen', hex: '#b7c2a7', name: 'Sage green' }, { type: 'setWallColour', room: 'bedroom', hex: '#123456', name: 'Midnight' }]);
    expect(p.level.rooms.find((r) => r.name === 'Kitchen')!.wallFinish).toBe('paint-sage');
    expect(p.level.rooms.find((r) => r.name === 'Bedroom')!.wallFinish).toBe('#123456');
    expect(p.done[0]).toBe('Painted Kitchen walls Sage green');
  });

  it('sets floors from the finish list only, with a pattern only on wood', () => {
    const p = run([
      { type: 'setFloorFinish', room: 'Kitchen', finishId: 'floor-oak', pattern: 'herringbone' },
      { type: 'setFloorFinish', room: 'Bedroom', finishId: 'floor-carpet-grey', pattern: 'herringbone' },
      { type: 'setFloorFinish', room: 'Bedroom', finishId: 'lava' },
    ]);
    const k = p.level.rooms.find((r) => r.name === 'Kitchen')!;
    const b = p.level.rooms.find((r) => r.name === 'Bedroom')!;
    expect([k.floorFinish, k.floorPattern]).toEqual(['floor-oak', 'herringbone']);
    expect([b.floorFinish, b.floorPattern]).toEqual(['floor-carpet-grey', undefined]);
    expect(p.skipped.length).toBe(1);
  });

  it('keeps the laying pattern and direction when the new floor is also wood', () => {
    const L = withItems();
    const k = L.rooms.find((r) => r.name === 'Kitchen')!;
    k.floorFinish = 'floor-oak';
    k.floorPattern = 'herringbone';
    k.floorAngle = 45;
    const p = run([{ type: 'setFloorFinish', room: 'Kitchen', finishId: 'floor-walnut' }], L);
    const after = p.level.rooms.find((r) => r.name === 'Kitchen')!;
    expect([after.floorFinish, after.floorPattern, after.floorAngle]).toEqual(['floor-walnut', 'herringbone', 45]);
    const tiled = run([{ type: 'setFloorFinish', room: 'Kitchen', finishId: 'floor-carpet-grey' }], L).level.rooms.find((r) => r.name === 'Kitchen')!;
    expect([tiled.floorPattern, tiled.floorAngle]).toEqual([undefined, undefined]);
  });

  it('skips a request for a room or colour that is not there, and changes nothing', () => {
    const L = withItems();
    const p = run([{ type: 'setWallColour', room: 'Garage', hex: '#b7c2a7' }, { type: 'setWallColour', room: 'Kitchen' }], L);
    expect(p.level).toBe(L);
    expect(p.done).toEqual([]);
    expect(p.skipped.length).toBe(2);
  });

  it('adds a piece beside another one, inside the room and clear of it', () => {
    const L = withItems();
    const p = run([{ type: 'addItem', catalogueId: 'table-coffee', near: L.items[0].id }], L);
    expect(p.level.items.length).toBe(3);
    const added = p.level.items[2];
    expect(added.pos.x).toBeGreaterThan(3050);
    expect(p.done[0]).toContain('Added a');
  });

  it('adds to a named room, and says so when there is no space or no such piece', () => {
    const p = run([{ type: 'addItem', catalogueId: 'desk', room: 'Kitchen' }, { type: 'addItem', catalogueId: 'dragon', room: 'Kitchen' }, { type: 'addItem', catalogueId: 'desk' }]);
    expect(p.level.items.length).toBe(3);
    expect(findRoom(p.level, 'Kitchen')).toBeTruthy();
    expect(p.level.items[2].pos.x).toBeLessThan(3000);
    expect(p.skipped.length).toBe(2);
  });

  it('moves, turns and removes pieces, but not locked or walled-in moves', () => {
    const L = withItems();
    const [sofa, chair] = L.items;
    const p = run([
      { type: 'moveItem', item: sofa.id, direction: 'left', distanceMm: 200 },
      { type: 'rotateItem', item: chair.id, degrees: 90 },
      { type: 'moveItem', item: chair.id, direction: 'right', distanceMm: 3000 }, // into the wall: refused
      { type: 'removeItem', item: sofa.id },
    ], L);
    expect(p.done.length).toBe(3);
    expect(p.skipped.length).toBe(1);
    expect(p.skipped[0]).toMatch(/Did not move/);
    expect(p.level.items.length).toBe(1);
    expect(p.level.items[0].rotationDeg).toBe(90);
    const locked = structuredClone(L);
    locked.items[0].locked = true;
    expect(run([{ type: 'removeItem', item: locked.items[0].id }, { type: 'moveItem', item: locked.items[0].id, direction: 'up' }], locked).skipped.length).toBe(2);
  });

  it('hands switchMode, selectRoom and furnishRoom back to the caller', () => {
    const p = run([{ type: 'switchMode', mode: '3d' }, { type: 'selectRoom', room: 'Kitchen' }, { type: 'furnishRoom', room: 'Kitchen', prompt: 'x' }]);
    expect(p.ui.length).toBe(3);
    expect(p.done).toEqual([]);
  });
});

function mock(answer: unknown): ClaudeClient & { calls: any[] } {
  const calls: any[] = [];
  return { calls, beta: { messages: { create: async (p: any) => (calls.push(p), { content: [{ type: 'text', text: JSON.stringify(answer) }], stop_reason: 'end_turn' }) } } };
}

describe('runAsk: one undo step and a message with Undo', () => {
  beforeEach(() => {
    useStore.setState({ toasts: [] });
    useStore.getState().loadProject(structuredClone(project));
    useStore.getState().setLevel(project.levels[0].id);
  });
  const lastToast = () => useStore.getState().toasts.at(-1)!;

  it('paints the kitchen walls, then Undo puts them back', async () => {
    const m = mock({ reply: 'Painted.', actions: [{ type: 'setWallColour', room: 'Kitchen', hex: '#b7c2a7', name: 'Sage green' }, { type: 'setFloorFinish', room: 'Kitchen', finishId: 'floor-oak', pattern: null }] });
    commandTestHooks.client = m;
    const before = useStore.getState().past.length;
    await runAsk('paint the kitchen walls sage and put oak on the floor');
    expect(m.calls[0].model).toBe('claude-sonnet-5-5');
    const room = () => useStore.getState().project.levels[0].rooms.find((r) => r.name === 'Kitchen')!;
    expect(room().wallFinish).toBe('paint-sage');
    expect(room().floorFinish).toBe('floor-oak');
    expect(useStore.getState().past.length).toBe(before + 1);
    expect(lastToast().text).toContain('Painted Kitchen walls Sage green');
    expect(lastToast().action?.label).toBe('Undo');
    lastToast().action!.run();
    expect(room().wallFinish).toBeUndefined();
    expect(room().floorFinish).toBeUndefined();
  });

  it('with nothing it can do, it says why and changes nothing', async () => {
    commandTestHooks.client = mock({ reply: 'I cannot knock walls down.', actions: [] });
    const before = useStore.getState().past.length;
    await runAsk('knock down the wall');
    expect(useStore.getState().past.length).toBe(before);
    expect(lastToast().text).toContain('cannot knock walls down');
    expect(lastToast().tone).toBe('warn');
  });

  it('a failing request becomes a plain message', async () => {
    commandTestHooks.client = { beta: { messages: { create: async () => ({ content: [{ type: 'text', text: 'not json' }] }) } } };
    await runAsk('anything');
    expect(lastToast().text).toMatch(/could not read/);
  });
});
