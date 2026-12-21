// First floor, interior pass: three furnished schemes on the architect's open plan, and the fallback arched plan dressed lightly.
// They all share one music-and-screen wall (the west wall, the chimney breast and its two alcoves) so the listening and
// the projector are solved once and the schemes differ in how people eat, sit and what the rooms look like.
// The reasoning, the AV distances and the weak points are in docs/variants/interior-brief.md.
//
// Inside faces (mm): west wall x 0, chimney breast face x 320 (it spans y 4520 to 5800), east wall x 4520, front wall y 6900.
// Plan y points down. A piece "against W" has its back on the west wall and faces east; "against E" faces west.

import type { Level } from '../types';
import { Builder, breastRange, paint } from './kit';
import { firstFloorBase } from './first';
import { THROW_100_IN } from '../../catalogue/data/av';
import type { IdeaDef } from './types';

/** One module of USM Haller, as the catalogue has it: 750 wide, 750 high and 370 deep, on 30 mm feet. */
const USM_TOP = 780;
/** The top of the fitted alcove units' cupboards. */
const UNIT_TOP = 900;
const BREAST_FACE = 320;
const SCREEN_LIFT = 1260;
const PROJECTOR_LIFT = 2250;
/** The Warren's centre along the east wall: its north end clears the reception door's swing (y 3790 + 750). */
const SOFA_Y = 5550;

/** The finish colours of the three schemes (hex, so the plan and the 3D view agree). */
const OAK = '#d9bf98';
const PALE_OAK = '#dcc7a2';
const TEAK = '#9a6a3f';
const LINEN = '#d8cbb3';

export interface MusicWall {
  /** The centre of the Warren sofa, mm. The speakers' midline (and the screen) is at `axisY`; the sofa sits 340 mm south of it so the reception door can swing. */
  sofa: { x: number; y: number };
  axisY: number;
  /** The projector's lens and the picture, mm. */
  throw: { lensX: number; screenX: number; metres: number };
  /** The KEF positions on the plan. */
  kef: { left: { x: number; y: number }; right: { x: number; y: number } };
}

/**
 * The music and screen wall, and the sofa that faces it.
 * - 100 inch pull-down screen on the chimney breast, its lower edge 1.12 m up (above the speakers' tweeters).
 * - Two KEF Q1 on USM modules in the alcoves, about 2.1 m apart, the listener 3.4 m away: a narrow triangle, because the room is only 4.2 m wide.
 * - Cambridge SX-120 on the floor in the front corner of the south alcove.
 * - Marantz M1 and the turntable on the second module of a 2 x 1 USM beside the left speaker (open plan), or sharing the two speaker modules (arched plan).
 * - Hisense M2 Pro hung from the ceiling 2.66 m from the screen: that is where a 100 inch picture is, and it is in front of the sofa, not behind it.
 */
export function musicWall(b: Builder, o: { usm: string; sofaTint?: string; twoByOne: boolean; /** Fitted alcove joinery (the three interior schemes) instead of USM plinths in the alcoves; the value is the paint colour of the units. */ fitted?: string }): MusicWall {
  const [bb0, bb1] = breastRange(b.L, 5200, [4520, 5800]);
  const cy = Math.round((bb0 + bb1) / 2);
  const leftY = bb0 - 30 - 375;
  const rightY = bb1 + 30 + 375;
  let kefL: number;
  let kefR: number;
  if (o.fitted) {
    // Fitted alcove joinery: one unit in each alcove, base cupboards with the top at 900 and open shelves of books above. The speakers
    // stand on the tops at the outer ends of the alcoves (a 3.25 m base, a wide stereo triangle), their tweeters at about 1.1 m, with
    // 50 mm of air behind them. The Marantz and the turntable sit on the north top beside the left speaker, the sub on the south top.
    const n0 = 3440;
    const n1 = bb0 - 10;
    b.against('W', 0, (n0 + n1) / 2, 'alcove-unit-books', { w: n1 - n0, d: 450, finish: o.fitted });
    const s0 = bb1 + 10;
    const s1 = 6870;
    b.against('W', 0, (s0 + s1) / 2, 'alcove-unit-books', { w: s1 - s0, d: 450, finish: o.fitted });
    kefL = n0 + 90 + 30;
    kefR = s1 - 90 - 30;
    b.against('W', 50, kefL, 'speaker-kef-q1', { lift: UNIT_TOP });
    b.against('W', 50, kefR, 'speaker-kef-q1', { lift: UNIT_TOP });
    b.against('W', 20, kefL + 90 + 60 + 108, 'amp-marantz-m1', { lift: UNIT_TOP });
    b.against('W', 20, kefL + 90 + 60 + 217 + 60 + 225, 'turntable', { lift: UNIT_TOP });
    b.against('W', 40, kefR - 90 - 100 - 150, 'sub-cambridge-sx120', { lift: UNIT_TOP });
  } else {
    // North alcove: the left speaker on its own module, the hi-fi on the module next to it (open plan).
    // Arched plan: the speaker shares its module with the amp or the turntable, so it moves to the end of the module.
    kefL = o.twoByOne ? leftY : leftY - 150;
    kefR = o.twoByOne ? rightY : rightY + 200;
    if (o.twoByOne) {
      b.usm('W', 0, leftY - 375, 2, 1, { finish: o.usm });
      b.against('W', 5, leftY - 750 - 110, 'turntable', { lift: USM_TOP });
      b.against('W', 5, leftY - 750 + 235, 'amp-marantz-m1', { lift: USM_TOP });
    } else {
      b.usm('W', 0, leftY, 1, 1, { finish: o.usm });
    }
    b.against('W', 50, kefL, 'speaker-kef-q1', { lift: USM_TOP });
    // South alcove: the right speaker, and the sub in the corner by the front wall (bass likes a corner).
    b.usm('W', 0, rightY, 1, 1, { finish: o.usm });
    b.against('W', 50, kefR, 'speaker-kef-q1', { lift: USM_TOP });
    b.against('W', 0, rightY + 375 + 10 + 150 + 5, 'sub-cambridge-sx120');
  }
  // The screen, in front of the chimney breast, and the projector 2.66 m from it.
  const screenX = BREAST_FACE + 50;
  b.against('W', BREAST_FACE, cy, 'screen-projection-100', { lift: SCREEN_LIFT });
  const lensX = screenX + THROW_100_IN;
  b.against('E', lensX + 140, cy, 'projector-hisense-m2-pro', { lift: PROJECTOR_LIFT });
  if (!o.twoByOne && !o.fitted) {
    // Arched plan: no room for a 2 x 1, so the Marantz sits beside the left speaker and the turntable beside the right one.
    b.against('W', 5, leftY + 200, 'amp-marantz-m1', { lift: USM_TOP });
    b.against('W', 5, rightY - 120, 'turntable', { lift: USM_TOP });
  }
  // The sofa faces the screen from the east wall. The reception door swings 0.75 m into the room from y 3790, so the sofa starts at y 4650.
  const sofaY = SOFA_Y;
  b.against('E', 4520, sofaY, 'sofa-bed-warren', { tint: o.sofaTint ?? LINEN });
  return { sofa: { x: 4040, y: sofaY }, axisY: cy, throw: { lensX, screenX, metres: THROW_100_IN }, kef: { left: { x: 185, y: kefL }, right: { x: 185, y: kefR } } };
}


/**
 * The kitchen-end chimney breast (y 1010 to 2630 on the west wall): its north alcove is taken by the kitchen run, so the COFFEE BAR is the
 * south alcove (700 wide, open to the room now that the partition is out) and the breast's own face has oak shelves with a fold-down table under them.
 * Both are close to the kitchen's water and power. The Gaggia E24 and the Eureka Mignon stand on the 900 mm worktop.
 */
function kitchenBars(b: Builder, finish: string, tableDown = true): void {
  const [k0, k1] = breastRange(b.L, 1800, [1010, 2630]);
  const c0 = k1 + 10;
  const c1 = 3350;
  b.against('W', 0, (c0 + c1) / 2, 'alcove-unit-coffee', { w: c1 - c0, d: 450, finish });
  b.against('W', 25, c0 + 160, 'grinder-eureka-mignon', { lift: UNIT_TOP });
  b.against('W', 25, c0 + 160 + 60 + 120, 'espresso-gaggia-e24', { lift: UNIT_TOP });
  // The breast face: oak shelves fixed to it and a fold-down table under them, drawn down. No cupboard, so the breast stays slim.
  // Folded (scheme 3, whose long table is just south) it is 1.0 m wide at the north end of the breast, clear of the table's chairs.
  if (tableDown) b.against('W', BREAST_FACE, (k0 + k1) / 2, 'wall-fold-table-shelves', { state: 'deployed' });
  else b.against('W', BREAST_FACE, k0 + 40 + 500, 'wall-fold-table-shelves', { w: 1000 });
  b.marker([450, (c0 + c1) / 2], 'COFFEE BAR: the south kitchen alcove, 0.7 m wide, as fitted joinery in the wall colour: cupboards below with the top at 900 mm for the Gaggia E24 and the Eureka Mignon, cups and jars on the lowest shelves, the owners\' books above. It is 2 m from the sink, so water is close. It needs a socket: ask the electrician for a fused spur on the kitchen ring, at 1.0 m, behind the machine.');
  b.marker([750, (k0 + k1) / 2], 'FOLD-DOWN TABLE on the chimney breast (owners\' picture, without the cupboard): three oak shelves fixed to the breast at 1.2, 1.5 and 1.8 m (glasses, bottles, jars), and under them a 1.2 x 0.7 m oak table on folding brackets at 75 cm. Folded, it hangs flat against the breast and the kitchen floor is clear; down, it seats two for breakfast with about 0.85 m left to the hob run. Fix into the brickwork of the breast with long fixings; ask the builder to check for flues.');
}


/** The owners' USM, moved out of the alcoves to a low unit: a 1 x 1 module against the front wall beside the bay (a console for records and plants). */
function usmConsole(b: Builder, finish: string): void {
  b.usm('S', 6900, 3150, 1, 1, { finish });
}

/** Paint the living end's walls one colour on their room faces, leaving the kitchen end as it is. The colour breaks at the beam line. */
function paintLivingWalls(b: Builder, colour: string): void {
  const inside = (x: number, y: number): [number, number] => [x, y];
  const faces: [[number, number], [number, number]][] = [
    [[-115, 4000], inside(600, 4000)], // west wall, north alcove
    [[80, 4570], inside(80, 4300)], // side of the breast
    [[270, 5160], inside(800, 5160)], // the breast
    [[80, 5750], inside(80, 6000)],
    [[-115, 6400], inside(600, 6400)],
    [[400, 7065], inside(400, 6500)], // front wall, left of the bay
    [[995, 7285], inside(1200, 6900)], // the bay
    [[1800, 7505], inside(1800, 7000)],
    [[2620, 7285], inside(2300, 6900)],
    [[3700, 7065], inside(3700, 6500)], // front wall, right
    [[4635, 5000], inside(4000, 5000)], // east wall
    [[4635, 4200], inside(4000, 4200)],
  ];
  for (const [at, toward] of faces) b.accent(at, toward, colour);
}

/** The two end chairs of a table whose long side runs along y: its centre and length. */
function chairsAtEnds(b: Builder, cx: number, cy: number, len: number, finish: string): void {
  b.item('chair-dining', cx, cy - len / 2 - 170, 0, { finish });
  b.item('chair-dining', cx, cy + len / 2 + 170, 180, { finish });
}

// ---------------------------------------------------------------------------------------------------------------------
// The Warren is a sofa bed: it unfolds 2.25 m into the room, so the 1.4 m in front of it stays clear in every scheme (a rug, no coffee
// table). The reception door swings 0.75 m into the room from y 3790, so nothing stands at the north end of the east wall either.
// ---------------------------------------------------------------------------------------------------------------------

/** What every scheme keeps the same at the sofa end: a lamp at the south end of the sofa and a rug. */
function sofaEnd(b: Builder, m: MusicWall, rug: string, lamp = true): void {
  b.item('rug', 2950, m.sofa.y, 0, { w: 2500, d: 2000, tint: rug });
  if (lamp) b.item('lamp-floor', 4300, 6660, 0);
}

/** The living end's armchair, turned into the bay to face the room. */
function bayChair(b: Builder, tint: string): void {
  b.item('armchair', 1650, 7000, 180, { w: 700, d: 750, tint });
}

// ---------------------------------------------------------------------------------------------------------------------
// 1. Japandi minimal: pale oak, warm white, linen. Very few pieces. The long room is the luxury.
// ---------------------------------------------------------------------------------------------------------------------

function japandi(main: Level): Builder {
  const b = firstFloorBase(main, 'open');
  const L = b.L;
  // The architect's indicative table and sofa are replaced by the scheme's own.
  L.items = L.items.filter((i) => i.catalogueId !== 'table-dining' && i.catalogueId !== 'sofa-bed-warren');
  b.look([1400, 1500], { floor: 'floor-pale-oak-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  const m = musicWall(b, { usm: '#d6d1c6', sofaTint: LINEN, twoByOne: true, fitted: '#f0eadf' });
  kitchenBars(b, '#f0eadf');
  usmConsole(b, '#d6d1c6');
  // Dining: one round pale-oak table south of the fridge, by the glass corner (the fridge and hob doors need the floor in front of the east run), four chairs, one pendant. Nothing else on the long axis.
  const tx = 1750;
  const ty = 3150;
  b.item('table-round', tx, ty, 0, { w: 950, d: 950, finish: PALE_OAK });
  const r = 950 / 2 + 170;
  for (const [x, y, rot] of [[tx, ty - r, 0], [tx + r, ty, 90], [tx, ty + r, 180], [tx - r, ty, 270]] as [number, number, number][]) b.item('chair-dining', x, y, rot, { finish: PALE_OAK });
  b.item('pendant', tx, ty, 0, { tint: '#efe7d8' });
  // Living: one big linen rug, one lamp. The screen and the speakers do the rest.
  sofaEnd(b, m, '#e4dac6');
  b.marker([2900, m.sofa.y], 'IDEA (Japandi minimal): pale oak, warm white and linen, very few pieces. The 100 inch screen drops in front of the chimney breast and the projector hangs 2.66 m from it. The long room is the luxury, so nothing stands on its long axis and nothing stands in front of the sofa bed.');
  b.marker([300, 3700], 'Music wall: fitted alcove joinery in both living-end alcoves, cupboards below with the top at 900 mm and the owners\' books on the shelves above. The KEF Q1 stand on the tops at the outer ends of the alcoves (tweeters at about 1.1 m, 3.25 m apart, 50 mm of air behind each: a rear-ported speaker in a shelf cavity gets boomy, so keep that air or plug the port), the Marantz M1 and the turntable on the north top, the Cambridge sub on the south top. The USM is a 1 x 1 console against the front wall.');
  return b;
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. Dining in the living room: bench and table in the middle of the living end, like the owners' sketch. Terracotta walls.
// ---------------------------------------------------------------------------------------------------------------------

function diningInLiving(main: Level): Builder {
  const b = firstFloorBase(main, 'open');
  const L = b.L;
  L.items = L.items.filter((i) => i.catalogueId !== 'table-dining' && i.catalogueId !== 'sofa-bed-warren');
  b.look([1400, 1500], { floor: 'floor-pine-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  paintLivingWalls(b, '#b98170');
  for (const it of L.items) if (it.catalogueId === 'chimney-breast' && it.pos.y > 4000) it.finish = '#b98170';
  const m = musicWall(b, { usm: '#34373b', sofaTint: LINEN, twoByOne: true, fitted: '#efe5d6' });
  kitchenBars(b, '#f0eadf');
  usmConsole(b, '#34373b');
  // The table, long side along the room, a teak bench each side, a yellow chair at each end. The whole group is 1.5 m wide and stops 1.4 m
  // short of the sofa, which is the room the Warren needs to unfold.
  const cy = 5000;
  const tableX = 1370;
  b.item('rug', tableX, cy, 0, { w: 2100, d: 2900, tint: '#b4917f' });
  b.item('table-dining', tableX, cy, 90, { w: 1800, d: 800, finish: OAK });
  b.item('bench-seat', tableX - 550, cy, 90, { w: 1600, d: 400, finish: TEAK });
  b.item('bench-seat', tableX + 550, cy, 90, { w: 1600, d: 400, finish: TEAK });
  chairsAtEnds(b, tableX, cy, 1800, '#d6a933');
  // Two globe pendants over the ends of the table: the projector's beam runs along the table's axis, so nothing hangs in the middle.
  b.item('pendant', tableX, cy - 750, 0, { tint: '#efe7d8' });
  b.item('pendant', tableX, cy + 750, 0, { tint: '#efe7d8' });
  sofaEnd(b, m, '#d9b79a', true);
  bayChair(b, '#8c5648');
  // The old dining corner at the glass wall becomes a reading seat: a bench and a lamp.
  b.against('E', 2810, 3000, 'bench-seat', { w: 800, d: 420, finish: TEAK });
  b.item('lamp-floor', 2550, 3700, 0);
  b.marker([1400, 5200], 'IDEA (dining in the living room): a long oak table with a teak bench on each side and a yellow chair at each end, in the middle of the living end like the owners\' sketch. Dusty clay walls (the colour breaks at the beam line), pine boards, a kilim. The glass corner, below the fridge, becomes a reading seat.');
  b.marker([300, 3700], 'Music wall: the same fitted joinery as the other schemes. The table sits between the speakers and the sofa, so the sound crosses a table top (a little comb filtering); the benches are low (45 cm). The group is 1.5 m wide and ends 1.4 m from the sofa so the Warren can still unfold, which leaves 0.3 m between the west bench and the chimney breast: the benches are got onto from the ends.');
  return b;
}

// ---------------------------------------------------------------------------------------------------------------------
// 3. Dining in the kitchen: the table straddles the old partition line, a bench along the glass-brick wall below the fridge. Warm cream and teak.
// ---------------------------------------------------------------------------------------------------------------------

function diningInKitchen(main: Level): Builder {
  const b = firstFloorBase(main, 'open');
  const L = b.L;
  L.items = L.items.filter((i) => i.catalogueId !== 'table-dining' && i.catalogueId !== 'sofa-bed-warren');
  b.look([1400, 1500], { floor: 'floor-pale-oak-even', wall: paint('Soft cream'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  const m = musicWall(b, { usm: '#7a7d5b', sofaTint: LINEN, twoByOne: true, fitted: '#efe6d2' });
  kitchenBars(b, '#efe6d2', false); // the long table is here, so the breast table is drawn folded flat
  usmConsole(b, '#7a7d5b');
  // The table runs north to south across the old partition line (y 3370); the bench sits against the glass wall.
  const cx = 1700;
  const cy = 3050;
  const len = 1700;
  b.item('rug', cx, cy, 0, { w: 1700, d: 2600, tint: '#b99a82' });
  b.item('table-dining', cx, cy, 90, { w: len, d: 850, finish: OAK });
  b.against('E', 2810, cy, 'bench-seat', { w: 900, d: 420, finish: TEAK });
  for (let i = 0; i < 3; i++) b.item('chair-dining', cx - 425 - 170, cy - len / 2 + (len / 3) * (i + 0.5), 270, { finish: TEAK });
  chairsAtEnds(b, cx, cy, len, TEAK);
  b.item('pendant', cx, cy, 0, { tint: '#e8dcc2' });
  // Living end: the sofa on a kilim, a cream armchair in the bay, one lamp.
  sofaEnd(b, m, '#c4a58a');
  bayChair(b, '#e6dac3');
  b.marker([2100, 3000], 'IDEA (dining in the kitchen): the long table straddles the old partition line and a teak bench runs along the glass-brick wall, so the glass corner, just south of the fridge, is where you eat; the L-shaped kitchen stays as it is. Warm cream walls, teak, oak, an olive USM wall at the other end.');
  b.marker([300, 3700], 'Music wall: the same fitted joinery as the other schemes. The table is in the other half of the room, so the line from the speakers to the sofa is clear. The USM unit on the west wall is about 0.8 m from the table chairs: tight but passable.');
  return b;
}

// ---------------------------------------------------------------------------------------------------------------------
// The fallback plan (arched opening), dressed lightly: the owners' items, a chair in the bay, a rug.
// ---------------------------------------------------------------------------------------------------------------------

export function archFurnished(main: Level): Builder {
  const b = firstFloorBase(main, 'arch');
  b.look([1400, 1500], { floor: 'floor-pale-oak-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.look([2000, 5200], { floor: 'floor-pale-oak-even', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  const L = b.L;
  L.items = L.items.filter((i) => i.catalogueId !== 'sofa-bed-warren');
  const m = musicWall(b, { usm: '#d6d1c6', twoByOne: false });
  // The kitchen stays a kitchen (the architect's brief: no table fits in it), so the dressing is the living end: a chair in the bay.
  bayChair(b, '#d8cbb3');
  sofaEnd(b, m, '#e4dac6');
  b.marker([2900, m.sofa.y], 'IDEA: the lighter plan, dressed with the owners\' kit: the same screen, speakers and sofa as the open plan, a reading chair in the bay and no dining table: the kitchen is too narrow for one and the living end is for the sofa bed. If the full-width beam is refused, the music wall does not change (the Marantz and the turntable share the two speaker modules, because the partition pier takes the space for a 2 x 1).');
  return b;
}

export const FIRST_FLOOR_IDEAS: IdeaDef[] = [
  {
    floor: 'first',
    slug: 'japandi',
    name: 'Interior · Japandi minimal',
    summary: 'Pale oak, warm white and linen, very few pieces. The long room is the luxury; the screen drops in front of the chimney breast.',
    build: (main) => japandi(main).finish(),
  },
  {
    floor: 'first',
    slug: 'dining-in-living',
    name: 'Interior · Dining in the living room',
    summary: 'A table with a bench on each side, centred in the living end like the owners\' sketch. Dusty clay walls, teak, yellow chairs.',
    build: (main) => diningInLiving(main).finish(),
  },
  {
    floor: 'first',
    slug: 'dining-in-kitchen',
    name: 'Interior · Dining in the kitchen',
    summary: 'The table straddles the old partition line, with a bench along the glass-brick wall below the fridge. Warm cream, teak and a kilim.',
    build: (main) => diningInKitchen(main).finish(),
  },
  {
    floor: 'first',
    slug: 'arch-opening',
    name: 'Architect · Arched opening, lighter works',
    summary: 'A 1.7 m opening between two piers; the kitchen stays a room. The cheaper fallback if the full-width beam is refused, lightly furnished.',
    build: (main) => archFurnished(main).finish(),
  },
];
