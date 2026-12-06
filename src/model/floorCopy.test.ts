import { describe, expect, it } from 'vitest';
import { copyFloorToRooms, floorLookOf } from './floorCopy';
import { renameScheme } from './finishSchemes';
import { buildSeedProject } from './seed';
import type { Level, Room } from './types';

const room = (name: string, extra: Partial<Room> = {}): Room => ({ id: `r-${name}`, name, boundary: [], ...extra }) as unknown as Room;

describe('use this floor in every room', () => {
  it('copies finish, pattern and direction to every other room', () => {
    const level = { rooms: [room('Reception', { floorFinish: 'floor-walnut', floorPattern: 'herringbone', floorAngle: 45 }), room('Bedroom 1'), room('Bedroom 2', { floorFinish: 'floor-oak', floorAngle: 90 })] } as Level;
    const look = floorLookOf(level.rooms[0]);
    expect(look).toEqual({ finish: 'floor-walnut', pattern: 'herringbone', angle: 45 });
    expect(copyFloorToRooms([level], 'r-Reception', look)).toBe(2);
    for (const r of level.rooms) expect(floorLookOf(r)).toEqual(look);
    expect(level.rooms[2].floorAngle).toBe(45);
  });

  it('writes the default finish explicitly, and drops pattern and angle for a non-wood floor', () => {
    const level = { rooms: [room('Bathroom'), room('Hall', { floorFinish: 'floor-oak', floorPattern: 'chevron', floorAngle: 90 })] } as Level;
    const look = floorLookOf(level.rooms[0]);
    expect(look.pattern).toBeUndefined();
    expect(look.finish).not.toBe('');
    copyFloorToRooms([level], 'r-Bathroom', look);
    expect(level.rooms[1].floorFinish).toBe(look.finish);
    expect(level.rooms[1].floorPattern).toBeUndefined();
    expect(level.rooms[1].floorAngle).toBeUndefined();
  });

  it('leaves walls, ceiling and woodwork alone', () => {
    const level = { rooms: [room('A', { floorFinish: 'floor-walnut' }), room('B', { wallFinish: 'paint-sage', ceilingFinish: '#eeeeee', woodworkColor: '#111111' })] } as Level;
    copyFloorToRooms([level], 'r-A', floorLookOf(level.rooms[0]));
    expect(level.rooms[1]).toMatchObject({ wallFinish: 'paint-sage', ceilingFinish: '#eeeeee', woodworkColor: '#111111', floorFinish: 'floor-walnut' });
  });

  it('reaches every floor of the seed flat', () => {
    const p = buildSeedProject();
    const src = p.levels.flatMap((l) => l.rooms)[0];
    src.floorFinish = 'floor-walnut';
    src.floorPattern = 'chevron';
    const n = copyFloorToRooms(p.levels, src.id, floorLookOf(src));
    expect(n).toBeGreaterThan(3);
    for (const r of p.levels.flatMap((l) => l.rooms)) expect(r.floorFinish).toBe('floor-walnut');
  });

  it('renames a scheme and ignores a blank name', () => {
    const s = { id: 's', name: 'Old', rooms: {} };
    renameScheme(s, '  New  ');
    expect(s.name).toBe('New');
    renameScheme(s, '   ');
    expect(s.name).toBe('New');
  });
});
