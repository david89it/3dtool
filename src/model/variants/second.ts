// Second floor, architect pass: Bedroom 2 at the back is the guest room (2.7 x 3.35 m), Bedroom 1 at
// the front. Inside faces, guest room: x 0 to 2810, y 0 to 3350, chimney breast on the left wall
// (320 deep, y 1010 to 2620), window in the back wall, door at the south end of the right wall.
// Bedroom 1: breast y 4480 to 5870, a notch at the north-east corner (the cupboard under the loft stair).
//
// `secondFloorBase` is the architecture; reasoning in docs/variants/architect-brief.md.

import type { Level } from '../types';
import { Builder, breastRange, paint, verticalWallX } from './kit';
import type { IdeaDef } from './types';

/** Where things are, for anyone placing furniture against the same faces. */
export const SECOND = {
  guest: { x0: 0, x1: 2720, y0: 0, y1: 3350 },
  /** The vertical wall bed with its desk front on the right-hand wall: 1.65 m along it, 0.8 m deep with the desk down (0.45 m cabinet + 0.35 m shelf), 2.15 m out when the bed is down. */
  wallBed: { y0: 750, y1: 2400, foldedDepth: 800, openDepth: 2150 },
  breastDepth: 320,
  understairs: { x0: 3847, x1: 4520, y0: 3151, y1: 4523, doorY: 4580 },
} as const;

const WALL_BED =
  'Wall bed: an oak (or wall-coloured) cabinet 1.65 m wide with the desk flap down on its front at 750 mm, the way the reference cabinet works. Folded it is 0.45 m deep, 0.8 m with the desk down; the bed comes down 2.15 m out from the wall with the desk flap folded away. The cabinet is floor-supported and fixed to the wall; the right-hand wall is a thin partition, so it needs solid timber behind it (noggins) and a check on sound. A joiner builds the panelled front for about the price of a good wardrobe; ready-made desk-front wall beds exist from about 2,000 pounds. The sizes here are typical, not a maker\'s: check the product.';

/** The architecture of the second floor. Returns the builder before `finish()`. */
export function secondFloorBase(main: Level): Builder {
  const b = new Builder(main);
  // Measured: the guest room's right-hand wall is at x 2770 (2860 in the first estimate) and its breast is y 1000 to 2350;
  // Bedroom 1's breast is y 4380 to 6020. Read them from the level so a re-measured plan still fits.
  const wallX = verticalWallX(b, [2800, 1500], 2860, 150);
  const x1 = wallX - 50;
  const [gb0, gb1] = breastRange(b.L, 1700, [1000, 2350]);
  const [bb0, bb1] = breastRange(b.L, 5200, [4380, 6020]);
    // Guest room: a vertical wall bed with a fold-down desk on its front, on the right-hand wall. The desk faces the room, so the
  // window end and the door end stay free; open-shelf bookcase beside it; a wardrobe in each chimney alcove.
  // The alcoves are flat wall either side of the 320 mm breast, so the wardrobes stand 450 deep (130 mm proud of the breast,
  // enough for a rail turned front-to-back) and fill the alcove width.
  const bedY = (SECOND.wallBed.y0 + SECOND.wallBed.y1) / 2;
  const bed = b.against('E', x1, bedY, 'bed-murphy-desk', { w: SECOND.wallBed.y1 - SECOND.wallBed.y0 });
  const wd = 450;
  b.against('W', 0, gb0 / 2, 'cupboard-alcove', { w: gb0, d: wd, h: 2300, finish: '#e9e1d2' });
  b.against('W', 0, (gb1 + SECOND.guest.y1) / 2, 'cupboard-alcove', { w: SECOND.guest.y1 - gb1, d: wd, h: 2300, finish: '#e9e1d2' });
  b.look([1400, 1700], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([1400, 1700], 'Guest room');
  // Bedroom 1: fitted wardrobes flush with the chimney breast, and the under-stair cupboard as panelled storage.
  // Bedroom 1 has the room for real wardrobes: 600 deep, the width of each alcove.
  b.against('W', 0, (3450 + bb0) / 2, 'wardrobe-hinged', { w: bb0 - 3450, d: 600, h: 2300, finish: '#e9e1d2' });
  b.against('W', 0, (bb1 + 6900) / 2, 'wardrobe-hinged', { w: 6900 - bb1, d: 600, h: 2300, finish: '#e9e1d2' });
  // The old 600 mm door at the foot of the cupboard becomes a cased opening 1.8 m high; the panelled pair of leaves (a catalogue piece,
  // closed, with a raked panel that follows the stair) stands in it, as in the reference.
  const u = SECOND.understairs;
  b.clearOpeningsAt([4240, u.doorY]);
  const door = b.door([(u.x0 + u.x1) / 2, u.doorY], u.x1 - u.x0, { type: 'opening', height: 1800 });
  const wallFace = u.doorY + 50;
  b.against('N', wallFace, (u.x0 + u.x1) / 2, 'understairs-doors', { w: u.x1 - u.x0 });
  b.against('E', u.x1, 3800, 'shelving-alcove', { w: 1250, d: 350, h: 1700 });
  b.look([2000, 5300], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([4180, 3800], 'Under-stair storage');
  if (bed) {
    b.marker([1400, 1500], 'IDEA: a guest room that is a study by day and a double bed at night. The vertical wall bed has the desk on its front, like the reference: lower the flap and it is a 750 mm desk, fold it away and lower the bed. It lives on the right-hand wall, so the window end and the door end stay free. Small wardrobes fill the chimney alcoves.');
    b.marker([2400, 1500], WALL_BED);
    b.marker([2700, 3000], 'The wall bed comes down 2.15 m into the room and stops about 0.12 m short of the wardrobes, and clear of the door\'s swing (the door is south of the bed). Nothing stands in that strip. The owners\' own black Studio MORPHY (upright, 1.45 m wide, 0.4 m deep, 2.05 m out) is the alternative: it is 0.2 m narrower and 0.4 m shallower, so the room feels bigger, but it has no desk and reads as a black slab; the desk-front cabinet costs more and takes the joiner longer, but the room works as a study all day. A horizontal wall bed (2.0 m wide, 1.5 m deep) would cut the narrow room in two, so the vertical one wins.');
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
const OAK = '#b98d5b';

/**
 * The architect's second floor, finished in place. Guest room: a study by day (the oak wall bed on the right-hand wall with its desk down, a
 * chair pulled up to it, teak shelving beside it), wall-coloured wardrobes in the alcoves. Bedroom 1: blush walls
 * like Ridge Road, a double bed with its head on the north wall, teak drawers, a kilim, and the stair cupboard
 * as painted panelled storage.
 */
export function secondFloorFinished(main: Level, variant: 'main' | 'king' = 'main'): Builder {
  const b = secondFloorBase(main);
  const L = b.L;
  // ---- Guest room: Oat walls, pale oak, the wardrobes in the wall colour.
  b.look([1400, 1700], { floor: 'floor-carpet-oatmeal', wall: paint('Oat'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  for (const it of L.items) if (it.catalogueId === 'cupboard-alcove' && it.pos.y < 3400) it.finish = OAT;
  // The wall bed in warm oak with its desk down at 750 mm, the chair pulled up to it, open teak shelving beside it, a lamp, a kilim.
  const bed = L.items.find((i) => i.catalogueId === 'bed-murphy-desk');
  if (bed) {
    bed.finish = OAK;
    // The desk chair waits by the window, out of the strip the bed comes down into.
    b.item('chair-desk', 1450, 380, 180);
  }
  b.against('E', 2720, 375, 'bookcase', { w: 700, d: 300, h: 1900, finish: TEAK });
  b.item('lamp-floor', 1150, 3150, 0);
  // ---- Bedroom 1: blush walls, flush wardrobes, a double bed head to the north wall, teak drawers under the front windows.
  b.look([2000, 5300], { floor: 'floor-carpet-oatmeal', wall: paint('Blush'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  // The king-bed alternative gives both alcoves to the bedside USMs, so the closed alcove wardrobes go.
  if (variant === 'king') L.items = L.items.filter((i) => !(i.catalogueId === 'wardrobe-hinged' && i.pos.x < 700));
  for (const it of L.items) if (it.catalogueId === 'wardrobe-hinged') it.finish = BLUSH;
  if (variant === 'main') {
    b.against('N', 3450, 1800, 'bed-double', {});
    b.against('N', 3450, 1800 + 725 + 175 + 25, 'bedside-table', { w: 350, finish: TEAK });
    // The open wardrobe: a black hanging rail under a shelf over a low fluted drawer bench, on the east wall just south of the stair cupboard
    // (the north wall has the bedroom door), in the same warm white as the panelled doors so the two read as one composition.
    // The doors need 570 mm in front of them; the bench starts 570 mm further south and its drawers have 700 mm of floor.
    b.against('E', 4520, 5700, 'drawer-bench', { w: 1100, d: 450, finish: '#efe7d8' });
    b.against('E', 4520, 5700, 'hanging-rail', { w: 1000, d: 600, finish: '#efe7d8' });
    b.against('S', 6900, 2300, 'drawers-chest', { w: 1200, d: 450, finish: TEAK });
    b.against('S', 6900, 2300, 'artwork', { w: 700 });
  } else {
    kingBedroom(b);
  }
  // The stair cupboard: painted warm white inside and out against the blush wall, like the reference (cream cabinets on a terracotta wall).
  b.look([4180, 3800], { floor: 'floor-pine-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  for (const it of L.items) if (it.catalogueId === 'shelving-alcove') it.finish = '#efe7d8';
  if (variant === 'king') return kingFinish(b);
  b.retitle([1400, 1500], 'the architect\'s layout, finished. Guest room: a study by day, with the oak wall bed and its fold-down desk, teak shelving and wall-coloured wardrobes. Bedroom 1: blush walls, teak, linen, and painted panelled storage under the loft stair.');
  b.marker([800, 4800], 'FINISH (bedroom 1): blush walls and a white ceiling, pine boards, linen bedding, teak drawers between the front windows and bedside tables, a kilim, flush blush wardrobes in both alcoves and the under-stair cupboard in warm white against the blush wall, with panelled leaves (the reference picture).');
  return b;
}

/** Bedroom 1, alternative: a 1.6 x 2.0 m king with its head on the chimney breast, a USM in each alcove behind it, an open rail wardrobe on the east wall. */
function kingBedroom(b: Builder): void {
  const [bb0, bb1] = breastRange(b.L, 5200, [4380, 6020]);
  const cy = (bb0 + bb1) / 2;
  // Head on the breast face (x 320), centred on the breast: it runs east to about x 2470.
  b.against('W', 320, cy, 'bed-king', {});
  // One 750 x 370 USM module in each alcove, behind the bed: a bedside with nothing else on the wall.
  b.usm('W', 0, (3450 + bb0) / 2, 1, 1, { finish: '#cfc7b8' });
  b.usm('W', 0, (bb1 + 6900) / 2, 1, 1, { finish: '#cfc7b8' });
  // The open wardrobe on the east wall from just south of the stair cupboard doors, stopping short of the front-right window (x 3055 to 4055).
  b.against('E', 4520, 5650, 'drawer-bench', { w: 1300, d: 450, finish: '#efe7d8' });
  b.against('E', 4520, 5650, 'hanging-rail', { w: 1200, d: 600, finish: '#efe7d8' });
  // A linen curtain on a ceiling track in front of the rail, drawn open (gathered at the south end).
  b.against('E', 4010, 5650, 'curtain-linen-track', { w: 1300 });
}

function kingFinish(b: Builder): Builder {
  b.retitle([1400, 1500], 'bedroom 1 with the bed on the chimney wall: a king (1.6 x 2.0 m) with its head on the breast, a USM in each alcove for bedsides, an open rail wardrobe on the east wall. The guest room is the same as the main layout.');
  b.marker([1500, 5200], 'KING BED ON THE CHIMNEY WALL: the headboard is on the breast face (x 320), centred on it, and the bed runs east to about x 2470. The two alcoves behind it hold a single 750 x 370 USM module each (780 high with its feet: a little high next to a mattress top at about 550 to 600, so add a low tray or a wall light, or turn the module on its side). Nothing else on that wall. Both sides of the bed have a walkway of 0.9 m (north) and 1.2 m (south).');
  b.marker([4300, 5650], 'OPEN WARDROBE: a black rail at about 1.75 m under a shelf, over a low fluted drawer bench (1.3 m), 600 deep from the east wall (x 3920 to 4520), starting 0.4 m south of the stair cupboard doors and stopping 0.6 m short of the front-right window (x 3055 to 4055) so it does not cover the reveal. The foot of the bed is about 1.6 m from the bench front; the drawers have 700 mm in front. A linen curtain on a ceiling track hides clothes and dust: drawn open here, at the south end.');
  b.marker([800, 4000], 'The bed is on the long axis of the room, so the chimney breast is the headboard wall and the room reads as one calm composition. The price is that the wardrobes in the alcoves are gone (the USMs replace them) and the hanging is on one wall: about 1.2 m of rail plus the drawers. Carpet in oatmeal, blush walls, a linen cover. The landing door swing is clear: the bed is 3 m away.');
  return b;
}

export const SECOND_IDEAS: IdeaDef[] = [
  {
    floor: 'second',
    slug: 'wall-bed-wardrobes',
    name: 'Interior · Guest study, bedroom 1, stair storage',
    summary: 'The architect\'s layout, finished: a study by day with an oak wall bed and its fold-down desk and wall-coloured wardrobes; blush bedroom 1 with painted panelled stair storage.',
    build: (main) => secondFloorFinished(main).finish(),
  },
  {
    floor: 'second',
    slug: 'bedroom-king-chimney',
    name: 'Interior · Bedroom 1, bed on the chimney wall',
    summary: 'The guest study as before; bedroom 1 with a king bed head-on to the chimney breast, a USM in each alcove for bedsides and an open rail wardrobe on the east wall.',
    build: (main) => secondFloorFinished(main, 'king').finish(),
  },
];
