// The loft as the seed first had it (copied from the floor below, nothing measured). Kept only
// so a saved plan can be recognised as "never edited" and updated (see seedRefresh.ts).

import type { Level } from './types';
import { findWallNear } from '../geometry/wallGraph';
import { DEFAULT_KNEE, DEFAULT_PITCH } from '../geometry/roof';
import { uid } from './ids';
import { emptyLevel, marker, nameRooms, wall } from './seedBuild';
import { LEVEL_IDS } from './seed';

export function buildLoftV1(): Level {
  const L = emptyLevel(LEVEL_IDS.loft, 'Loft', 8800, 2200);
  // Not measured yet: the walls are copied from the floor below, so the loft fills the same
  // footprint. The ridge is guessed to run along the street (front to back slopes).
  wall(L, [-115, -165], [4635, -165], 'external');
  wall(L, [4635, -165], [4635, 7065], 'party');
  wall(L, [4635, 7065], [-115, 7065], 'external');
  wall(L, [-115, 7065], [-115, -165], 'party');
  nameRooms(L, [{ at: [2260, 3400], name: 'Loft' }]);
  const room = L.rooms.find((r) => r.name === 'Loft');
  const back = findWallNear(L, { x: 2000, y: -165 }, 5)?.wall;
  const front = findWallNear(L, { x: 2000, y: 7065 }, 5)?.wall;
  if (room && back && front) {
    room.slopes = [back, front].map((w) => ({ id: uid('sl'), wallId: w.id, kneeHeight: DEFAULT_KNEE, pitchDeg: DEFAULT_PITCH, estimated: ['knee', 'pitch'] }));
  }
  // The stair up from the second floor arrives here (same place, other end).
  L.stairs.push({
    id: uid('s'),
    pos: { x: 3330, y: 2300 },
    rotationDeg: -90,
    width: 700,
    length: 1300,
    toLevelId: LEVEL_IDS.second,
    direction: 'down',
  });
  marker(L, [2260, 3400], 'Dimensions unknown, measure on site.');
  marker(L, [2260, 3800], 'Loft walls are copied from the floor below. Measure the room.');
  marker(L, [2260, 500], 'Roof slope, back wall: knee-wall height (about 90 cm) and pitch (about 35 degrees) are estimated. Measure both.');
  marker(L, [2260, 6400], 'Roof slope, front wall: knee-wall height (about 90 cm) and pitch (about 35 degrees) are estimated. Measure both.');
  marker(L, [2260, 3000], 'Flat ceiling height (about 2.2 m) between the slopes: estimated. Measure.');
  return L;
}

