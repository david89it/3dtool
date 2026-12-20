// Half-landing: the bathroom (2.25 x 2.2 m inside) and the 0.96 x 0.99 m cupboard next to it, off the
// landing. All three ideas annex the cupboard. A toilet needs about 650 mm of pan and 600 mm in front,
// 1.25 m in all, so in a 0.99 m cupboard it only works if the wall moves (first idea) or the front is
// the open bathroom (second idea). Reasons in docs/variants/concepts.md.
// Inside faces: back wall y -3483, left wall x 2270, right wall x 4520, partition y -1255.

import type { Level } from '../types';
import { Builder, paint } from './kit';
import type { IdeaDef } from './types';

const WET = 'Plumbing: the waste for a WC needs a fall to the soil stack. The stack position is not known yet, so check it before you commit. A plumber can tell you in an hour.';
const CUPBOARD = 'Check what the cupboard holds before you build over it: meters, a tank, pipes or the consumer unit may be in there and need to stay reachable.';
const FAN = 'A room with a shower needs an extractor fan, and a WC with no window needs one too: a 100 mm duct to the outside or the shaft. Allow for it.';

/** The cupboard's landing door goes: the wall becomes solid. */
function closeCupboardDoor(b: Builder): boolean {
  const w = b.wallAt([3507, -650]);
  if (!w || !w.openings.length) return b.skip('The cupboard door onto the landing was not found, so it was left as it is.');
  b.clearOpeningsAt([3507, -650]);
  return true;
}

const CREAM = '#efe7d8';

/**
 * The WC gets its 600 mm by moving the partition 300 mm north, so the cupboard is 1.29 m deep. A
 * 700 mm folding door in the bathroom side keeps the swing out of the way. The shower has a
 * glass-brick wing wall that borrows the window's light.
 */
function closetWc(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const gone = b.removeSpan([3507, -1255], [4635, -1255], 'Wall between the bathroom and the cupboard');
  if (gone) {
    b.wall([3507, -1255], [3507, -1555]);
    b.wall([3507, -1555], [4635, -1555]);
  }
  const door = gone ? b.door([4040, -1555], 700, { style: 'bifold', height: 2000 }) : undefined;
  // WC: the pan 650 mm deep against the back, 640 mm clear in front.
  b.against('S', -215, 4040, 'wc');
  // Shower in the north-east corner, 0.9 x 1.2 m along the right-hand wall, screened by a glass-brick wall.
  b.against('E', 4520, -2883, 'shower-walkin', { w: 1200, d: 800 });
  b.wall([4635, -2233], [3720, -2233], { thickness: 100, infill: 'glassBlock' });
  // Laundry tower in the back-left corner, basin under the window, towel rail below the tower.
  b.against('W', 2270, -2400, 'utility-tall', { finish: CREAM });
  b.against('N', -3483, 3150, 'vanity', { w: 650, finish: '#2b2a29' });
  b.against('W', 2270, -3200, 'towel-rail');
  b.look([3400, -2400], { floor: 'floor-tile-grey', wall: paint('Eucalyptus'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  b.look([4040, -800], { floor: 'floor-tile-grey', wall: paint('Forest'), ceiling: paint('Forest'), wood: paint('Forest') });
  b.name([4040, -800], 'WC');
  b.name([3400, -2400], 'Shower room');
  if (door) {
    b.marker([3000, -2900], 'IDEA: the cupboard becomes a proper WC and the partition moves 300 mm so the toilet has its 60 cm in front. The shower room keeps a generous shower behind a glass-brick screen, and the washer-dryer lives in a tall cupboard (stacked washer and dryer).');
    b.marker([4040, -1555], 'The wall moves about 300 mm into the bathroom (a stud wall: check on site). The WC is 96 cm wide and 1.29 m deep, with a 70 cm folding door so no swing eats the room. A WC next to a window-less wall needs an extractor.');
    b.marker([4000, -2233], 'Glass bricks (about 80 mm blocks) screen the shower from the room and keep the window\'s daylight in it, with no glass to clean. Needs a waterproof tray and a fall to the drain.');
    b.marker([2900, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
    b.marker([4300, -2900], FAN);
  }
  return b.finish();
}

function bathAndAlcove(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const open = b.removeSpan([3507, -1255], [4635, -1255], 'Wall between the bathroom and the cupboard');
  // The bath under the window, a laundry tower at its end, the basin on the left wall.
  b.against('N', -3483, 3070, 'bath', { w: 1600 });
  b.against('N', -3483, 4195, 'utility-tall', { w: 650, finish: CREAM });
  b.against('E', 4520, -1900, 'vanity', { w: 650, finish: '#efe7d8' });
  b.against('W', 2270, -2450, 'towel-rail');
  // The WC sits at the back of the alcove, with the whole bathroom as its front (keep it clear).
  b.against('S', -215, 4040, 'wc');
  b.look([3400, -2400], { floor: 'floor-encaustic', wall: paint('Plaster pink'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  b.name([3400, -2400], 'Bathroom');
  if (open) {
    b.marker([3000, -2900], 'IDEA: keep the bath. The cupboard is opened up as an alcove for the WC, so the bathroom keeps its bath and gains a toilet in the same room. The washer-dryer is stacked in a tall cupboard beside the bath. Plaster-pink walls and a pattern-tile floor.');
    b.marker([4040, -1255], 'The WC is open to the bathroom, with 1.2 m clear in front. If you want privacy, add a sliding or pocket door later, or a glass-brick screen. The wall you remove is probably a thin partition, but confirm on site.');
    b.marker([2900, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
    b.marker([4300, -2900], FAN);
  }
  return b.finish();
}

function wetRoom(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const wall = b.restyleSpan([3507, -1255], [4635, -1255], {}, 'Wall between the bathroom and the cupboard');
  const door = wall.length ? b.door([4040, -1255], 880, { style: 'bifold', height: 2100 }) : undefined;
  // Wet room: the shower takes the north-east corner; the basin is under the window, the WC below the shower.
  b.against('N', -3483, 3920, 'shower-walkin', { w: 1200, d: 900 });
  b.against('N', -3483, 2900, 'vanity', { w: 650, finish: '#24324a' });
  b.against('E', 4520, -2050, 'wc');
  b.against('W', 2270, -3100, 'towel-rail');
  // Laundry in the old cupboard, behind folding doors: 60 cm machine, a narrow tall cupboard beside.
  b.against('S', -215, 3860, 'washer-dryer', { d: 540 });
  b.against('S', -215, 4335, 'utility-tall', { w: 350 });
  b.look([3400, -2400], { floor: 'floor-tile-grey', wall: paint('Slate blue'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  b.look([4040, -700], { floor: 'floor-tile-grey', wall: paint('Chalk white'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  b.name([4040, -700], 'Laundry');
  b.name([3400, -2400], 'Wet room');
  if (door) {
    b.marker([3000, -2900], 'IDEA: a wet room with a level walk-in shower, and the old cupboard turned into a laundry cupboard with folding doors. The bathroom floor stays clear. Slate-blue walls, grey floor.');
    b.marker([4040, -1255], 'Folding doors close the washer-dryer away. Washing machines need a drain, a power point and a vented or condensing dryer: check what the cupboard already has.');
    b.marker([2900, -1700], 'Wet room: the whole floor needs tanking (waterproofing), a fall to the drain and an extractor fan. Building Control will ask about ventilation. Allow roughly £4,000 to £9,000 (rough guess).');
    b.marker([4300, -400], CUPBOARD);
  }
  return b.finish();
}

export const HALF_IDEAS: IdeaDef[] = [
  { floor: 'half', slug: 'closet-wc', name: 'Separate WC, shower room, laundry tower', summary: 'The cupboard becomes a proper WC (the wall moves 300 mm); a big shower with a glass-brick wing wall; the laundry stands in a tall cupboard.', build: closetWc },
  { floor: 'half', slug: 'bath-alcove', name: 'Bath kept, WC in the alcove', summary: 'The cupboard opens into the bathroom as a WC alcove, so you keep the bath; laundry is enclosed beside it.', build: bathAndAlcove },
  { floor: 'half', slug: 'wet-room', name: 'Wet room with laundry cupboard', summary: 'A level walk-in shower wet room, with the old cupboard turned into a laundry cupboard behind folding doors.', build: wetRoom },
];
