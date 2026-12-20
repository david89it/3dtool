// Seed project: 18B Balmore Street, London N19.
//
// Source: the agent's Bleuplan floorplan (assets/floorplan-bleuplan.png),
// marked "not to scale". Every wall is placed from the room sizes printed
// on the plan and positions measured off the image at 12.18 mm per pixel
// (that scale reproduces the printed room sizes to within about 1%).
// All of it is a starting point to be corrected on site: walls, openings
// and levels carry `estimated: true` until she edits or confirms them.
//
// Plan axes: x runs left to right across the building, y runs from the
// rear (kitchen, y < 0 is the bathroom outrigger) to the front (bay).
// (0, 0) is the inside corner of the rear wall and the left party wall.

import type { Id, Level, Project, Vec2 } from './types';
import { findWallNear } from '../geometry/wallGraph';
import { uid } from './ids';
import { chimneyBreast, chimneyBreastAtWall, chimneyItem, emptyLevel, marker, nameRooms, opening, wall } from './seedBuild';

export const SEED_SCALE_MM_PER_PX = 12.18;

/**
 * Bumped whenever the seed changes in a way saved plans should hear about.
 * 2: the loft is measured off the agent's floor plan (see seedRefresh.ts).
 * 3: the owner's own measurements of the first, half-landing and second floors.
 * 4: the loft's real roof shape (0.5 m knee walls, 47 degree slopes, 2.05 m ridge) from the owner's photo.
 */
export const SEED_REVISION = 4;

export const LEVEL_IDS = {
  ground: 'lvl-ground',
  first: 'lvl-first',
  half: 'lvl-half',
  second: 'lvl-second',
  loft: 'lvl-loft',
} as const;

/** Which part of the floorplan image sits under each level, and where. */
export interface SeedUnderlaySpec {
  levelId: Id;
  crop: { x: number; y: number; w: number; h: number }; // image px
  originPx: Vec2; // image px that maps to plan (0, 0)
}

export const SEED_UNDERLAYS: SeedUnderlaySpec[] = [
  { levelId: LEVEL_IDS.ground, crop: { x: 690, y: 815, w: 165, h: 400 }, originPx: { x: 441.9, y: 632.5 } },
  { levelId: LEVEL_IDS.first, crop: { x: 900, y: 815, w: 450, h: 712 }, originPx: { x: 943, y: 849 } },
  { levelId: LEVEL_IDS.half, crop: { x: 1090, y: 525, w: 260, h: 335 }, originPx: { x: 943, y: 849 } },
  { levelId: LEVEL_IDS.second, crop: { x: 1405, y: 815, w: 450, h: 640 }, originPx: { x: 1445, y: 849 } },
];

function groundFloor(): Level {
  const L = emptyLevel(LEVEL_IDS.ground, 'Ground floor', 0, 2700);
  // Narrow entrance hall and stair, off the communal hallway, under the
  // right-hand side of the building.
  wall(L, [3601, 2522], [3601, 7065], 'party');
  wall(L, [3601, 2522], [4635, 2522], 'party');
  wall(L, [4635, 2522], [4635, 7065], 'party');
  wall(L, [3601, 7065], [4635, 7065], 'internal', { thickness: 100 });
  opening(L, 'door', [3740, 7065], [4500, 7065], { into: [4100, 6500], hinge: 'p' });
  nameRooms(L, [{ at: [4100, 4500], name: 'Entrance & stairs' }]);
  L.stairs.push({
    id: uid('s'),
    pos: { x: 4118, y: 4000 },
    rotationDeg: -90,
    width: 800,
    length: 2600,
    toLevelId: LEVEL_IDS.first,
    direction: 'up',
  });
  marker(L, [4100, 6300], 'Front door: off the communal hallway. Position approximate.');
  return L;
}

// `measured` false gives the floor as the plan had it before the owner measured it (see
// seedRefresh.ts, which compares saved floors against it). Measured: first floor ceiling 2.6 m
// and reception chimney breast y 4520 to 5800; half-landing utility cupboard 1.10 m wide
// (left wall x 3370) with a 2.20 m ceiling; second floor landing wall x 2770, bedroom 2
// chimney breast y 1000 to 2350 and bedroom 1 chimney breast y 4380 to 6020.
function firstFloor(measured: boolean): Level {
  const L = emptyLevel(LEVEL_IDS.first, 'First floor', 2950, measured ? 2600 : 2700);
  // Envelope
  wall(L, [-115, -165], [2860, -165], 'external');
  wall(L, [-115, -165], [-115, 7065], 'party');
  wall(L, [4635, -165], [4635, 7065], 'party');
  wall(L, [-115, 7065], [775, 7065], 'external');
  wall(L, [2840, 7065], [4635, 7065], 'external');
  // Bay window (thinner, mostly glass)
  wall(L, [775, 7065], [1215, 7505], 'external', { thickness: 200 });
  wall(L, [1215, 7505], [2400, 7505], 'external', { thickness: 200 });
  wall(L, [2400, 7505], [2840, 7065], 'external', { thickness: 200 });
  // Kitchen side wall to the stair/hall
  wall(L, [2860, -165], [2860, 3370], 'internal');
  // Kitchen / reception partition: lines up with the wall between the two
  // bedrooms above, so treat as load-bearing until an engineer says otherwise.
  wall(L, [-115, 3370], [3500, 3370], 'internal', { structural: 'loadBearing' });
  // Nib and the wall with the reception door
  wall(L, [3500, 3370], [3500, 3790], 'internal');
  wall(L, [3500, 3790], [4635, 3790], 'internal');
  chimneyBreast(L, 1010, 2630);
  const [rb0, rb1] = measured ? [4520, 5800] : [4390, 6020];
  chimneyBreast(L, rb0, rb1);
  chimneyItem(L, 1010, 2630);
  chimneyItem(L, rb0, rb1);

  opening(L, 'window', [605, -165], [1605, -165], { sill: 900, height: 1500 });
  opening(L, 'door', [2860, 2550], [2860, 3300], { into: [2400, 3000], hinge: 'q' });
  opening(L, 'door', [3640, 3790], [4390, 3790], { into: [4000, 4300], hinge: 'q' });
  opening(L, 'window', [3700, 7065], [4500, 7065], { sill: 700, height: 1800 });
  // Bay: three sashes, one per face
  opening(L, 'bayWindow', [858, 7148], [1132, 7422], { sill: 700, height: 1800 });
  opening(L, 'bayWindow', [1320, 7505], [2295, 7505], { sill: 700, height: 1800 });
  opening(L, 'bayWindow', [2483, 7422], [2757, 7148], { sill: 700, height: 1800 });

  nameRooms(L, [
    { at: [1400, 1600], name: 'Kitchen' },
    { at: [2000, 5200], name: 'Reception' },
  ]);

  L.stairs.push(
    {
      id: uid('s'),
      pos: { x: 3300, y: 900 },
      rotationDeg: -90,
      width: 780,
      length: 1600,
      toLevelId: LEVEL_IDS.half,
      direction: 'up',
    },
    {
      id: uid('s'),
      pos: { x: 4105, y: 1900 },
      rotationDeg: 90,
      width: 800,
      length: 2400,
      toLevelId: LEVEL_IDS.ground,
      direction: 'down',
    },
  );
  marker(L, [450, 1820], 'Chimney breast: depth estimated at 32 cm. Measure.');
  marker(
    L,
    [450, 5200],
    measured
      ? 'Chimney breast: 4.52 to 5.80 m from the rear wall, set by the owner (alcoves about 1.10 m each, the owner is unsure). Depth estimated at 32 cm. Measure.'
      : 'Chimney breast: depth estimated at 32 cm. Measure.',
  );
  if (measured) marker(L, [2000, 300], 'Ceiling height 2.6 m: measured by owner.');
  marker(L, [4300, 4700], 'Radiator: photos show one on this wall. Measure position and width.');
  marker(L, [2300, 2200], 'Radiator: photos show one by the table, next to a door. Measure.');
  marker(L, [1810, 6700], 'Bay and window widths, sill heights: estimated. Measure.');
  return L;
}

function halfLanding(measured: boolean): Level {
  const L = emptyLevel(LEVEL_IDS.half, 'Half-landing', 4425, 2400);
  // Rear outrigger: bathroom, cupboard and the door down to the garden.
  wall(L, [2105, -3648], [4635, -3648], 'external');
  wall(L, [2105, -3648], [2105, -165], 'external');
  wall(L, [4635, -3648], [4635, -165], 'party');
  wall(L, [2105, -1255], [4635, -1255], 'internal');
  const cx = measured ? 3370 : 3507; // left wall of the utility cupboard
  wall(L, [cx, -1255], [cx, -165], 'internal');
  wall(L, [cx, -165], [4635, -165], 'internal');
  opening(L, 'window', [2685, -3648], [3785, -3648], { sill: 1100, height: 1100 });
  opening(L, 'door', [2290, -1255], [3040, -1255], { into: [2700, -2000], hinge: 'p' });
  opening(L, 'door', [cx, -950], [cx, -350], { into: [4000, -700], hinge: 'p' });
  opening(L, 'door', [2105, -1150], [2105, -360], { into: [2700, -700], hinge: 'p' });
  nameRooms(L, [
    { at: [3400, -2400], name: 'Bathroom' },
    { at: [4070, -700], name: 'Cupboard' },
  ]);
  L.stairs.push(
    {
      id: uid('s'),
      pos: { x: 2800, y: -500 },
      rotationDeg: 90,
      width: 800,
      length: 600,
      toLevelId: LEVEL_IDS.first,
      direction: 'down',
    },
    {
      id: uid('s'),
      pos: { x: 4105, y: 700 },
      rotationDeg: 90,
      width: 800,
      length: 1800,
      toLevelId: LEVEL_IDS.second,
      direction: 'up',
    },
  );
  marker(L, [2400, -760], 'Door to the stairs down to the shared garden.');
  // The bath runs along the right (party) wall; its taps and shower are at the bottom-right end of
  // the bathroom, near (4400, -1400), next to the utility cupboard. That is the shower position to keep.
  if (measured) marker(L, [4070, -700], 'Utility cupboard: 1.10 m wide and 2.20 m to the ceiling (lower than the rest): measured by owner.');
  marker(L, [3400, -1800], 'Radiator / towel rail: position unknown. Measure.');
  return L;
}

function secondFloor(measured: boolean): Level {
  const L = emptyLevel(LEVEL_IDS.second, 'Second floor', 5900, 2600);
  wall(L, [-115, -165], [4635, -165], 'external');
  wall(L, [-115, 7065], [4635, 7065], 'external');
  wall(L, [-115, -165], [-115, 7065], 'party');
  wall(L, [4635, -165], [4635, 7065], 'party');
  const lw = measured ? 2770 : 2860; // the wall between bedroom 2 and the landing
  wall(L, [lw, -165], [lw, 3400], 'internal');
  wall(L, [-115, 3400], [3790, 3400], 'internal');
  // Cupboard under the loft stair, opening into bedroom 1
  wall(L, [3790, 3094], [3790, 4580], 'internal');
  wall(L, [3790, 3094], [4635, 3094], 'internal');
  wall(L, [3790, 4580], [4635, 4580], 'internal');
  const [b20, b21] = measured ? [1000, 2350] : [1010, 2620];
  const [b10, b11] = measured ? [4380, 6020] : [4480, 5870];
  chimneyBreast(L, b20, b21);
  chimneyBreast(L, b10, b11);
  chimneyItem(L, b20, b21);
  chimneyItem(L, b10, b11);

  opening(L, 'window', [605, -165], [1605, -165], { sill: 800, height: 1500 });
  opening(L, 'window', [3215, -165], [4205, -165], { sill: 800, height: 1500 });
  opening(L, 'window', [605, 7065], [1605, 7065], { sill: 800, height: 1500 });
  opening(L, 'window', [3055, 7065], [4055, 7065], { sill: 800, height: 1500 });
  opening(L, 'door', [lw, 2550], [lw, 3300], { into: [2400, 3000], hinge: 'q' });
  opening(L, 'door', [2990, 3400], [3740, 3400], { into: [3300, 3900], hinge: 'p' });
  opening(L, 'door', [3940, 4580], [4540, 4580], { into: [4200, 5000], hinge: 'q' });

  nameRooms(L, [
    { at: [1400, 1700], name: 'Bedroom 2' },
    { at: [2000, 5300], name: 'Bedroom 1' },
    { at: [3700, 1500], name: 'Landing' },
    { at: [4200, 3900], name: 'Cupboard' },
  ]);
  L.stairs.push(
    {
      id: uid('s'),
      pos: { x: 4105, y: 900 },
      rotationDeg: -90,
      width: 800,
      length: 1800,
      toLevelId: LEVEL_IDS.half,
      direction: 'down',
    },
    {
      id: uid('s'),
      pos: { x: 3330, y: 2300 },
      rotationDeg: 90,
      width: 700,
      length: 1300,
      toLevelId: LEVEL_IDS.loft,
      direction: 'up',
    },
  );
  marker(
    L,
    [450, 1810],
    measured
      ? 'Chimney breast: 32 cm deep, 1.00 to 2.35 m from the rear wall, alcoves 1.00 m each side: measured by owner. The landing wall is 2.40 m from its face.'
      : 'Chimney breast: depth estimated at 32 cm. Measure.',
  );
  marker(
    L,
    [450, 5180],
    measured
      ? 'Chimney breast: 4.38 to 6.02 m (1.64 m long) set by the owner, alcoves about 0.93 m (the owner is unsure). Depth estimated at 32 cm. Measure.'
      : 'Chimney breast: depth estimated at 32 cm. Measure.',
  );
  marker(L, [1100, 300], 'Radiator under the window (from photos). Measure width.');
  return L;
}

/**
 * The loft as measured off the agent's floor plan and the owner's photo.
 * Only the usable part of the loft is drawn: the rest of the house depth is eaves and roof void.
 * Plan x is the same as the floors below (party wall to party wall). The room is about 3.10 m deep
 * (y 1580 to 4680 inside), and its right-hand front corner sits over the stair and the bedroom 1
 * cupboard. The roof is dual-pitch with the ridge running along x between the two gables (the party walls):
 * both slopes fall to low knee walls (0.5 m) at the back and the front, and meet at a narrow flat ridge
 * 2.05 m up. At 47 degrees the slopes reach 2.05 m after 1.445 m, so the flat ridge is 0.21 m wide, and
 * the strip where you can stand (1.9 m or more) is 0.49 m deep (y 2885 to 3375).
 */
export const LOFT_KNEE = 500;
export const LOFT_PITCH = 47;
export function buildLoft(): Level {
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
    // Slopes toward the front and the back: the ridge runs party wall to party wall.
    room.slopes = [back, front].map((w) => ({ id: uid('sl'), wallId: w.id, kneeHeight: LOFT_KNEE, pitchDeg: LOFT_PITCH, estimated: ['knee', 'pitch'] }));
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
  marker(L, [1900, 3900], "Estimated from the agent's floor plan. Measure. (Roof from the owner's photo.) Room about 4.4 m wide (gable to gable) by 3.1 m deep (knee wall to knee wall), about 13.5 m².");
  marker(L, [250, 2000], "Estimated from the agent's floor plan. Measure. Chimney breast about 40 cm deep and 80 cm wide, starting at the back wall.");
  marker(L, [250, 4400], "Estimated from the agent's floor plan. Measure. Chimney breast about 40 cm deep and 60 cm wide, ending at the front wall.");
  marker(L, [3900, 3000], "Estimated from the agent's floor plan. Measure. Stair enclosure about 1.4 m wide by 2.4 m deep, with a door on its left side near the back. It sits over the bedroom 1 cupboard.");
  marker(L, [1900, 1900], 'Roof window in the back slope, about 1.35 m x 0.85 m (the dashed box on the agent\'s plan, photo shows it in one slope): not drawn. Measure its size and where it sits.');
  marker(L, [1900, 3130], 'Headroom, roof shape from the owner\'s photo: the roof slopes down toward the front and the back, to knee walls about 0.5 m high, and meets in a narrow flat ridge about 2.05 m up (owner: 2.0 to 2.1 m). Only a strip about 0.5 m deep along the middle has standing height (1.9 m or more). Measure the knee-wall height, the ridge height and how wide the flat ridge is.');
  marker(L, [2650, 1750], 'Electric panel heater on the back knee wall (from the owner\'s photo, not drawn). Measure where it sits, and keep furniture off it.');
  return L;
}

/** One floor of the plan; `measured` false is the older version (used to spot unedited saved floors). */
export function buildSeedLevel(id: string, measured = true): Level {
  if (id === LEVEL_IDS.first) return firstFloor(measured);
  if (id === LEVEL_IDS.half) return halfLanding(measured);
  if (id === LEVEL_IDS.second) return secondFloor(measured);
  throw new Error(`No measured version of ${id}`);
}

export function buildSeedProject(): Project {
  return {
    version: 1,
    name: '18B Balmore Street',
    levels: [groundFloor(), firstFloor(true), halfLanding(true), secondFloor(true), buildLoft()],
    catalogueOverrides: [],
    seedRevision: SEED_REVISION,
  };
}

/**
 * Lay the floorplan crops under the levels. `cropDataUrl` returns a PNG data
 * URL for one crop of the floorplan image (the browser draws it on a canvas;
 * scripts/encrypt-seed.mjs does it in Node), or undefined to skip that level.
 * Shared so the app and the encrypted seed are built the same way.
 */
export function applySeedUnderlays(project: Project, cropDataUrl: (spec: SeedUnderlaySpec) => string | undefined): void {
  for (const spec of SEED_UNDERLAYS) {
    const level = project.levels.find((l) => l.id === spec.levelId);
    if (!level) continue;
    const imageDataUrl = cropDataUrl(spec);
    if (!imageDataUrl) continue;
    level.underlay = {
      imageDataUrl,
      scaleMmPerPx: SEED_SCALE_MM_PER_PX,
      offset: {
        x: (spec.crop.x - spec.originPx.x) * SEED_SCALE_MM_PER_PX,
        y: (spec.crop.y - spec.originPx.y) * SEED_SCALE_MM_PER_PX,
      },
      rotationDeg: 0,
      opacity: 0.45,
      locked: true,
    };
  }
}
