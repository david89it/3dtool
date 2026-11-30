import { describe, expect, it } from 'vitest';
import type { Level, Project } from '../model/types';
import { addWall, defaultWallProps } from '../geometry/wallGraph';
import { syncRooms } from '../geometry/rooms';
import { blankLevel } from '../geometry/testUtils';
import { findCatalogueItem, newPlacedItem } from '../catalogue/catalogue';
import { buildLookbook, formatPrice, linkParts } from './data';

function project(): Project {
  const L: Level = blankLevel();
  const p = defaultWallProps();
  addWall(L, { x: 0, y: 0 }, { x: 4000, y: 0 }, p);
  addWall(L, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, p);
  addWall(L, { x: 4000, y: 3000 }, { x: 0, y: 3000 }, p);
  addWall(L, { x: 0, y: 3000 }, { x: 0, y: 0 }, p);
  syncRooms(L);
  L.rooms[0].name = 'Living room';
  L.rooms[0].floorFinish = 'floor-herringbone';
  L.rooms[0].wallFinish = 'wall-sage';
  const proj: Project = { version: 1, name: 'Our flat', levels: [L], catalogueOverrides: [] };
  const at = (id: string, x: number, y: number) => newPlacedItem(findCatalogueItem(proj, id)!, { x, y });
  const sofa = { ...at('sofa-2', 1500, 600), price: 1250, link: 'https://www.example.com/sofa' };
  L.items = [sofa, at('chair-dining', 3000, 2000), at('chair-dining', 3200, 2000), { ...at('armchair', 9000, 9000) }];
  return proj;
}

describe('look-book data', () => {
  it('describes finishes and furniture per room', () => {
    const rooms = buildLookbook(project(), 'metric');
    expect(rooms).toHaveLength(1);
    const r = rooms[0];
    expect(r.name).toBe('Living room');
    expect(r.floor.name).toBe('Herringbone oak');
    expect(r.walls.map((w) => w.name)).toEqual(['Sage']);
    // The armchair is outside the room, so it is not listed.
    expect(r.items.map((i) => i.name)).toEqual(['2-seat sofa', 'Dining chair']);
    expect(r.items.find((i) => i.name === 'Dining chair')!.count).toBe(2);
  });

  it('shows a price and link only when she entered them', () => {
    const [r] = buildLookbook(project(), 'metric');
    const sofa = r.items.find((i) => i.name === '2-seat sofa')!;
    expect(sofa.price).toBe(1250);
    expect(sofa.linkLabel).toBe('example.com');
    const chair = r.items.find((i) => i.name === 'Dining chair')!;
    expect(chair.price).toBeUndefined();
    expect(chair.link).toBeUndefined();
  });

  it('only links http and https addresses', () => {
    expect(linkParts('javascript:alert(1)')).toBeUndefined();
    expect(linkParts('not a link')).toBeUndefined();
    expect(linkParts('https://shop.test/a?b=1')?.label).toBe('shop.test');
  });

  it('formats prices', () => {
    expect(formatPrice(1250)).toBe('£1,250');
    expect(formatPrice(49.5)).toBe('£49.50');
  });

  it('picks up a feature wall colour on one face', () => {
    const proj = project();
    const wall = proj.levels[0].walls[0];
    // Which side faces the room depends on the wall's direction; set both and expect two colours.
    wall.faces = { L: 'wall-blue-grey', R: 'wall-blue-grey' };
    const [r] = buildLookbook(proj, 'metric');
    expect(r.walls.map((w) => w.name).sort()).toEqual(['Blue-grey', 'Sage']);
  });
});
