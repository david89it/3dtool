import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './items';
import { effectiveDims, footprint, footprintCentre, itemParts, newPlacedItem, isFloorObstacle } from './catalogue';
import { THROW_100_IN } from './data/av';

const cat = (id: string) => CATALOGUE.find((c) => c.id === id)!;

describe('catalogue', () => {
  it('has at least 60 items with unique ids, and the must-have items', () => {
    expect(CATALOGUE.length).toBeGreaterThanOrEqual(60);
    expect(new Set(CATALOGUE.map((c) => c.id)).size).toBe(CATALOGUE.length);
    for (const id of ['bed-single', 'bed-double', 'bed-king', 'bed-murphy', 'bed-bunk', 'sofa-bed', 'sofa-2', 'sofa-3', 'armchair', 'sofa-corner', 'table-round', 'table-dining', 'table-extendable', 'desk', 'desk-foldown', 'wardrobe-hinged', 'wardrobe-sliding', 'cupboard-eaves', 'shelving-alcove', 'drawers-chest', 'utility-tall', 'utility-drawer', 'shoe-cabinet', 'kitchen-base-600', 'kitchen-wall', 'kitchen-tall', 'kitchen-sink', 'kitchen-hob', 'kitchen-oven', 'fridge-freezer', 'dishwasher', 'washer-dryer', 'kitchen-island', 'kitchen-peninsula', 'breakfast-bar', 'bath', 'shower-tray', 'basin', 'wc', 'towel-rail', 'radiator', 'boiler-cupboard', 'fireplace', 'chimney-breast', 'rug', 'lamp-floor', 'plant-large', 'tv-unit', 'piano-upright', 'bike-rack', 'bench-seat', 'bookcase-surround', 'bath-japanese']) {
      expect(cat(id), id).toBeTruthy();
    }
  });

  it('every item has parts and sane default sizes', () => {
    for (const c of CATALOGUE) {
      expect(c.geometry.length, c.id).toBeGreaterThan(0);
      expect(c.defaultDims.w, c.id).toBeGreaterThan(0);
    }
  });

  it('a deployed Murphy bed grows forward from the wall, back edge fixed', () => {
    const c = cat('bed-murphy');
    const it0 = newPlacedItem(c, { x: 1000, y: 225 }, 0); // back against y = 0
    expect(footprint(it0, c)[0].y).toBeCloseTo(0, 6);
    const dep = { ...it0, state: 'deployed' };
    expect(effectiveDims(dep, c).d).toBe(2150);
    expect(footprint(dep, c)[0].y).toBeCloseTo(0, 6);
    expect(footprintCentre(dep, c).y).toBeCloseTo(1075, 6);
  });

  it('the Studio MORPHY sideways wall bed uses the maker\'s stated sizes and link', () => {
    const c = cat('bed-murphy-studio-h');
    expect(c.defaultDims).toEqual({ w: 2000, d: 400, h: 1385 });
    expect(c.states?.deployed.dims.d).toBe(1500);
    expect(c.price).toBe(1299);
    expect(c.source?.url).toContain('wallbedking.co.uk');
    const it0 = newPlacedItem(c, { x: 1000, y: 200 }, 0);
    const dep = { ...it0, state: 'deployed' };
    expect(footprint(dep, c)[0].y).toBeCloseTo(0, 6); // folds out from the wall
    expect(footprintCentre(dep, c).y).toBeCloseTo(750, 6);
  });

  it('the Studio MORPHY upright wall bed uses the maker\'s stated sizes and folds out from the wall', () => {
    const c = cat('bed-murphy-studio-v');
    expect(c.defaultDims).toEqual({ w: 1450, d: 400, h: 1935 });
    expect(c.states?.deployed.dims).toEqual({ w: 1450, d: 2050, h: 1935 });
    expect(c.price).toBe(1299);
    expect(c.source?.url).toContain('format=vertical');
    expect(c.source?.sizeConfidence).toBe('stated');
    const it0 = newPlacedItem(c, { x: 1000, y: 200 }, 0);
    const dep = { ...it0, state: 'deployed' };
    expect(footprint(dep, c)[0].y).toBeCloseTo(0, 6);
    expect(footprintCentre(dep, c).y).toBeCloseTo(1025, 6);
    // Narrower but taller than the sideways one, and it needs more room in front.
    expect(c.defaultDims.w).toBeLessThan(cat('bed-murphy-studio-h').defaultDims.w);
    expect(c.defaultDims.h).toBeGreaterThan(cat('bed-murphy-studio-h').defaultDims.h);
  });

  it('has the owners\' own sound and screen kit, with the sizes they gave', () => {
    const size = (id: string) => {
      const d = cat(id).defaultDims;
      return [d.w, d.d, d.h];
    };
    expect(size('speaker-kef-q1')).toEqual([180, 271, 302]);
    expect(size('sub-cambridge-sx120')).toEqual([300, 340, 330]);
    expect(size('amp-marantz-m1')).toEqual([217, 245, 86]);
    expect(size('turntable')).toEqual([450, 350, 130]);
    expect(size('projector-hisense-m2-pro')).toEqual([140, 140, 170]);
    expect(size('speaker-stand')[2]).toBe(600);
    expect(cat('tv-lg-c9-wall').defaultDims.w).toBe(1228);
    expect(cat('tv-lg-c9-wall').mount).toBe('wall');
    expect(cat('tv-lg-c9-stand').defaultDims).toEqual({ w: 1228, d: 250, h: 750 });
    for (const id of ['speaker-kef-q1', 'sub-cambridge-sx120', 'amp-marantz-m1', 'turntable', 'projector-hisense-m2-pro', 'tv-lg-c9-stand']) {
      const c = cat(id);
      expect(c.category).toBe('av');
      expect(c.measureNote).toMatch(/Approximate/);
      expect(newPlacedItem(c, { x: 0, y: 0 }, 0).estimated).toBe(true); // marked "measure" until she confirms
    }
    expect(cat('speaker-kef-q1').name).toBe('KEF Q1 bookshelf speaker');
  });

  it('a 100-inch picture from the Hisense M2 Pro needs the lens about 2.65 m from the screen', () => {
    const pr = cat('projector-hisense-m2-pro');
    const scr = cat('screen-projection-100');
    expect(THROW_100_IN).toBe(2657); // 2214 mm x 1.2
    expect(pr.clearance[0]).toMatchObject({ side: 'front', ideal: THROW_100_IN });
    expect(scr.clearance[0]).toMatchObject({ side: 'front', ideal: THROW_100_IN });
    const image = scr.geometry.find((p) => p.colorToken === 'white')!;
    expect(image.size[0]).toBe(2214);
    expect(image.size[1]).toBe(1245);
    expect(image.size[0] / image.size[1]).toBeCloseTo(16 / 9, 2);
  });

  it('the Warren sofa bed uses the maker\'s stated sizes and link', () => {
    const c = cat('sofa-bed-warren');
    expect(c.defaultDims).toEqual({ w: 1800, d: 960, h: 820 });
    expect(c.states?.bed.dims.d).toBe(2250);
    expect(c.price).toBe(3848);
    expect(c.source?.url).toContain('rowenandwren.co.uk');
    const bed = { ...newPlacedItem(c, { x: 1000, y: 480 }, 0), state: 'bed' };
    expect(footprint(bed, c)[0].y).toBeCloseTo(0, 6); // pulls out from the back wall
    expect(footprintCentre(bed, c).y).toBeCloseTo(1125, 6);
  });

  it('scales parts when resized and rotates the footprint', () => {
    const c = cat('table-dining');
    const t = { ...newPlacedItem(c, { x: 0, y: 0 }, 90), dims: { w: 2000, d: 900, h: 750 } };
    const top = itemParts(t, c)[0];
    expect(top.size[0]).toBeCloseTo(2000, 6);
    const fp = footprint(t, c);
    const xs = fp.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(900, 6); // rotated 90: width runs along y
  });

  it('rugs and wall cupboards are not floor obstacles', () => {
    expect(isFloorObstacle(newPlacedItem(cat('rug'), { x: 0, y: 0 }), cat('rug'))).toBe(false);
    expect(isFloorObstacle(newPlacedItem(cat('kitchen-wall'), { x: 0, y: 0 }), cat('kitchen-wall'))).toBe(false);
    expect(isFloorObstacle(newPlacedItem(cat('sofa-3'), { x: 0, y: 0 }), cat('sofa-3'))).toBe(true);
  });
});

describe('handed pieces', () => {
  it('a mirrored corner sofa has its chaise on the other side', async () => {
    const { CATALOGUE } = await import('./items');
    const cat = CATALOGUE.find((c) => c.id === 'sofa-corner')!;
    expect(cat.handed).toBeTruthy();
    const base = newPlacedItem(cat, { x: 0, y: 0 });
    const a = itemParts(base, cat).map((p) => p.pos[0]);
    const b = itemParts({ ...base, params: { mirror: 1 } }, cat).map((p) => p.pos[0]);
    expect(b).toEqual(a.map((x) => -x));
    expect(Math.max(...a)).toBeGreaterThan(0);
  });
});
