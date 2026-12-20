// Loft: not measured yet, so both ideas are guesses. The room is the floor below's outline with a
// pitched roof (knee wall about 90 cm, pitch about 35 degrees). Tall things only fit in the middle strip.

import type { Level } from '../types';
import { Builder, paint } from './kit';
import type { IdeaDef } from './types';

const GUESS = 'SPECULATIVE: the loft has not been measured and may not be yours to convert. Check your lease for who owns the roof space, and ask the freeholder. A conversion needs planning checks, Building Regulations (stairs, fire escape, insulation) and a structural survey.';

function suite(main: Level) {
  const b = new Builder(main);
  // A shower room in the tall middle strip on the west side, door in its east wall.
  const walls = [
    b.wall([-115, 2300], [1900, 2300]),
    b.wall([1900, 2300], [1900, 4300]),
    b.wall([1900, 4300], [-115, 4300]),
  ];
  const door = walls[1].length ? b.door([1900, 3600], 760, { style: 'pocket', height: 2000 }) : undefined;
  b.against('N', 2350, 450, 'shower-tray');
  b.against('N', 2350, 1650, 'wc');
  b.against('S', 4250, 1350, 'vanity', { w: 600 });
  // Bedroom: double bed with its head on the party wall, eaves cupboards low under the slopes.
  b.against('E', 4520, 4400, 'bed-double', { tint: '#cbbfa8' });
  b.against('E', 4520, 3350, 'bedside-table');
  b.against('E', 4520, 5450, 'bedside-table');
  b.item('rug', 3500, 4400, 0, { w: 2000, d: 2000 });
  b.run('S', 6900, 300, [['cupboard-eaves', 1500, { h: 800 }], ['cupboard-eaves', 1500, { h: 800 }]]);
  b.run('N', 0, 300, [['cupboard-eaves', 1500, { h: 800 }], ['cupboard-eaves', 1500, { h: 800 }]]);
  b.against('S', 6900, 3800, 'drawers-chest', { w: 900, h: 800 });
  b.look([3800, 4400], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Warm white') });
  b.look([900, 3300], { floor: 'floor-tile-grey', wall: paint('Deep teal'), ceiling: paint('Deep teal'), wood: paint('Deep teal') });
  b.name([3800, 4400], 'Main bedroom');
  b.name([900, 3300], 'Shower room');
  if (door) {
    b.marker([2500, 3300], GUESS);
    b.marker([900, 3300], 'IDEA: a main bedroom suite in the loft: double bed on the party wall, a shower room in the tallest part, and low cupboards under the slopes. Allow roughly £60,000 to £100,000 for a conversion like this (rough guess, before any structural work).');
    b.marker([900, 2300], 'A WC here needs a waste pipe down to the stack: ask a plumber. A macerator pump is a fallback.');
  }
  return b.finish();
}

function studio(main: Level) {
  const b = new Builder(main);
  b.against('W', 0, 2550, 'desk', { w: 1600 });
  b.item('chair-desk', 900, 2550, 90);
  b.against('W', 0, 4150, 'desk', { w: 1500 });
  b.item('chair-desk', 900, 4150, 90);
  b.against('E', 4520, 4400, 'sofa-bed-warren', { tint: '#6b7f9c' });
  b.item('rug', 3300, 4400, 90, { w: 2200, d: 1600 });
  b.run('S', 6900, 300, [['cupboard-eaves', 1500, { h: 800 }], ['cupboard-eaves', 1500, { h: 800 }], ['cupboard-eaves', 1200, { h: 800 }]]);
  b.run('N', 0, 300, [['cupboard-eaves', 1500, { h: 800 }], ['cupboard-eaves', 1500, { h: 800 }]]);
  b.item('pendant', 3050, 4400, 0);
  b.item('table-side', 4300, 3150, 0);
  b.look([2260, 3400], { floor: 'floor-pale-oak', wall: paint('Pale stone'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.name([2260, 3400], 'Studio');
  b.marker([2260, 3000], GUESS);
  b.marker([2260, 4000], 'IDEA: a studio or office for two, with long desks under the tallest wall, a guest sofa bed and low cupboards under the slopes. Rooflights would help a lot: they need planning checks and are not drawn here.');
  return b.finish();
}

export const LOFT_IDEAS: IdeaDef[] = [
  { floor: 'loft', slug: 'main-suite', name: 'Loft: main bedroom with shower room', summary: 'A guess: double bed, a shower room in the tall middle strip and low cupboards under the slopes.', build: suite },
  { floor: 'loft', slug: 'studio', name: 'Loft: studio for two', summary: 'A guess: two desks, a sofa bed for guests and storage under the slopes. Rooflights would transform it.', build: studio },
];
