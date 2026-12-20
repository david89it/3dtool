// Loft, interior pass: a media room. The loft is a dual-pitch roof: the ridge runs along x between the two gables (the party walls), and
// both slopes fall to 0.5 m knee walls at the back (y 1580) and the front (y 4680), meeting a narrow flat ridge 2.05 m up. At 47 degrees the
// slopes reach 2.05 m after 1.445 m, so only a strip 0.49 m deep (y 2885 to 3375) is 1.9 m or higher. Everything else is for sitting, lying
// or storing low. Inside faces: left (gable) wall x 0 with chimney breasts (400 deep) at y 1580 to 2380 and 4080 to 4680; stair box on
// the right (inside face x 3020, y 2280 on) with its door on that wall at y 2380 to 3130, hinged at the back end and swinging into the loft.

import type { Level } from '../types';
import { Builder, paint } from './kit';
import type { IdeaDef } from './types';
import { wallEnds } from '../../geometry/wallGraph';
import { LOFT_KNEE, LOFT_PITCH, buildLoft } from '../seed';

const BACK_FACE = 1580;
const FRONT_FACE = 4680;
const COGNAC = '#7f4629';
const LINEN = '#d8cbb3';

/** Ceiling height of the loft at plan y (mm): 0.5 m at either knee wall, rising 47 degrees to the 2.05 m ridge. */
export function loftHeightAt(y: number): number {
  const rise = Math.tan((LOFT_PITCH * Math.PI) / 180);
  const s = Math.min(y - BACK_FACE, FRONT_FACE - y);
  return Math.min(2050, LOFT_KNEE + Math.max(0, s) * rise);
}

/** True when the loft still has the measured roof (knee walls on the back and front walls, the 0.5 m knee). An older or redrawn
 *  loft (the first full-footprint guess had the slopes on the short walls) does not, and the media room's fixed positions would not fit it. */
export function hasMeasuredLoftShape(main: Level): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < 60;
  const along = (y: number) => main.walls.some((w) => { const [a, b] = wallEnds(main, w); return near(a.y, y) && near(b.y, y); });
  const back = along(1415);
  const front = along(4845);
  const sloped = main.rooms.some((r) => (r.slopes ?? []).some((s) => near(s.kneeHeight, LOFT_KNEE)));
  return back && front && sloped;
}

export function loftMediaRoom(main: Level): Builder {
  // The idea is drawn for the measured loft. If the saved loft is an older shape, start from the measured one (same floor id and name).
  const base = hasMeasuredLoftShape(main) ? main : { ...buildLoft(), id: main.id, name: main.name, elevation: main.elevation };
  const b = new Builder(base);
  b.look([1500, 3300], { floor: 'floor-pale-oak-even', wall: paint('Biscuit'), ceiling: paint('Biscuit'), wood: paint('Warm white') });
  // The screen: the LG C9 on the Pedestal Bendy Low stand against the left gable, between the two chimney breasts (1.70 m of flat wall),
  // centred 3350 so its 1.23 m panel stays under the slope. Screen centre about 0.77 m up.
  b.against('W', 0, 3350, 'tv-lg-c9-pedestal');
  // The seat: the Togo faces it along the ridge, back to the stair box. Its back stops at x 2250 so the stair door can open fully.
  b.against('E', 2250, 3400, 'sofa-togo-2', { tint: COGNAC });
  b.item('rug', 1400, 3350, 0, { w: 1900, d: 1800, tint: '#cdbd9f' });
  b.item('footstool', 950, 2900, 0, { tint: LINEN });
  // Light where the ceiling is high enough: behind the Togo, inside the full-height strip.
  b.item('lamp-floor', 2650, 3350, 0);
  // Low storage in the knee-wall zone: a 2 x 1 USM (1.5 m wide, 0.75 m high) for records and blankets, 
  b.usm('N', BACK_FACE + 325, 1200, 2, 1, { finish: '#d9d0c0' });
  b.name([1500, 3300], 'Media room');
  b.marker([1500, 3300], 'IDEA: a media room under the roof. The LG C9 55 inch hangs on the Pedestal Bendy Low stand against the gable wall; the Togo 2-seater faces it along the ridge, on a rug, so you sit low and stand up in the full-height strip. Warm biscuit walls and ceiling, cognac Togo, one low USM in the knee-wall zone.');
  b.marker([300, 3350], 'The screen: the stand holds the LG with its lower edge about 0.40 m up and its centre about 0.77 m, a good height for low seating. It sits between the chimney breasts, centred 3.35 m from the back wall so the 1.23 m panel stays under both slopes (do not slide it more than 0.1 m towards either knee wall).');
  b.marker([1800, 3500], 'Viewing: about 1.6 m from eye to screen, a little closer than the 2.0 to 2.5 m usual for 55 inches (the app\'s Sofa to TV check says so). The stair door\'s swing is the limit: the Togo\'s back stops at x 2350, so it cannot move further from the screen. With a 4K OLED this is comfortable; if it feels too close, the only fix is a different stair door (sliding or pocket).');
  b.marker([1800, 3000], 'Headroom: only a strip about 0.5 m deep along the ridge (y 2885 to 3375) is 1.9 m or more. The Togo\'s 0.70 m back and 0.40 m seat sit well under the slopes at both ends, and you stand up at the ridge. The floor lamp stands in the same strip.');
  b.marker([1200, 1900], 'Low storage: the 0.75 m USM fits against the back knee wall (the ceiling there is 0.9 m at its front edge). It is for low things only: you cannot stand upright in front of it (the app\'s Headroom check says so).');
  return b;
}

export const LOFT_IDEAS: IdeaDef[] = [
  {
    floor: 'loft',
    slug: 'media-room',
    name: 'Interior · Loft media room',
    summary: 'A media room: the LG C9 on the Pedestal Bendy Low stand against the gable, the Togo facing it along the ridge, a rug, a floor lamp and low USM storage.',
    build: (main) => loftMediaRoom(main).finish(),
  },
];
