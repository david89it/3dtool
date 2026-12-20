// Half-landing, architect pass: the bathroom (2.25 x 2.2 m inside, window at the back) and the
// utility cupboard next to it (1.10 m wide as measured, about 1 m deep, 2.20 m high), whose door opens off the landing. Inside faces: back wall
// y -3483, left wall x 2270, right wall x 4520; the partition is at y -1255; the cupboard door is in
// the wall at x 3370 (3507 in the first estimate; the code follows the wall it finds). What is there today (from the agent's plan): WC against the left wall by the
// window, basin under the window, bath along the right wall with its taps and shower at the south
// (bottom-right) end.
//
// `halfLandingBase` is the architecture; reasoning in docs/variants/architect-brief.md.

import type { Level } from '../types';
import { Builder, paint, verticalWallX } from './kit';
import type { IdeaDef } from './types';

/** Where things are, for anyone placing furniture against the same faces. */
export const HALF = {
    /** The guest WC, inside faces, with the cupboard's landing wall at x 3370 as measured (1.10 m wide). */
  wc: { x0: 3420, x1: 4520, y0: -1505, y1: -215 },
  partitionY: -1555,
  shower: { x0: 3620, x1: 4520, y0: -2805, y1: -1605 },
  /** The laundry cupboard in the top-right corner (a washer-dryer facing west), and the XL vanity on the left wall. */
  laundry: { x0: 3870, x1: 4520, y0: -3483, y1: -2803 },
  vanity: { x0: 2270, x1: 2770, y0: -3483, y1: -2283 },
  /** The main bathroom's telescopic sliding door, on the landing wall at the west end, parking over the wall to its east. */
  bathDoor: { x0: 2290, x1: 2990, y: -1255 },
} as const;

const CREAM = '#efe7d8';
const WET =
  'Plumbing: the shower stays in its corner (its taps, drain and the wet wall are already there) and the new WC sits back to back with it, on the same wall. The old WC corner takes the washing-machine waste. Where the soil stack runs is not known: a plumber can tell you in an hour. If the WC is too far from it, a small macerator is the fall-back.';
const CUPBOARD =
  'Check what the cupboard holds before you build in it: meters, a tank, pipes or the consumer unit may be in there and need to stay reachable.';
const FAN =
  'Ventilation: the shower room and the WC each need an extractor (a 100 mm duct to the outside or a shaft). Use a condensing washer-dryer, not a vented dryer, so there is no extra duct.';

/** The architecture of the half-landing. Returns the builder before `finish()`. */
export function halfLandingBase(main: Level): Builder {
  const b = new Builder(main);
  // The cupboard's landing wall (the one with its door): x 3370 once measured (1.10 m wide), 3507 in the first estimate.
  const cx = verticalWallX(b, [3440, -650], 3370, 200);
  const x0 = cx + 50;
  const mid = (x0 + 4520) / 2;
  // The WC needs a pan about 650 mm deep and 600 mm clear in front of it: 1.25 m. The cupboard is only about 1 m deep,
  // so its back wall moves 300 mm into the bathroom (a stud wall: check on site). The landing door stays where it is.
  const gone = b.removeSpan([cx, -1255], [4635, -1255], 'Wall between the bathroom and the cupboard');
  if (gone) {
    b.wall([cx, -1255], [cx, HALF.partitionY]);
    b.wall([cx, HALF.partitionY], [4635, HALF.partitionY]);
  }
  // The door stays in the same wall (widened 100 mm to 700 on its north side). It is a folding pair: a swinging leaf of that
  // size would sweep through the 600 mm in front of the pan.
  b.clearOpeningsAt([cx, -650]);
  const door = b.door([cx, -700], 700, { style: 'bifold', height: 2100 });
  // The bathroom door: a sliding door at the west end of the landing wall (x 2290 to 2990), parking east over the wall that runs on to the WC
  // partition. Telescopic in life (two leaves, about 700 clear opening, parking over 350); drawn as one sliding leaf, with reeded glass.
  b.clearOpeningsAt([2665, HALF.bathDoor.y]);
  const bathDoor = b.door([(HALF.bathDoor.x0 + HALF.bathDoor.x1) / 2, HALF.bathDoor.y], HALF.bathDoor.x1 - HALF.bathDoor.x0, { style: 'sliding', glazed: true, height: 2100 });
  if (bathDoor) bathDoor.swing = { hinge: 'start', side: 'left', angle: 90 };
  // WC: pan against the new wall, 600 mm clear in front of it, centred in the 1.10 m width. Back to back with the shower on the same wet wall.
  b.against('N', HALF.wc.y0, mid, 'wc');
  // The wet wall (east): the shower stays in its south-east corner, 0.9 x 1.2 m, with a tiled niche; the WC is back to back with it. The laundry
  // is the top-right corner, on the same wall, so its waste joins the shower's drain: a washer-dryer facing west in a flush tall cupboard.
  b.against('E', 4520, -2205, 'shower-walkin', { w: 1200, d: 900 });
  b.against('E', 4520, -2205, 'shower-niche');
  const lw = HALF.laundry;
  b.against('E', lw.x1, (lw.y0 + lw.y1) / 2, 'utility-tall', { w: lw.y1 - lw.y0, d: lw.x1 - lw.x0, h: 2400, finish: CREAM });
  b.against('E', lw.x1 - 20, (lw.y0 + lw.y1) / 2, 'washer-dryer', { d: 600, w: 600 });
  // The XL vanity on the left wall from the window corner down (the old WC soil pipe is at that corner), a mirror above, a towel rail on the window wall.
  const v = HALF.vanity;
  b.against('W', v.x0, (v.y0 + v.y1) / 2, 'vanity', { w: v.y1 - v.y0, d: v.x1 - v.x0, finish: '#2b2a29' });
  b.against('W', v.x0, (v.y0 + v.y1) / 2, 'mirror-cabinet', { w: 1000 });
  b.against('N', -3483, 3235, 'towel-rail', { h: 900 });
  // The guest WC's hand basin: a slim wall-hung one on the east wall by the south end.
  b.against('E', 4520, -430, 'basin-cloakroom');
  b.look([3300, -2400], { floor: 'floor-tile-grey', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.look([mid, -800], { floor: 'floor-tile-grey', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([mid, -800], 'Guest WC');
  b.name([3300, -2400], 'Shower room');
  if (bathDoor) b.marker([2650, -1330], 'The bathroom door is a TELESCOPIC sliding door: two leaves, about 700 mm clear, parking over 350 mm of wall. The south wall inside the bathroom runs only about 1.05 m (x 2270 to the WC partition), so a single 750 mm leaf cannot park there. It slides east on the bathroom side, away from the WC door (a bifold on the wall at x 3370, a quarter-turn away) and from the stair arrival. Reeded or frosted glass leaves borrow light onto the landing and the stair. Drawn as one sliding leaf.');
  if (gone && door) {
    b.marker([3000, -2900], 'IDEA: a guest WC in the old cupboard, entered by the door that is already there. The shower stays in its corner and the laundry is built in where the old toilet stood. The bath goes: a bigger walk-in shower takes its place.');
    b.marker([mid, -1555], 'The WC partition moves 300 mm north so the pan (650 mm deep) has 600 mm clear in front: the WC is 1.10 m wide and 1.29 m deep (the utility cupboard is 2.20 m high, so the WC ceiling is low: a wall-hung pan and a low cistern frame keep it comfortable). The door is 700 mm and its leaf lies against the south wall when open. A stud wall, so a modest job: check it on site.');
    b.marker([3000, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
    b.marker([4100, -3150], 'Laundry: the washer-dryer (600 x 600) faces west into the room from the top-right corner, in a flush tall cupboard in the colour of the tile (a stacked dryer on top fits if the 2.6 m ceiling allows). Its waste joins the shower\'s drain on the same east wall. In the bathroom, not the WC, because the WC has no room and a washer needs a drain, a supply and an air gap. 700 mm of floor in front of it.');
    b.marker([2520, -2900], 'XL vanity: 1.2 m wide, 0.5 m deep, dark and fluted, a large basin, a mirror above, from the window corner down the left wall. The old WC soil pipe is at that corner, so the basin waste is short. 700 mm to the middle of the room in front of it.');
    b.marker([4330, -430], 'The guest WC has a small wall-hung hand basin (400 x 220) on the east wall, with a brass tap, so hands are washed where they were used. The pan stays on the north wall facing south, sideways to the door: it is back to back with the shower\'s wet wall, the room is 1.29 m deep against 1.10 m wide so facing south leaves about 640 mm of knee room against about 450 mm facing the door, and the pan is not the first thing you see. A short-projection pan (about 490 mm) on the east wall facing the door would also just fit, with about 610 mm clear, if you prefer it (then the basin goes on the north wall).');
    b.marker([3900, -3300], FAN);
  }
  return b;
}

const SAND = '#cdbfa5';

/**
 * The architect's half-landing, finished in place (the same walls, door and fixtures): beige stacked vertical tile with a warm sand
 * floor, brushed brass, an XL dark fluted vanity, a sage guest WC. Reference: the shower room and green bathroom in the owners' pictures.
 */
export function halfLandingFinished(main: Level): Builder {
  const b = halfLandingBase(main);
  const wc = b.L.items.find((i) => i.catalogueId === 'wc');
  const mid = wc ? wc.pos.x : 3970;
  b.look([3300, -2400], { floor: SAND, wall: 'wall-tile-beige-stacked', ceiling: paint('Chalk white'), wood: paint('Warm white') });
  b.look([mid, -800], { floor: SAND, wall: paint('Sage'), ceiling: paint('Chalk white'), wood: paint('Sage') });
  // The laundry cupboard is flush and the colour of the tile, so it disappears.
  const laundry = b.L.items.find((i) => i.catalogueId === 'utility-tall');
  if (laundry) laundry.finish = '#d9ccb4';
  b.retitle([3000, -2900], 'the architect\'s layout, finished: beige stacked vertical tile in the shower room with brushed brass, a dark vanity and one glass panel; a sage guest WC through the cupboard\'s own door.');
  b.marker([3300, -2100], 'FINISH: beige stacked vertical tile on every wall of the shower room, a sand-coloured floor, brushed brass (towel rail, shower fittings, taps), one glass panel on the walk-in, a wall-hung WC, a dark fluted vanity (slatted front), a tiled niche in the shower wall (drawn as a brass-framed inlay with a ledge; the real niche is built into the wall).');
  b.marker([mid, -1100], 'FINISH: the guest WC is painted sage with a sage door and skirting, a wall-hung pan, a brass flush plate and one small shelf. No tile: it is the one room in the flat where the colour does the work.');
  return b;
}

export const HALF_IDEAS: IdeaDef[] = [
  {
    floor: 'half',
    slug: 'guest-wc-laundry',
    name: 'Interior · Shower room and guest WC, finished',
    summary: 'The architect\'s layout, finished: beige stacked tile, brushed brass, an XL dark fluted vanity, a sage guest WC.',
    build: (main) => halfLandingFinished(main).finish(),
  },
];
