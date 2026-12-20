// The loft as the seed had it at revisions 2 and 3: measured off the agent's floor plan, but with a guessed roof
// (1.0 m knee walls, 35 degree slopes). Kept only so a saved plan can be recognised as "never edited" and updated
// (see seedRefresh.ts).

import type { Level } from './types';
import { findWallNear } from '../geometry/wallGraph';
import { DEFAULT_PITCH } from '../geometry/roof';
import { uid } from './ids';
import { chimneyBreastAtWall, chimneyItem, emptyLevel, marker, nameRooms, opening, wall } from './seedBuild';
import { LEVEL_IDS } from './seed';

/**
 * The loft as measured off the agent's floor plan (scaled against the labelled second floor).
 * Only the usable part of the loft is drawn: the rest of the house depth is eaves and roof void.
 * Plan x is the same as the floors below (party wall to party wall). The room is about 3.10 m deep
 * (y 1580 to 4680 inside), and its right-hand front corner sits over the stair and the bedroom 1
 * cupboard on the second floor.
 */
export function buildLoftV2(): Level {
  const L = emptyLevel(LEVEL_IDS.loft, 'Loft', 8800, 2050);
  const BACK = 1415; // wall centrelines: inside faces are 1580 and 4680
  const FRONT = 4845;
  wall(L, [-115, BACK], [4635, BACK], 'external');
  wall(L, [4635, BACK], [4635, FRONT], 'party');
  wall(L, [4635, FRONT], [-115, FRONT], 'external');
  wall(L, [-115, FRONT], [-115, BACK], 'party');
  // Two chimney breasts on the left party wall (same side as the chimneys below), 40 cm deep.
  chimneyBreastAtWall(L, BACK, 2380, 400);
  chimneyBreastAtWall(L, FRONT, 4080, 400);
  chimneyItem(L, 1580, 2380, 400);
  chimneyItem(L, 4080, 4680, 400);
  // Stair enclosure in the right-hand front corner, about 1.40 m x 2.40 m inside, with a door
  // in its left partition near the back end.
  wall(L, [3070, 2280], [4635, 2280], 'internal');
  wall(L, [3070, 2280], [3070, FRONT], 'internal');
  opening(L, 'door', [3070, 2380], [3070, 3130], { into: [2500, 2750], hinge: 'q' });
  nameRooms(L, [
    { at: [1900, 3300], name: 'Loft' },
    { at: [3900, 3500], name: 'Stair' },
  ]);
  const room = L.rooms.find((r) => r.name === 'Loft');
  const back = findWallNear(L, { x: 2000, y: BACK }, 5)?.wall;
  const front = findWallNear(L, { x: 2000, y: FRONT }, 5)?.wall;
  if (room && back && front) {
    // The roof comes down to a knee wall at the front and back; the flat ceiling is the highest point.
    room.slopes = [back, front].map((w) => ({ id: uid('sl'), wallId: w.id, kneeHeight: 1000, pitchDeg: DEFAULT_PITCH, estimated: ['knee', 'pitch'] }));
  }
  // The stair up from the second floor arrives here, over the bedroom 1 cupboard.
  L.stairs.push({
    id: uid('s'),
    pos: { x: 4130, y: 3500 },
    rotationDeg: -90,
    width: 700,
    length: 2300,
    toLevelId: LEVEL_IDS.second,
    direction: 'down',
  });
  marker(L, [1900, 3900], "Estimated from the agent's floor plan. Measure. Room about 4.4 m wide by 3.1 m deep inside (about 13.5 m²); the rest of the house depth is eaves and roof void.");
  marker(L, [250, 2000], "Estimated from the agent's floor plan. Measure. Chimney breast about 40 cm deep and 80 cm wide, starting at the back wall.");
  marker(L, [250, 4400], "Estimated from the agent's floor plan. Measure. Chimney breast about 40 cm deep and 60 cm wide, ending at the front wall.");
  marker(L, [3900, 3000], "Estimated from the agent's floor plan. Measure. Stair enclosure about 1.4 m wide by 2.4 m deep, with a door on its left side near the back. It sits over the bedroom 1 cupboard.");
  marker(L, [1900, 3000], "Estimated from the agent's floor plan. Measure. Roof window about 1.35 m x 0.85 m, roughly central (not drawn).");
  marker(L, [1900, 2600], 'Headroom: highest ceiling point about 2.05 m (owner says 2.0 to 2.1 m). Measure it, and measure where the slope starts at the front and back (knee-wall height about 1.0 m is a guess).');
  return L;
}
