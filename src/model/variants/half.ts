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
  laundry: { x0: 2270, x1: 2920, y0: -2870, y1: -2170 },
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
  // WC: pan against the new wall, 600 mm clear in front of it, centred in the 1.10 m width. Back to back with the shower on the same wet wall.
  b.against('N', HALF.wc.y0, mid, 'wc');
  // Shower stays in the south-east corner, 0.9 x 1.2 m, where the bath's taps and shower are today; towel rail on the wall beside it.
  b.against('E', 4520, -2205, 'shower-walkin', { w: 1200, d: 900 });
  b.against('E', 4520, -3150, 'towel-rail');
  // Basin under the window; laundry in a tall cupboard where the old WC stood (its waste is already there).
  b.against('N', -3483, 3235, 'vanity', { w: 800, finish: '#2b2a29' });
  b.against('W', 2270, -2520, 'utility-tall', { w: 700, d: 650, h: 2300, finish: CREAM });
  b.look([3300, -2400], { floor: 'floor-tile-grey', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.look([mid, -800], { floor: 'floor-tile-grey', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([mid, -800], 'Guest WC');
  b.name([3300, -2400], 'Shower room');
  if (gone && door) {
    b.marker([3000, -2900], 'IDEA: a guest WC in the old cupboard, entered by the door that is already there. The shower stays in its corner and the laundry is built in where the old toilet stood. The bath goes: a bigger walk-in shower takes its place.');
    b.marker([mid, -1555], 'The WC partition moves 300 mm north so the pan (650 mm deep) has 600 mm clear in front: the WC is 1.10 m wide and 1.29 m deep (the utility cupboard is 2.20 m high, so the WC ceiling is low: a wall-hung pan and a low cistern frame keep it comfortable). The door is 700 mm and its leaf lies against the south wall when open. A stud wall, so a modest job: check it on site.');
    b.marker([3000, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
    b.marker([2700, -3000], 'Laundry: the washer-dryer is enclosed behind a flush door in a full-height cupboard, 700 wide. It stands where the old WC was, so the waste is there. In the bathroom, not the WC, because the WC has no room and a washer needs a drain, a supply and an air gap.');
    b.marker([3900, -3300], FAN);
  }
  return b;
}

const SAND = '#cdbfa5';

/**
 * The architect's half-landing, finished in place (the same walls, door and fixtures): beige stacked vertical tile with a warm sand
 * floor, brushed brass, a dark vanity, a sage guest WC. Reference: the shower room and green bathroom in the owners' pictures.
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
  b.marker([3300, -2100], 'FINISH: beige stacked vertical tile on every wall of the shower room, a sand-coloured floor, brushed brass (towel rail, shower fittings, taps), one glass panel on the walk-in, a wall-hung WC, a dark fluted vanity, a tiled niche in the shower wall (the niche is a tiling detail and is not drawn).');
  b.marker([mid, -1100], 'FINISH: the guest WC is painted sage with a sage door and skirting, a wall-hung pan, a brass flush plate and one small shelf. No tile: it is the one room in the flat where the colour does the work.');
  return b;
}

export const HALF_IDEAS: IdeaDef[] = [
  {
    floor: 'half',
    slug: 'guest-wc-laundry',
    name: 'Interior · Shower room and guest WC, finished',
    summary: 'The architect\'s layout, finished: beige stacked tile, brushed brass, a dark vanity, a sage guest WC.',
    build: (main) => halfLandingFinished(main).finish(),
  },
];
