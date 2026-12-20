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

export const SECOND_IDEAS: IdeaDef[] = [
  {
    floor: 'second',
    slug: 'wall-bed-wardrobes',
    name: 'Architect · Wall bed, wardrobes, stair storage',
    summary: 'Guest room: a vertical wall bed on the right-hand wall, a desk under the window, small wardrobes in the chimney alcoves. Bedroom 1: wardrobes and panelled under-stair storage.',
    build: (main) => secondFloorBase(main).finish(),
  },
];
