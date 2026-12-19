// First floor: kitchen at the back, reception with the bay at the front. Four ideas for the wall
// between them (y = 3370, marked load-bearing in the plan).

import type { Level } from '../types';
import { Builder, seatTable } from './kit';
import type { IdeaDef } from './types';

const BEAM = 'Load-bearing wall: taking it out needs a steel beam, a structural engineer\'s design and Building Control sign-off. Allow roughly £4,000 to £9,000 for beam, propping and making good (rough guess), plus the landlord\'s licence.';
const FIRE = 'An open kitchen next to the stairs is the way out from the bedrooms: Building Control will probably ask for a fire door on the hall door, a heat alarm and maybe sprinklers.';

/** Dining in the bay: a round table with a banquette seat under the glass. */
function bayDining(b: Builder, round = true): void {
  if (round) {
    b.item('table-round', 1800, 6700, 0);
    b.item('chair-dining', 1800, 5980, 0);
    b.item('chair-dining', 1090, 6700, 270);
    b.item('chair-dining', 2510, 6700, 90);
  } else {
    b.item('table-dining', 1800, 6700, 0, { w: 1600 });
    b.item('chair-dining', 1400, 6080, 0);
    b.item('chair-dining', 2200, 6080, 0);
    b.item('bench-seat', 1800, 7170, 180, { w: 1000, d: 450 });
  }
  b.item('pendant', 1800, 6700, 0);
}

/**
 * Living area round the chimney breast: the Warren sofa faces it. A sofa bed needs about 1.4 m in
 * front of it to open, so the front stays clear of tables: the rug and side tables do the work.
 */
function livingAtChimney(b: Builder, sofaX: number, sofaY = 4800, north: 'books' | 'chair' | 'none' = 'books'): void {
  b.item('rug', sofaX - 900, sofaY, 90, { w: 2200, d: 1700 });
  b.item('sofa-bed-warren', sofaX, sofaY, 90);
  b.item('table-side', sofaX - 100, sofaY - 1150, 0);
  b.item('table-side', sofaX - 100, sofaY + 1150, 0);
  if (north === 'books') b.item('bookcase', 150, 3900, 270, { w: 800 });
  if (north === 'chair') b.item('armchair', 450, 3950, 270, { w: 800 });
  b.item('bookcase', 150, 6460, 270, { w: 800 });
}

/**
 * The kitchen in the back room: a galley along the back wall (sink under the window, fridge at
 * the end) and an island with the hob and worktop on both sides of it, facing the cooks.
 */
function galley(b: Builder, stools: boolean): void {
  b.run('N', 0, 0, [['kitchen-base-600', 600], ['kitchen-sink', 1000], ['dishwasher', 600], ['fridge-freezer', 600]]);
  b.run('S', 2300, 600, [['kitchen-base-600', 500], ['kitchen-hob', 600], ['kitchen-base-600', 500]]);
  if (stools) {
    b.item('bar-stool', 850, 2520, 0);
    b.item('bar-stool', 1400, 2520, 0);
    b.item('bar-stool', 1950, 2520, 0);
  }
  b.item('pendant', 1400, 2000, 0);
}

function openBeam(main: Level) {
  const b = new Builder(main);
  const open = b.removeSpan([-115, 3370], [2860, 3370], 'The wall between kitchen and reception');
  b.flipSwing([2860, 2925]);
  // Kitchen: a galley along the back and an island with the hob, stools on the living side.
  galley(b, true);
  bayDining(b);
  livingAtChimney(b, 3100, 4800, 'chair');
  if (open) {
    b.name([1400, 1500], 'Kitchen & living');
    b.marker([1400, 3370], 'IDEA: take out the wall between kitchen and reception for one long room. Cooking at the back, an island facing the room, then sofas, and dining in the bay.');
    b.marker([2400, 3370], BEAM);
    b.marker([2860, 2300], FIRE);
    b.marker([450, 3600], 'Chimney breast alcoves become a bookcase and a reading chair. Check the flues are capped and vented before you fill them.');
  }
  return b.finish();
}

function glazedSliding(main: Level) {
  const b = new Builder(main);
  const ws = b.restyleSpan([-115, 3370], [2860, 3370], { infill: 'glazedScreen' }, 'The wall between kitchen and reception');
  b.flipSwing([2860, 2925]);
  const door = ws.length ? b.door([1350, 3370], 2500, { style: 'sliding', glazed: true, height: 2300 }) : undefined;
  galley(b, false);
  // Dining sits just behind the glass; the sofa bed faces the chimney breast from the east wall.
  b.item('table-dining', 1500, 4300, 0, { w: 1400 });
  seatTable(b, 1500, 4300, 1400, 900, 2);
  b.item('pendant', 1500, 4300, 0);
  b.item('rug', 2900, 5800, 90, { w: 2000, d: 1400 });
  b.item('sofa-bed-warren', 4040, 5800, 90);
  b.item('armchair', 1650, 5700, 270);
  b.item('armchair', 1650, 6550, 270);
  b.item('lamp-floor', 700, 6600, 0);
  b.item('bookcase', 150, 3900, 270, { w: 800 });
  b.item('bookcase', 150, 6460, 270, { w: 800 });
  if (door) {
    b.marker([1350, 3370], 'IDEA: keep two rooms, but make the wall a steel-framed glass screen with wide sliding doors (about 2.5 m). Open for friends, shut against cooking smells.');
    b.marker([2400, 3370], 'The wall is load-bearing: a 2.5 m opening needs a steel beam and an engineer. Allow roughly £3,000 to £7,000 for the beam and £4,000 to £9,000 for glazed sliding doors (rough guess). Building Control sign-off needed.');
    b.marker([2860, 2300], 'Glass keeps the stairs lit and the way out visible, but the kitchen still opens onto the stairs: ask Building Control about a fire door on the hall door.');
  }
  return b.finish();
}

function glassBrick(main: Level) {
  const b = new Builder(main);
  const ok = b.restyleSpan([-115, 3370], [900, 3370], {}, 'Solid part of the wall');
  const brick = b.restyleSpan([2260, 3370], [2860, 3370], { infill: 'glassBlock' }, 'Glass-brick part of the wall');
  const mid = b.restyleSpan([900, 3370], [2260, 3370], {}, 'Opening part of the wall');
  b.flipSwing([2860, 2925]);
  const op = mid.length ? b.door([1580, 3370], 1160, { type: 'opening', height: 2200 }) : undefined;
  galley(b, false);
  b.item('sideboard', 700, 3645, 0, { w: 1300 });
  bayDining(b, false);
  livingAtChimney(b, 3150, 4800, 'none');
  if (ok.length && brick.length && op) {
    b.marker([1580, 3370], 'IDEA: keep part of the wall for kitchen units, open a 1.2 m doorway, and fill the end with glass bricks so light passes between the rooms.');
    b.marker([2700, 3370], 'Glass bricks: blocks about 80 mm thick in a mortar or channel frame. They pass light but you cannot see through them, which is good for privacy and for hiding a messy kitchen.');
    b.marker([500, 3370], 'Load-bearing wall: the wider doorway needs a steel beam or lintel and an engineer. Allow roughly £2,500 to £6,000 (rough guess). Building Control sign-off needed.');
  }
  b.name([1400, 1500], 'Kitchen');
  return b.finish();
}

function bayKitchen(main: Level) {
  const b = new Builder(main);
  // A wide cased opening keeps the two rooms separate: a quiet snug and a big kitchen-dining room.
  const wall = b.restyleSpan([-115, 3370], [2860, 3370], {}, 'The wall between kitchen and reception');
  const op = wall.length ? b.door([1000, 3370], 1800, { type: 'opening', height: 2200 }) : undefined;
  b.flipSwing([2860, 2925]);
  // The old kitchen becomes a snug at the back: the sofa bed under the window.
  b.against('N', 0, 1400, 'sofa-bed-warren');
  b.item('table-side', 270, 280, 0);
  b.item('table-side', 2550, 280, 0);
  b.item('rug', 1650, 1550, 0, { w: 2000, d: 1100 });
  b.item('lamp-floor', 2550, 3050, 0);
  // The kitchen moves to the front: along the front wall under the window, and up the east wall.
  b.run('S', 6900, 2900, [['dishwasher', 600], ['kitchen-sink', 1000]]);
  b.run('E', 4520, 4600, [['fridge-freezer', 600], ['kitchen-tall', 600], ['kitchen-hob', 500]]);
  b.item('table-dining', 1900, 5100, 0, { w: 1800 });
  seatTable(b, 1900, 5100, 1800, 900, 3);
  b.item('pendant', 1900, 5100, 0);
  b.item('bench-seat', 1800, 6730, 180, { w: 1000, d: 450 });
  if (op) {
    b.name([1400, 1500], 'Snug');
    b.name([2000, 5200], 'Kitchen & dining');
    b.marker([1000, 3370], 'IDEA: swap the rooms. The old kitchen becomes a quiet snug with the back window; cooking and dining move to the big front room with the bay. A wide opening links the two.');
    b.marker([2400, 3370], BEAM);
    b.marker([3900, 6500], 'Moving the kitchen to the front means new water and waste pipes about 6 m from the soil stack. Ask a plumber whether it falls properly or needs a pump. The landlord must agree, and a gas hob needs a new supply.');
    b.marker([4250, 5200], FIRE);
  }
  return b.finish();
}

export const FIRST_IDEAS: IdeaDef[] = [
  { floor: 'first', slug: 'open-beam', name: 'Open plan with steel beam', summary: 'One long kitchen-living room: the wall comes out and a steel beam carries the floor above.', build: openBeam },
  { floor: 'first', slug: 'glazed-sliding', name: 'Glazed sliding doors, Crittall style', summary: 'The wall becomes a steel-framed glass screen with 2.5 m sliding doors: open for friends, shut for cooking smells.', build: glazedSliding },
  { floor: 'first', slug: 'glass-brick', name: 'Glass bricks and a wide doorway', summary: 'Part of the wall stays for kitchen units, a 1.2 m cased doorway opens, and glass bricks borrow light.', build: glassBrick },
  { floor: 'first', slug: 'kitchen-bay', name: 'Kitchen in the bay, snug at the back', summary: 'Swap the rooms: a quiet snug in the old kitchen, cooking and dining in the big front room, linked by a wide opening.', build: bayKitchen },
];
