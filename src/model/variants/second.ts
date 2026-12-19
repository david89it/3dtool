// Second floor: Bedroom 2 at the back is the guest room (2.8 x 3.3 m), Bedroom 1 at the front.
// Three ideas for the guest room built round a fold-down wall bed, and one for Bedroom 1.

import type { Level } from '../types';
import { Builder } from './kit';
import type { IdeaDef } from './types';

const BED_SIZE = 'The wall bed with a desk is a typical size, not one maker\'s figures. Real ones differ: check the maker\'s sizes, and that the wall can carry it (it is fixed to the wall and loads it when the bed is down).';

/** Shelves in both chimney alcoves of the guest room. */
function guestAlcoves(b: Builder, north = true): void {
  if (north) b.against('W', 0, 500, 'shelving-alcove', { w: 850 });
  b.against('W', 0, 2985, 'shelving-alcove', { w: 650 });
}

function studyByDay(main: Level) {
  const b = new Builder(main);
  const bed = b.against('E', 2810, 1525, 'bed-murphy-desk');
  b.item('chair-desk', 2300, 350, 0);
  guestAlcoves(b);
  b.against('N', 0, 1100, 'drawers-chest', { w: 900 });
  b.against('S', 3350, 900, 'armchair', { d: 900 });
  b.item('lamp-floor', 1700, 3100, 0);
  b.item('rug', 1300, 1700, 90, { w: 2000, d: 1400 });
  b.item('plant-small', 2600, 3000, 0);
  b.name([1400, 1700], 'Guest room & study');
  if (bed) {
    b.marker([2400, 1500], 'IDEA: a study by day, a double bed at night. The wall bed has a desk shelf on its front that stays level as the bed comes down. Shelves fill the chimney alcoves and an armchair makes a reading corner.');
    b.marker([2100, 700], BED_SIZE);
    b.marker([1100, 1700], 'Pull the desk chair across to work: it is parked by the window so the bed has room to fold down. Wall beds on a studio partition wall need a solid fixing: the east wall here is a thin partition, so check it.');
  }
  return b.finish();
}

function morphySideways(main: Level) {
  const b = new Builder(main);
  const bed = b.against('E', 2810, 1500, 'bed-murphy-studio-h');
  b.against('N', 0, 850, 'desk', { w: 900 });
  b.item('chair-desk', 850, 850, 0);
  b.against('S', 3350, 850, 'wardrobe-hinged', { w: 1000 });
  b.against('S', 3350, 1700, 'armchair', { w: 700, d: 850 });
  b.against('W', 0, 3000, 'shelving-alcove', { w: 650 });
  b.item('rug', 1500, 1700, 90, { w: 2000, d: 1400 });
  b.name([1400, 1700], 'Guest room');
  if (bed) {
    b.marker([2500, 1500], 'IDEA: the real Studio MORPHY wall bed on the east wall (folds sideways, 135 x 190 cm), a proper desk under the window, a wardrobe and a reading chair. It is the same bed as your furniture list, about £1,300.');
    b.marker([2100, 700], 'The bed needs about 1.5 m clear in front of the wall when it is down. Keep the desk chair and the rug-edge clear of that zone.');
  }
  return b.finish();
}

function glassBrickLight(main: Level) {
  const b = new Builder(main);
  b.clearOpeningsAt([2860, 2925]);
  const bricks = b.restyleSpan([2860, -165], [2860, 1400], { infill: 'glassBlock' }, 'The wall between the guest room and the landing');
  const door = b.door([2860, 2925], 750, { style: 'pocket', height: 2100 });
  const bed = b.against('S', 3350, 1225, 'bed-murphy-desk');
  b.item('chair-desk', 1450, 500, 0);
  b.against('N', 0, 2300, 'bench-seat', { w: 900, d: 450 });
  b.against('W', 0, 500, 'armchair', { w: 850 });
  b.against('W', 0, 2985, 'shelving-alcove', { w: 650 });
  b.name([1400, 1700], 'Guest room & study');
  if (bed && door && bricks.length) {
    b.marker([2860, 700], 'IDEA: glass bricks in the landing wall borrow daylight from the guest room for the dark landing, and a pocket door frees the corner so the wall bed can sit on the long wall.');
    b.marker([2860, 2300], 'A pocket door needs a stud wall with a hollow to slide into. The wall here is a thin partition so it may work, but check there are no pipes or cables inside. The glass bricks must keep the wall\'s fire and sound rating: ask Building Control.');
    b.marker([1200, 3000], BED_SIZE);
  }
  return b.finish();
}

function bedroomSuite(main: Level) {
  const b = new Builder(main);
  const screen = b.restyleSpan([3790, 3400], [3790, 4580], { infill: 'glazedScreen' }, 'Wall between Bedroom 1 and the cupboard');
  const door = screen.length ? b.door([3790, 4000], 800, { style: 'sliding', glazed: true, height: 2200 }) : undefined;
  b.clearOpeningsAt([4240, 4580]);
  b.against('N', 3450, 1750, 'bed-double');
  b.against('N', 3450, 700, 'bedside-table');
  b.against('N', 3450, 2700, 'bedside-table');
  b.against('W', 0, 3965, 'cupboard-alcove', { w: 900 });
  b.against('W', 0, 6385, 'cupboard-alcove', { w: 900 });
  b.against('S', 6900, 2330, 'drawers-chest', { w: 900 });
  b.against('S', 6900, 4050, 'armchair');
  b.item('rug', 1750, 5000, 90);
  b.against('E', 4520, 3800, 'shelving-alcove', { w: 1200 });
  b.name([4180, 3800], 'Dressing closet');
  if (door) {
    b.marker([3790, 4000], 'IDEA: the cupboard becomes a glass-fronted dressing closet with a sliding door, and both chimney alcoves become built-in wardrobes. The bed sits on the quiet wall, away from the stairs.');
    b.marker([4180, 3400], 'Check the ceiling height in the closet: it sits under the loft stair, so it may slope. It also may hold pipes or the meter.');
    b.marker([3790, 3500], 'The glazed screen replaces a thin partition. Check it is not holding up the stair above before you cut it.');
  }
  return b.finish();
}

export const SECOND_IDEAS: IdeaDef[] = [
  { floor: 'second', slug: 'study-by-day', name: 'Guest room: study by day', summary: 'A wall bed with a fold-out desk on its front, shelves in the chimney alcoves and a reading chair.', build: studyByDay },
  { floor: 'second', slug: 'morphy-desk', name: 'Guest room: Morphy bed and desk', summary: 'The real Studio MORPHY sideways bed on the east wall, plus a proper desk under the window.', build: morphySideways },
  { floor: 'second', slug: 'glass-brick-light', name: 'Guest room: glass bricks and pocket door', summary: 'Glass bricks lend daylight to the landing; a pocket door frees the corner for a wall bed with a desk.', build: glassBrickLight },
  { floor: 'second', slug: 'bedroom-suite', name: 'Bedroom 1: dressing closet and alcoves', summary: 'The stair cupboard becomes a glass-fronted dressing closet; the chimney alcoves become wardrobes.', build: bedroomSuite },
];
