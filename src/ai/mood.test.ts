import { beforeEach, describe, expect, it } from 'vitest';
import { newPlacedItem, findCatalogueItem } from '../catalogue/catalogue';
import { useStore } from '../model/store';
import { applyMood, moodSchema, moodTargets, parseMood, snapPaint } from './moodModel';
import { twoRoomLevel, projectOf } from './aiFixtures';
import { cancelMood, keepMood, moodTestHooks, showMood, startMood } from './moodRequest';
import { useAiUi, type MoodPicture } from './aiUi';
import type { ClaudeClient } from './claudeClient';

const answer = {
  name: 'Sage and oak',
  summary: 'Calm, natural and a little earthy.',
  palette: [{ name: 'Sage', hex: '#b7c2a7' }, { name: 'Oak', hex: '#b98f5e' }, { name: 'Bad', hex: 'nope' }],
  walls: { name: 'Sage green', hex: '#B7C2A7' },
  ceiling: { name: 'Soft white', hex: '#f4f3ef' },
  woodwork: null,
  floorId: 'floor-herringbone',
  floorPattern: 'herringbone',
  fabrics: [{ name: 'Rust', hex: '#b5593f' }, { name: 'Cream', hex: '#f1e8cf' }],
};

describe('parseMood', () => {
  it('reads a good answer, drops bad swatches, lowercases hex', () => {
    const m = parseMood(answer);
    expect(m.walls.hex).toBe('#b7c2a7');
    expect(m.palette.length).toBe(2);
    expect(m.woodwork).toBeNull();
    expect(m.floorPattern).toBe('herringbone');
  });
  it('ignores an unknown floor, and a pattern on a floor that is not wood', () => {
    expect(parseMood({ ...answer, floorId: 'floor-lava' }).floorId).toBe('');
    expect(parseMood({ ...answer, floorId: 'floor-carpet-grey' }).floorPattern).toBeNull();
  });
  it('needs a wall colour', () => {
    expect(() => parseMood({ ...answer, walls: { name: 'x', hex: 'red' } })).toThrow(/wall colour/);
    expect(() => parseMood(null)).toThrow();
  });
  it('the schema only offers the existing floor finishes and patterns', () => {
    const s = moodSchema() as any;
    expect(s.properties.floorId.enum).toContain('floor-oak');
    expect(s.properties.floorId.enum).not.toContain('floor-lava');
    expect(s.properties.floorPattern.anyOf[0].enum).toEqual(['straight', 'wide', 'herringbone', 'chevron', 'parquet']);
  });
  it('a palette colour becomes its paint id', () => {
    expect(snapPaint('#B7C2A7')).toBe('paint-sage');
    expect(snapPaint('#123456')).toBe('#123456');
  });
});

describe('applyMood', () => {
  const base = twoRoomLevel();
  const project = projectOf(base);
  const withSofa = () => {
    const L = structuredClone(base);
    L.items.push(newPlacedItem(findCatalogueItem(project, 'sofa-3')!, { x: 4500, y: 800 }), newPlacedItem(findCatalogueItem(project, 'table-coffee')!, { x: 4500, y: 1800 }));
    L.rooms.push({ ...L.rooms[0], id: 'bath', name: 'Bathroom', boundary: [] });
    return L;
  };

  it('colours one room: walls, ceiling, floor with its pattern, and the sofa but not the table', () => {
    const L = withSofa();
    const bedroom = L.rooms.find((r) => r.name === 'Bedroom')!;
    const t = moodTargets(L, project, bedroom.id);
    expect(t.roomIds).toEqual([bedroom.id]);
    expect(t.itemIds.length).toBe(1);
    const r = applyMood(L, parseMood(answer), t);
    expect(r).toEqual({ rooms: 1, pieces: 1 });
    expect(bedroom).toMatchObject({ wallFinish: 'paint-sage', ceilingFinish: 'paint-chalk-white', floorFinish: 'floor-herringbone', floorPattern: 'herringbone' });
    expect(L.items[0].tint).toBe('#b5593f');
    expect(L.items[1].tint).toBeUndefined();
    expect(L.rooms.find((x) => x.name === 'Kitchen')!.wallFinish).toBeUndefined();
  });

  it('the whole floor skips bathrooms, which keep their tiles', () => {
    const L = withSofa();
    const t = moodTargets(L, project, null);
    expect(t.roomIds.length).toBe(2);
    expect(t.roomIds).not.toContain('bath');
  });

  it('a non-wood floor clears the pattern', () => {
    const L = withSofa();
    const k = L.rooms.find((r) => r.name === 'Kitchen')!;
    k.floorPattern = 'chevron';
    applyMood(L, parseMood({ ...answer, floorId: 'floor-tile-white', floorPattern: null }), moodTargets(L, project, k.id));
    expect(k.floorFinish).toBe('floor-tile-white');
    expect(k.floorPattern).toBeUndefined();
  });
});

const pic: MoodPicture = { b64: 'AAAA', mime: 'image/jpeg', thumb: 'data:image/jpeg;base64,AAAA' };

function mock(a: unknown): ClaudeClient & { calls: any[] } {
  const calls: any[] = [];
  return { calls, beta: { messages: { create: async (p: any) => (calls.push(p), { content: [{ type: 'text', text: JSON.stringify(a) }], stop_reason: 'end_turn' }) } } };
}

describe('the moodboard preview: before, after, keep, cancel', () => {
  const project = projectOf(twoRoomLevel());
  const bedroomId = () => useStore.getState().project.levels[0].rooms.find((r) => r.name === 'Bedroom')!.id;
  const bedroom = () => useStore.getState().project.levels[0].rooms.find((r) => r.name === 'Bedroom')!;
  beforeEach(() => {
    useStore.setState({ toasts: [] });
    useStore.getState().loadProject(structuredClone(project));
    useStore.getState().setLevel(project.levels[0].id);
    useAiUi.getState().setMood(null);
  });

  it('sends the photo and the rooms, applies as one step with a thumbnail and a saved scheme, and toggles before and after', async () => {
    const client = mock(answer);
    moodTestHooks.client = client;
    const before = useStore.getState().past.length;
    await startMood(pic, bedroomId());
    const req = client.calls[0];
    expect(req.messages[0].content[0]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } });
    expect(req.messages[0].content[1].text).toContain('Bedroom');
    expect(req.output_config.format.type).toBe('json_schema');
    expect(req.model).toBe('claude-sonnet-5-5');
    expect(useStore.getState().past.length).toBe(before + 1);
    expect(bedroom().wallFinish).toBe('paint-sage');
    const p = useStore.getState().project;
    expect(p.moodboards?.[0]).toMatchObject({ name: 'Sage and oak', thumb: pic.thumb });
    expect(p.schemes?.[0].name).toBe('Photo: Sage and oak');
    expect(showMood('before')).toBe(true);
    expect(bedroom().wallFinish).toBeUndefined();
    expect(showMood('after')).toBe(true);
    expect(bedroom().wallFinish).toBe('paint-sage');
  });

  it('cancel puts everything back and forgets the step; keep leaves it and says Undo', async () => {
    moodTestHooks.client = mock(answer);
    await startMood(pic, null);
    cancelMood();
    expect(bedroom().wallFinish).toBeUndefined();
    expect(useStore.getState().project.moodboards ?? []).toEqual([]);
    expect(useStore.getState().future.length).toBe(0);
    expect(useAiUi.getState().mood).toBeNull();

    await startMood(pic, bedroomId());
    showMood('before');
    keepMood();
    expect(bedroom().wallFinish).toBe('paint-sage');
    expect(useAiUi.getState().mood).toBeNull();
    const t = useStore.getState().toasts.at(-1)!;
    expect(t.text).toContain('Sage and oak');
    t.action!.run();
    expect(bedroom().wallFinish).toBeUndefined();
  });

  it('other edits bury the step: toggling then fails safely', async () => {
    moodTestHooks.client = mock(answer);
    await startMood(pic, bedroomId());
    useStore.getState().editLevel('Other', (L) => void (L.rooms[0].name = 'Renamed'));
    expect(showMood('before')).toBe(false);
  });
});
