// Loft, interior pass: a TV snug. The loft is 2.05 m at the highest point and slopes down at 35 degrees from a 1.0 m knee wall at the
// back and the front, so the full-height strip is only about 0.1 m wide and everything is low. Inside faces: left (gable) wall x 0
// with a chimney breast (400 deep) at y 1580 to 2380 and another at y 4080 to 4680; back knee wall y 1580; front knee wall y 4680;
// the stair box on the right (x 3070 and beyond, y 2280 to 4845) with its door on the x 3070 wall at y 2380 to 3130.

import type { Level } from '../types';
import { Builder, paint } from './kit';
import type { IdeaDef } from './types';

const LINEN = '#d8cbb3';

/** Ceiling height of the loft at plan y (mm): 1.0 m at either knee wall, rising 35 degrees to the 2.05 m flat. */
export function loftHeightAt(y: number): number {
  const rise = Math.tan((35 * Math.PI) / 180);
  const s = Math.min(y - 1580, 4680 - y);
  return Math.min(2050, 1000 + Math.max(0, s) * rise);
}

export function loftSnug(main: Level): Builder {
  const b = new Builder(main);
  b.look([1500, 3300], { floor: 'floor-carpet-oatmeal', wall: paint('Putty'), ceiling: paint('Putty'), wood: paint('Chalk white') });
  // The TV wall: the flat part of the gable wall between the two chimney breasts is 1.70 m. A 2 x 1 low USM (1.5 m, 0.78 m high) holds the LG C9
  // on its stand; the panel's centre is 1.16 m up, a little above a seated eye, and its top (1.53 m) clears the slope.
  b.usm('W', 0, 3230, 2, 1, { finish: '#cfc9bd' });
  b.against('W', 40, 3230, 'tv-lg-c9-stand', { lift: 780 });
  // The seat: a low two-seater facing it, 1.5 m wide and 0.70 m high, with its back at x 2250 so the stair door's swing stays clear.
  b.against('E', 2250, 3230, 'sofa-2', { w: 1500, d: 850, h: 700, tint: LINEN });
  b.item('rug', 1500, 3230, 0, { w: 2300, d: 1700, tint: '#cdbd9f' });
  b.item('footstool', 1000, 2650, 0, { tint: '#9fa98b' });
  b.item('footstool', 1000, 3800, 0, { tint: '#9fa98b' });
  b.name([1500, 3300], 'TV snug');
  b.marker([1500, 3300], 'IDEA: a calm TV snug under the roof. The LG C9 55 inch sits on a low 2 x 1 USM on the gable wall; a low two-seater faces it on a rug with two poufs. Putty walls and ceiling, oatmeal carpet. The knee-wall eaves stay free for push-in boxes.');
  b.marker([300, 3230], 'TV wall: the USM is 0.78 m high and the LG on its stand brings the top to 1.53 m. The ceiling there is 1.5 to 2.05 m, so it fits; do not move the TV towards the front or back wall. The viewing distance is about 1.7 m, a little under the usual 2.1 m for 55 inches: sit back on the rug, or keep the stair door shut and slide the seat back.');
  b.marker([2650, 2750], 'The stair door swings into the loft (about 0.75 m): the seat\'s back stops at x 2250 so it never hits the seat. The low sides are for sitting on a cushion or for storage only: the ceiling is under 1.2 m within 0.3 m of either knee wall.');
  return b;
}

export const LOFT_IDEAS: IdeaDef[] = [
  {
    floor: 'loft',
    slug: 'tv-snug',
    name: 'Interior · Loft TV snug',
    summary: 'A calm TV snug: the LG C9 on a low USM on the gable wall, a low seat facing it, two poufs, putty walls and an oatmeal carpet.',
    build: (main) => loftSnug(main).finish(),
  },
];
