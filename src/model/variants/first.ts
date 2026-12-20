// First floor: kitchen at the back (2.8 m wide), reception with the bay at the front (4.5 m wide).
// Four ideas for the wall between them (y = 3370, marked load-bearing in the plan). The reasoning
// for each is in docs/variants/concepts.md. Inside faces: the back wall is y 0, the left wall x 0,
// the right wall of the kitchen x 2810 and of the reception x 4520, the front wall y 6900.

import type { Level } from '../types';
import { Builder, paint } from './kit';
import type { IdeaDef } from './types';

const BEAM = 'Load-bearing wall: taking it out needs a steel beam, a structural engineer\'s design and Building Control sign-off. Allow roughly £4,000 to £9,000 for beam, propping and making good (rough guess), plus the landlord\'s licence.';
const FIRE = 'An open kitchen next to the stairs is the way out from the bedrooms: Building Control will probably ask for a fire door on the hall door, a heat alarm and maybe sprinklers.';

// Colours used for painted cabinets and soft furnishings (hex, so they read the same in every picture).
const FOREST = '#2f4a3a';
const TERRACOTTA = '#b5593f';
const OCHRE = '#c8963e';
const INKY = '#24324a';
const OAT = '#d8c3a5';
const DUCK = '#9fbfbd';

/**
 * Lounge round the chimney breast: a TV on the breast, the sofa 2 m from it facing it across a rug
 * that holds the coffee table, one armchair across the table. The hall door swings in at the right.
 */
function lounge(b: Builder, o: { sofa: string; sofaTint: string; chairTint: string; rugTint: string; armchair?: boolean; tv?: boolean; cy?: number; sx?: number; lamp?: boolean }): void {
  const cy = o.cy ?? 5500;
  const sx = o.sx ?? 2450;
  const half = o.sofa === 'sofa-2' ? 850 : 1100;
  b.item('rug', sx - 650, cy, 90, { w: o.armchair === false ? 1900 : 2100, d: 1700, tint: o.rugTint });
  b.item(o.sofa, sx, cy, 90, { tint: o.sofaTint });
  b.item('footstool', sx - 800, cy, 0, { tint: o.chairTint });
  if (o.armchair !== false) b.item('armchair', sx - 1000, cy + 950, 180, { tint: o.chairTint });
  if (o.tv !== false) b.against('W', 320, 5650, 'tv-unit', { w: 1300 });
  b.item('table-side', sx, cy - half - 300, 0);
  if (o.lamp !== false) b.item('lamp-floor', sx, cy + half + 200, 0);
  b.against('W', 0, 6460, 'bookcase', { w: 800 });
}

function openBeam(main: Level) {
  const b = new Builder(main);
  const open = b.removeSpan([-115, 3370], [2860, 3370], 'The wall between kitchen and reception');
  b.flipSwing([2860, 2925]);
  // Cooking: pantry column, sink under the window, dishwasher, fridge. The island (hob and oven, facing the cook) is 1.05 m away.
  b.run('N', 0, 0, [['kitchen-tall', 600], ['kitchen-sink', 1000], ['dishwasher', 600], ['fridge-freezer', 600]]);
  for (const it of b.L.items.filter((i) => i.catalogueId === 'kitchen-tall')) it.finish = '#efe7d8';
  b.run('S', 2300, 420, [['kitchen-base-600', 300, { finish: FOREST }], ['kitchen-hob', 600, { finish: FOREST }], ['kitchen-base-600', 300, { finish: FOREST }]]);
  // The table runs on from the island, 75 cm beyond it: a banquette on the chimney wall, three chairs opposite.
  b.item('table-dining', 1050, 3650, 90, { w: 1200, finish: '#b98f5e' });
  b.item('bench-seat', 225, 3650, 270, { w: 1100, d: 450, tint: OCHRE });
  for (const y of [3400, 3900]) b.item('chair-dining', 1670, y, 90);
  b.item('pendant', 1050, 3650, 0);
  b.item('pendant', 1020, 2000, 0);
  lounge(b, { sofa: 'sofa-3', sofaTint: TERRACOTTA, chairTint: OCHRE, rugTint: OAT });
  // The bay: a window seat and a plant, nothing across the view.
  b.item('bench-seat', 1800, 7190, 180, { w: 800, d: 400, tint: OAT });
  b.look([1400, 1500], { floor: 'floor-herringbone', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  if (open) {
    b.name([1400, 1500], 'Kitchen & living');
    b.marker([1400, 3370], 'IDEA: take out the wall between kitchen and reception for one long room. Cooking at the back, the island and the dining table share one axis, the sofa faces the chimney breast and the bay is a window seat.');
    b.marker([2400, 3370], BEAM);
    b.marker([2860, 2300], FIRE);
    b.marker([4300, 3900], 'The TV sits on the chimney breast. Check the flue is capped and vented before you fix a heavy TV or build a fire surround there.');
    b.marker([1020, 1650], 'The kitchen is 2.8 m wide, so the island is short (1.2 m): 1.05 m to the worktop opposite, 1.2 m past its east end. A plumber and electrician must check the hob supply to the island before the floor goes down.');
  }
  return b.finish();
}

function glazedSliding(main: Level) {
  const b = new Builder(main);
  const ws = b.restyleSpan([-115, 3370], [2860, 3370], { infill: 'glazedScreen' }, 'The wall between kitchen and reception');
  b.flipSwing([2860, 2925]);
  const door = ws.length ? b.door([1350, 3370], 2500, { style: 'sliding', glazed: true, height: 2300 }) : undefined;
  // Kitchen: fridge, sink under the window, dishwasher, hob; a round breakfast table in the middle.
  b.run('N', 0, 0, [['fridge-freezer', 600], ['kitchen-sink', 1000], ['kitchen-base-600', 400], ['kitchen-hob', 600], ['kitchen-base-600', 200]]);
  b.item('table-round', 1600, 2150, 0, { finish: '#efe7d8' });
  b.item('chair-dining', 1600, 2830, 180);
  b.item('chair-dining', 2330, 2150, 90);
  b.item('pendant', 1600, 2150, 0);
  b.against('W', 320, 3000, 'shelving-alcove', { w: 600 });
  // Lounge: the sofa faces the chimney breast and the TV on it, with an armchair across the coffee table.
  lounge(b, { sofa: 'sofa-3', sofaTint: INKY, chairTint: OCHRE, rugTint: '#cbbfa8' });
  b.item('bench-seat', 1800, 7190, 180, { w: 800, d: 400, tint: '#cbbfa8' });
  b.look([1400, 1500], { floor: 'floor-concrete', wall: paint('Sage'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  b.look([2000, 5200], { floor: 'floor-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Off-black') });
  if (door) {
    b.marker([1350, 3370], 'IDEA: keep two rooms, but make the wall a steel-framed glass screen with wide sliding doors (about 2.5 m). Open for friends, shut against cooking smells. The kitchen is sage with a concrete-look floor; the lounge is oak and warm white.');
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
  // Kitchen: a run on the back wall, a hob on the stub of wall.
  b.run('N', 0, 0, [['fridge-freezer', 600], ['kitchen-sink', 1000], ['kitchen-base-600', 400], ['kitchen-hob', 600], ['kitchen-base-600', 200]]);
  b.run('S', 3320, 300, [['dishwasher', 600]]);
  b.item('pendant', 1500, 1700, 0);
  b.against('N', 3420, 450, 'sideboard', { w: 800 });
  // Dining in the bay: a banquette under the glass and a table with room to push the chairs back.
  b.item('table-dining', 1500, 6450, 0, { w: 1200 });
  b.item('chair-dining', 1250, 5830, 0);
  b.item('chair-dining', 1750, 5830, 0);
  b.item('bench-seat', 1600, 7190, 180, { w: 700, d: 400, tint: TERRACOTTA });
  b.item('pendant', 1500, 6450, 0);
  // Lounge at the hall end: the sofa faces the breast, an armchair sits in front of it.
  lounge(b, { sofa: 'sofa-2', sofaTint: TERRACOTTA, chairTint: OCHRE, rugTint: OAT, armchair: false, tv: false, cy: 5500, sx: 3300, lamp: false });
  b.against('W', 320, 4850, 'armchair', { tint: OCHRE });
  b.look([1400, 1500], { floor: 'floor-chevron', wall: paint('Pale stone'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  b.look([2000, 5200], { floor: 'floor-chevron', wall: paint('Pale stone'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  if (ok.length && brick.length && op) {
    b.accent([500, 3370], [500, 3800], paint('Terracotta'));
    b.marker([1580, 3370], 'IDEA: keep part of the wall for kitchen units, open a 1.2 m doorway, and fill the end with glass bricks so light passes between the rooms. Dining sits in the bay on a terracotta banquette.');
    b.marker([2700, 3370], 'Glass bricks: blocks about 80 mm thick in a mortar or channel frame. They pass light but you cannot see through them, which is good for privacy and for hiding a messy kitchen.');
    b.marker([500, 3370], 'Load-bearing wall: the wider doorway needs a steel beam or lintel and an engineer. Allow roughly £2,500 to £6,000 (rough guess). Building Control sign-off needed.');
    b.marker([3300, 4600], 'The sofa group sits clear of the hall door swing; the dining table has 90 cm to push chairs back and the banquette stays out of the way of the bay glass.');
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
  // The old kitchen becomes a snug at the back: the sofa bed under the window, its bed zone clear.
  b.against('N', 0, 1400, 'sofa-bed-warren', { tint: '#6b7f9c' });
  b.item('table-side', 270, 280, 0);
  b.item('table-side', 2550, 280, 0);
  b.item('rug', 1450, 1500, 0, { w: 2200, d: 1500, tint: '#cbbfa8' });
  b.item('lamp-floor', 2550, 3050, 0);
  b.against('W', 320, 2975, 'shelving-alcove', { w: 600 });
  // The kitchen moves to the front: the sink under the east window, the hob beside it, the tall
  // fridge, oven tower and dishwasher up the right-hand wall.
  b.run('S', 6900, 2864, [['kitchen-hob', 600, { finish: DUCK }], ['kitchen-base-600', 256, { finish: DUCK }], ['kitchen-sink', 800, { finish: DUCK }]]);
  b.run('E', 4520, 4600, [['fridge-freezer', 600]]);
  b.item('table-dining', 1900, 5350, 90, { w: 1800, finish: '#6e4b33' });
  for (const y of [4900, 5350, 5800]) {
    b.item('chair-dining', 1280, y, 270);
    b.item('chair-dining', 2520, y, 90);
  }
  b.item('pendant', 1900, 5350, 0);
  b.item('bench-seat', 1800, 7190, 180, { w: 800, d: 400, tint: '#efe7d8' });
  b.look([1400, 1500], { floor: 'floor-carpet-oatmeal', wall: paint('Deep teal'), ceiling: paint('Deep teal'), wood: paint('Deep teal') });
  b.look([2000, 5200], { floor: 'floor-herringbone', wall: paint('Duck egg'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  if (op) {
    b.name([1400, 1500], 'Snug');
    b.name([2000, 5200], 'Kitchen & dining');
    b.marker([1000, 3370], 'IDEA: swap the rooms. The old kitchen becomes a deep teal snug with the back window; cooking and dining move to the big front room with the bay. A wide opening links the two.');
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
