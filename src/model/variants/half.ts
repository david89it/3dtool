// Half-landing: the bathroom (2.5 x 2.4 m) and the 1.1 m cupboard next to it, off the landing.
// All three ideas take the cupboard into the bathroom and close its door from the landing.

import type { Level } from '../types';
import { Builder } from './kit';
import type { IdeaDef } from './types';

const WET = 'Plumbing: the waste for a WC needs a fall to the soil stack. The stack position is not known yet, so check it before you commit. A plumber can tell you in an hour.';
const CUPBOARD = 'Check what the cupboard holds before you build over it: meters, a tank, pipes or the consumer unit may be in there and need to stay reachable.';

/** The cupboard's landing door goes: the wall becomes solid. */
function closeCupboardDoor(b: Builder): boolean {
  const w = b.wallAt([3507, -650]);
  if (!w || !w.openings.length) return b.skip('The cupboard door onto the landing was not found, so it was left as it is.');
  b.clearOpeningsAt([3507, -650]);
  return true;
}

function closetWc(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const wall = b.restyleSpan([3507, -1255], [4635, -1255], { infill: 'glassBlock' }, 'Wall between the bathroom and the cupboard');
  const door = wall.length ? b.door([4040, -1255], 700, { style: 'sliding', height: 2000 }) : undefined;
  // Laundry tower in the corner, shower along the east wall, vanity under the window.
  b.against('W', 2270, -2600, 'utility-tall', { w: 700 });
  b.item('washer-dryer', 2570, -2600, 270);
  b.against('N', -3483, 3200, 'vanity', { w: 700 });
  b.against('E', 4520, -2733, 'shower-walkin', { w: 1500 });
  b.against('W', 2270, -3200, 'towel-rail');
  b.against('S', -215, 4040, 'wc', { d: 560 });
  b.name([4040, -700], 'WC');
  b.name([3400, -2400], 'Bathroom');
  if (door) {
    b.marker([3000, -2900], 'IDEA: the cupboard becomes a separate WC behind a glass-brick wall and a slim sliding door. The washer-dryer is stacked in a tall cupboard in the corner, and a big walk-in shower takes the east wall.');
    b.marker([4040, -1255], 'Compact WC: the pan is about 56 cm deep, which leaves little room in front inside this closet. A sliding door does not swing into it. Check the fit with a real pan.');
    b.marker([2900, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
  }
  return b.finish();
}

function bathAndAlcove(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const open = b.removeSpan([3507, -1255], [4635, -1255], 'Wall between the bathroom and the cupboard');
  b.against('N', -3483, 3070, 'bath', { w: 1600 });
  b.against('N', -3483, 4195, 'utility-tall', { w: 650 });
  b.item('washer-dryer', 4195, -3183, 0);
  b.against('W', 2270, -2420, 'vanity', { w: 700 });
  b.against('E', 4520, -2000, 'towel-rail');
  b.against('S', -215, 4040, 'wc');
  b.item('plant-small', 3700, -1900, 0);
  b.name([3400, -2400], 'Bathroom');
  if (open) {
    b.marker([3000, -2900], 'IDEA: keep the bath. The cupboard is opened up as an alcove for the WC, so the bathroom keeps its bath and gains a toilet in the same room. The washer-dryer is enclosed in a tall cupboard beside the bath.');
    b.marker([4040, -1255], 'The WC is open to the bathroom. If you want privacy, add a sliding or pocket door later, or a glass-brick screen. The wall you remove is probably a thin partition, but confirm on site.');
    b.marker([2900, -1700], WET);
    b.marker([4300, -400], CUPBOARD);
  }
  return b.finish();
}

function wetRoom(main: Level) {
  const b = new Builder(main);
  closeCupboardDoor(b);
  const wall = b.restyleSpan([3507, -1255], [4635, -1255], {}, 'Wall between the bathroom and the cupboard');
  const door = wall.length ? b.door([4040, -1255], 880, { style: 'bifold', height: 2100 }) : undefined;
  // Wet room: a large walk-in shower on the east wall, WC and vanity along the north and west walls.
  b.against('E', 4520, -2683, 'shower-walkin', { w: 1600, d: 800 });
  b.against('N', -3483, 3350, 'vanity', { w: 650 });
  b.against('W', 2270, -3000, 'wc');
  b.against('W', 2270, -2250, 'towel-rail');
  // Laundry in the old cupboard, behind folding doors.
  b.against('S', -215, 3860, 'washer-dryer', { d: 520 });
  b.against('S', -215, 4335, 'utility-tall', { w: 350 });
  b.name([4040, -700], 'Laundry');
  b.name([3400, -2400], 'Wet room');
  if (door) {
    b.marker([3000, -2900], 'IDEA: a wet room with a level walk-in shower, and the old cupboard turned into a laundry cupboard with folding doors. The bathroom floor stays clear.');
    b.marker([4040, -1255], 'Folding doors close the washer-dryer away. Washing machines need a vent or a condensing dryer, a drain and a power point: check what the cupboard already has.');
    b.marker([2900, -1700], 'Wet room: the whole floor needs tanking (waterproofing), a fall to the drain and an extractor fan. Building Control will ask about ventilation. Allow roughly £4,000 to £9,000 (rough guess).');
    b.marker([4300, -400], CUPBOARD);
  }
  return b.finish();
}

export const HALF_IDEAS: IdeaDef[] = [
  { floor: 'half', slug: 'closet-wc', name: 'WC behind glass bricks, laundry tower', summary: 'The cupboard becomes a WC closet with a slim sliding door; laundry stacks in a tall cupboard beside a big walk-in shower.', build: closetWc },
  { floor: 'half', slug: 'bath-alcove', name: 'Bath kept, WC in the alcove', summary: 'The cupboard opens into the bathroom as a WC alcove, so you keep the bath; laundry is enclosed beside it.', build: bathAndAlcove },
  { floor: 'half', slug: 'wet-room', name: 'Wet room with laundry cupboard', summary: 'A level walk-in shower wet room, with the old cupboard turned into a laundry cupboard behind folding doors.', build: wetRoom },
];
