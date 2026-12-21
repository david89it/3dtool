import { describe, expect, it } from 'vitest';
import type { Level, Project } from '../model/types';
import { blankLevel } from '../geometry/testUtils';
import { syncRooms } from '../geometry/rooms';
import { newPlacedItem } from '../catalogue/catalogue';
import { findCatalogueItem } from '../catalogue/catalogue';
import { addMarkupNote, addStroke, setMarkupNoteDone } from '../model/markup';
import { buildMarkupText, nearestThing, roomAt } from './markupText';

/** A 4 m x 4 m room named Lounge with a sofa in one corner and a door in the south wall. */
function room(): { project: Project; level: Level } {
  const L = blankLevel();
  L.name = 'Ground floor';
  const pts = [
    { x: 0, y: 0 },
    { x: 4000, y: 0 },
    { x: 4000, y: 4000 },
    { x: 0, y: 4000 },
  ];
  L.nodes = pts.map((pos, i) => ({ id: `n${i}`, pos }));
  L.walls = pts.map((_, i) => ({ id: `w${i}`, a: `n${i}`, b: `n${(i + 1) % 4}`, thickness: 100, kind: 'internal', structural: 'nonLoadBearing', openings: [] }) as unknown as Level['walls'][number]);
  L.walls[2].openings.push({ id: 'o1', type: 'door', offset: 500, width: 800, height: 2000, sill: 0 });
  syncRooms(L);
  L.rooms[0].name = 'Lounge';
  const cat = findCatalogueItem({ catalogueOverrides: [] }, 'sofa-2')!;
  const sofa = newPlacedItem(cat, { x: 1000, y: 1000 });
  L.items.push(sofa);
  const project = { version: 1, name: 'My flat', levels: [L], catalogueOverrides: [] } as unknown as Project;
  return { project, level: L };
}

describe('the message that goes with a marked-up plan', () => {
  it('finds the room a point is in', () => {
    const { level } = room();
    expect(roomAt(level, { x: 2000, y: 2000 })).toBe('Lounge');
    expect(roomAt(level, { x: 9000, y: 9000 })).toBeUndefined();
  });

  it('names the nearest piece or door within 600 mm, otherwise nothing', () => {
    const { project, level } = room();
    const cat = findCatalogueItem(project, 'sofa-2')!;
    expect(nearestThing(level, project, { x: 1000, y: 1000 })).toBe(cat.name);
    expect(nearestThing(level, project, { x: 3100, y: 3800 })).toBe('the door');
    expect(nearestThing(level, project, { x: 3000, y: 2500 })).toBeUndefined();
  });

  it('lists open comments with room and what is near, skips done ones, and counts marks', () => {
    const { project, level } = room();
    const cat = findCatalogueItem(project, 'sofa-2')!;
    addMarkupNote(level, { x: 1000, y: 1000 }, 'Move this to the window?', '#d92d20');
    addMarkupNote(level, { x: 3000, y: 2500 }, 'Paint here', '#d92d20');
    const done = addMarkupNote(level, { x: 3000, y: 2600 }, 'Old idea', '#d92d20')!;
    setMarkupNoteDone(level, done.id, true);
    addStroke(level, [0, 0, 10, 10], '#000', 10);
    addStroke(level, [0, 0, 20, 20], '#000', 10);
    const t = buildMarkupText(project, level);
    expect(t).toContain('Project: My flat');
    expect(t).toContain('Floor: Ground floor');
    expect(t).toContain('Layout: Layout A');
    expect(t).toContain(`1. Move this to the window? (Lounge, near ${cat.name})`);
    expect(t).toContain('2. Paint here (Lounge)');
    expect(t).not.toContain('Old idea');
    expect(t).toContain('are 2 freehand marks');
  });

  it('says so when there are no comments or marks', () => {
    const { project, level } = room();
    const t = buildMarkupText(project, level);
    expect(t).toContain('No numbered comments.');
    expect(t).toContain('No freehand marks.');
  });
});
