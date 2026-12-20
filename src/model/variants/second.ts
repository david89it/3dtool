// Second floor, architect pass: Bedroom 2 at the back is the guest room (2.7 x 3.35 m), Bedroom 1 at
// the front. Inside faces, guest room: x 0 to 2810, y 0 to 3350, chimney breast on the left wall
// (320 deep, y 1010 to 2620), window in the back wall, door at the south end of the right wall.
// Bedroom 1: breast y 4480 to 5870, a notch at the north-east corner (the cupboard under the loft stair).
//
// `secondFloorBase` is the architecture; reasoning in docs/variants/architect-brief.md.

import type { Level } from '../types';
import { CATALOGUE } from '../../catalogue/items';
import { Builder, breastRange, paint, verticalWallX } from './kit';
import type { IdeaDef } from './types';

/** Where things are, for anyone placing furniture against the same faces. */
export const SECOND = {
  guest: { x0: 0, x1: 2720, y0: 0, y1: 3350 },
  /** The vertical wall bed on the right-hand wall: 1.5 m along it, 0.4 m deep folded, about 2.05 m out when down. */
  wallBed: { y0: 750, y1: 2250, foldedDepth: 400, openDepth: 2050 },
  breastDepth: 320,
  understairs: { x0: 3847, x1: 4520, y0: 3151, y1: 4523, doorY: 4580 },
} as const;

const WALL_BED =
  'Wall bed: the cabinet is floor-supported and fixed to the wall; the right-hand wall is a thin partition, so it needs solid timber behind it (noggins) and a check on sound. The bed is the vertical Studio MORPHY (1.45 m wide, 0.4 m deep folded, 2.05 m out when down); a stand-in of about the same size is used only if it is missing from the catalogue.';

/** The vertical wall bed piece: the owners' vertical Studio MORPHY when it is in the catalogue, else a stand-in of about the same size. */
function verticalBedId(): string {
  return CATALOGUE.some((c) => c.id === 'bed-murphy-studio-v') ? 'bed-murphy-studio-v' : 'bed-murphy';
}

/** The architecture of the second floor. Returns the builder before `finish()`. */
export function secondFloorBase(main: Level): Builder {
  const b = new Builder(main);
  // Measured: the guest room's right-hand wall is at x 2770 (2860 in the first estimate) and its breast is y 1000 to 2350;
  // Bedroom 1's breast is y 4380 to 6020. Read them from the level so a re-measured plan still fits.
  const wallX = verticalWallX(b, [2800, 1500], 2860, 150);
  const x1 = wallX - 50;
  const [gb0, gb1] = breastRange(b.L, 1700, [1000, 2350]);
  const [bb0, bb1] = breastRange(b.L, 5200, [4380, 6020]);
    // Guest room: vertical wall bed on the right-hand wall (its down footprint is a strip that points at the middle of the
  // room, so the window end and the door end both stay free), a wardrobe in each chimney alcove, a desk under the window.
  // The alcoves are flat wall either side of the 320 mm breast, so the wardrobes stand 450 deep (130 mm proud of the breast,
  // enough for a rail turned front-to-back) and fill the alcove width.
  const bedId = verticalBedId();
  const bed = b.against('E', x1, (SECOND.wallBed.y0 + SECOND.wallBed.y1) / 2, bedId, { w: bedId === 'bed-murphy-studio-v' ? 1450 : 1500, d: SECOND.wallBed.foldedDepth });
  const wd = 450;
  b.against('W', 0, gb0 / 2, 'cupboard-alcove', { w: gb0, d: wd, h: 2300, finish: '#e9e1d2' });
  b.against('W', 0, (gb1 + SECOND.guest.y1) / 2, 'cupboard-alcove', { w: SECOND.guest.y1 - gb1, d: wd, h: 2300, finish: '#e9e1d2' });
  b.against('N', 0, 1450, 'desk', { w: 900, d: 500 });
  b.look([1400, 1700], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([1400, 1700], 'Guest room');
  // Bedroom 1: fitted wardrobes flush with the chimney breast, and the under-stair cupboard as panelled storage.
  // Bedroom 1 has the room for real wardrobes: 600 deep, the width of each alcove.
  b.against('W', 0, (3450 + bb0) / 2, 'wardrobe-hinged', { w: bb0 - 3450, d: 600, h: 2300, finish: '#e9e1d2' });
  b.against('W', 0, (bb1 + 6900) / 2, 'wardrobe-hinged', { w: 6900 - bb1, d: 600, h: 2300, finish: '#e9e1d2' });
  // The old 600 mm door at the foot of the cupboard becomes a panelled pair of leaves across the whole width.
  const u = SECOND.understairs;
  b.clearOpeningsAt([4240, u.doorY]);
  const door = b.door([(u.x0 + u.x1) / 2, u.doorY], u.x1 - u.x0, { style: 'bifold', height: 2100 });
  b.against('E', u.x1, 3800, 'shelving-alcove', { w: 1250, d: 350, h: 1700 });
  b.look([2000, 5300], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([4180, 3800], 'Under-stair storage');
  if (bed) {
    b.marker([1400, 1500], 'IDEA: a guest room that is a study by day and a double bed at night. The vertical wall bed lives on the right-hand wall and comes down along it, so the window end (the desk) and the door end stay free. Small wardrobes fill the chimney alcoves.');
    b.marker([2400, 1500], WALL_BED);
    b.marker([2700, 3000], 'The wall bed comes down 2.05 m into the room but stops about 0.35 m short of the wardrobes, and 0.3 m clear of the door\'s swing. Nothing stands in that strip. A horizontal wall bed (2.0 m wide, 1.5 m deep) would use the same wall but cut the room in two across its narrow width, so the vertical one wins.');
    b.marker([500, 1010], 'The alcoves are only 320 mm deep (the breast), too shallow to hang clothes. The wardrobes stand 450 mm deep, 130 mm proud of the breast, with the rail turned front-to-back, so a guest\'s clothes hang and the alcove looks built in. Bedroom 1 has room for 600 mm deep wardrobes.');
  }
  if (door) {
    b.marker([4180, 3500], 'IDEA: the 0.9 m² cupboard under the loft stair becomes proper panelled storage like the picture: a pair of flush leaves painted the wall colour, shelves down the long side. It is 1.4 m deep, so it holds the vacuum, the ironing board and boxes. The ceiling slopes under the stair: check the heights.');
  }
  return b;
}

const OAT = '#e6dcc8';
const BLUSH = '#ebd0cc';
const TEAK = '#9a6a3f';

/**
 * The architect's second floor, finished in place. Guest room: a study by day (a desk under the window, teak shelving beside it, a
 * chair tucked in, the vertical Studio MORPHY on the right-hand wall), wall-coloured wardrobes in the alcoves. Bedroom 1: blush walls
 * like Ridge Road, a double bed with its head on the north wall, teak drawers, a kilim, and the stair cupboard
 * as painted panelled storage.
 */
export function secondFloorFinished(main: Level): Builder {
  const b = secondFloorBase(main);
  const L = b.L;
  // ---- Guest room: Oat walls, pale oak, the wardrobes in the wall colour.
  b.look([1400, 1700], { floor: 'floor-pale-oak-even', wall: paint('Oat'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  for (const it of L.items) if (it.catalogueId === 'cupboard-alcove' && it.pos.y < 3400) it.finish = OAT;
  // The desk under the window (the window is x 605 to 1605), the chair tucked in, teak shelving beside it, a lamp, a kilim.
  const desk = L.items.find((i) => i.catalogueId === 'desk');
  if (desk) {
    desk.pos.x = 1450;
    desk.dims.w = 900;
    desk.finish = TEAK;
  }
  b.item('chair-desk', 1450, 330, 180);
  b.against('N', 0, 2330, 'bookcase', { w: 700, d: 300, h: 1900, finish: TEAK });
  b.item('rug', 1300, 1900, 0, { w: 1500, d: 2000, tint: '#b9704f' });
  b.item('lamp-floor', 1150, 3150, 0);
  // ---- Bedroom 1: blush walls, flush wardrobes, a double bed head to the north wall, teak drawers under the front windows.
  b.look([2000, 5300], { floor: 'floor-pine-even', wall: paint('Blush'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  for (const it of L.items) if (it.catalogueId === 'wardrobe-hinged') it.finish = BLUSH;
  b.against('N', 3450, 1800, 'bed-double', {});
  b.against('N', 3450, 1800 + 725 + 175 + 25, 'bedside-table', { w: 350, finish: TEAK });
  b.against('S', 6900, 2300, 'drawers-chest', { w: 1200, d: 450, finish: TEAK });
  b.against('S', 6900, 2300, 'artwork', { w: 700 });
  b.item('rug', 1800, 5000, 0, { w: 2500, d: 1700, tint: '#c28a5f' });
  // The stair cupboard: painted warm white inside and out against the blush wall, like the reference (cream cabinets on a terracotta wall).
  b.look([4180, 3800], { floor: 'floor-pine-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  for (const it of L.items) if (it.catalogueId === 'shelving-alcove') it.finish = '#efe7d8';
  b.retitle([1400, 1500], 'the architect\'s layout, finished. Guest room: a study by day, with the vertical wall bed, a desk under the window, teak shelving and wall-coloured wardrobes. Bedroom 1: blush walls, teak, linen, and painted panelled storage under the loft stair.');
  b.marker([800, 4800], 'FINISH (bedroom 1): blush walls and a white ceiling, pine boards, linen bedding, teak drawers between the front windows and bedside tables, a kilim, flush blush wardrobes in both alcoves and the under-stair cupboard in warm white against the blush wall, with panelled leaves (the reference picture).');
  return b;
}

export const SECOND_IDEAS: IdeaDef[] = [
  {
    floor: 'second',
    slug: 'wall-bed-wardrobes',
    name: 'Interior · Guest study, bedroom 1, stair storage',
    summary: 'The architect\'s layout, finished: a study by day with the vertical wall bed and wall-coloured wardrobes; blush bedroom 1 with painted panelled stair storage.',
    build: (main) => secondFloorFinished(main).finish(),
  },
];
