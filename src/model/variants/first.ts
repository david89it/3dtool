// First floor, architect pass. Kitchen at the back (2.8 m wide), reception with the bay at the front
// (4.5 m wide), the stair hall on the right. Inside faces: back wall y 0, left wall x 0, kitchen right
// wall x 2810, reception right wall x 4520, front wall y 6900. The partition between the rooms is at
// y 3370 (load-bearing until an engineer says otherwise); the kitchen / stair-hall wall is at x 2860.
//
// `firstFloorBase` builds the architecture only (walls, openings, the kitchen run, one indicative
// table and the Warren sofa). The interior pass calls it and adds its own furniture, then calls
// `.finish()`. The reasoning is in docs/variants/architect-brief.md.

import type { Level } from '../types';
import { Builder, paint } from './kit';

/** 'open': partition out for its whole width, glass-brick corner round the stair (from the end of the kitchen's right-hand run). 'arch': a 1.7 m cased opening between two piers; nothing else changes. */
export type FirstVariant = 'open' | 'arch';

/** Where things are, so an interior scheme can place furniture against the same faces. */
export const FIRST = {
  kitchen: { x0: 0, x1: 2810, y0: 0, y1: 3320 },
  reception: { x0: 0, x1: 4520, y0: 3420, y1: 6900 },
  partitionY: 3370,
  /** The glass-brick corner: the stair-hall wall from where the east kitchen run ends (the fridge's south end, the old door's north jamb, y 2550) down to the partition line, and the stub along it. */
  glassWall: { x: 2860, y0: 2550, y1: 3370 },
  /** The east run of the L-shaped kitchen, against the inside face x 2810: hob and fridge-freezer. The fridge ends at y 2550. */
  eastRun: { x: 2810, y0: 600, y1: 2550 },
  glassStub: { y: 3370, x0: 2860, x1: 3500 },
  /** The dining / bench corner in the kitchen end, lit by the glass wall. */
  nook: { x0: 1300, x1: 2810, y0: 2550, y1: 3320 },
  /** The reception's fire door on the stair-hall wall, moved to the east end: x 3830 to 4580 (750 clear), 2400 high. */
  hallWallY: 3790,
  hallDoor: { x0: 3830, x1: 4580, height: 2400 },
  openingArch: { x0: 450, x1: 2150 },
} as const;

const BEAM_OPEN =
  'Load-bearing partition: it comes out for its whole 2.8 m width. That needs a steel beam, a structural engineer\'s design, Building Control sign-off and the landlord\'s licence. The beam\'s right end lands on a slim steel post hidden in the glass-brick corner; its left end in the party wall. Roughly £5,000 to £10,000 for engineer, beam, propping and making good (rough guess).';
const BEAM_ARCH =
  'Load-bearing partition: a 1.7 m opening between two piers (450 mm and 710 mm). A shorter, lighter beam than the full-width option, and the piers keep the wall\'s load path. The arched head is formed in plaster under the beam. Still needs an engineer, Building Control and the landlord\'s licence. Roughly £3,500 to £7,000 (rough guess).';
const FIRE_OPEN =
  'Fire safety: the stair is the way out for the bedrooms (second floor is more than 4.5 m up), so it stays a protected enclosure. The kitchen door is closed and the wall below the fridge becomes fire-rated glass blocks (EI30), with the reception door as the one fire door (FD30S, self-closing). Building Control must confirm: the rating of the blocks and their fixing, that one fire door is enough, the travel distance from the cooker to that door (the guidance asks for about 9 m or less in an open plan), and whether they want a heat alarm or a water-mist system as well. Fallback if they refuse the glass: a water-mist or sprinkler system in the open plan, and a solid wall again.';
const FIRE_ARCH =
  'Fire safety: nothing changes at the stair. The stair-hall wall stays, and both doors onto the stair (kitchen and reception) become fire doors (FD30S, self-closing, with a glazed panel if you want light). Building Control to confirm.';

function kitchenRun(b: Builder): void {
  // Kept as today: an L. The north run has the sink under the window where it is now (600 to 1500) a dishwasher beside it and the 710 corner unit; the east
  // run goes south from the corner against the kitchen / stair-hall wall: 300 of worktop, the hob (600) and 450 of worktop, then the tall fridge-freezer at the south end, just north of the kitchen door (y 2550).
  b.run('N', 0, 0, [['kitchen-base-600', 600], ['kitchen-sink', 900], ['dishwasher', 600], ['kitchen-base-600', 710]]);
  b.run('E', FIRST.eastRun.x, 600, [['kitchen-base-600', 300], ['kitchen-hob', 600], ['kitchen-base-600', 450], ['fridge-freezer', 600]]);
}

const HIDDEN_DOOR = 'Hidden flush fire door (FD30S, concealed frame, painted to match the wall, concealed closer, slim pull), moved to the east end of the wall, full height. The wall reads as one clean plane from the corner. A narrow reeded-glass vision panel is possible but is not drawn (the model has only a solid or an all-glass leaf). A fire-rated sliding door with an automatic closer is possible (about £3-5k+, Building Control to accept) but not proposed. Hidden door roughly £1,200-2,500 fitted (rough guess).';

/** The architecture of the first floor. Returns the builder before `finish()`, so an interior scheme can add to it. */
export function firstFloorBase(main: Level, variant: FirstVariant = 'open'): Builder {
  const b = new Builder(main);
  const P = FIRST.partitionY;
  let cut = false;
  if (variant === 'open') {
    cut = b.removeSpan([-115, P], [2860, P], 'The wall between kitchen and reception');
    // The glass-brick corner: the stub of partition and the stair-hall wall from the fridge's south end down.
    b.restyleSpan([2860, P], [3500, P], { infill: 'glassBlock' }, 'The stub of wall beside the stair');
    b.clearOpeningsAt([2860, 2925]); // the kitchen door is closed: one fire door, not two
    b.restyleSpan([2860, FIRST.glassWall.y0], [2860, P], { infill: 'glassBlock' }, 'The kitchen / stair-hall wall');
  } else {
    // A cased opening in the wall (not a gap), so the kitchen stays its own room.
    const w = b.wallAt([1300, P]);
    cut = !!w && !!b.door([(FIRST.openingArch.x0 + FIRST.openingArch.x1) / 2, P], FIRST.openingArch.x1 - FIRST.openingArch.x0, { type: 'opening', height: 2350, head: 'arch' });
    if (!cut) b.skip('The wall between kitchen and reception: no wall found there, so it was left alone.');
  }
  // The reception door moves to the east end of the stair-hall wall (x 3830 to 4580, against the external wall), full height and
  // flush, so the wall reads as one clean plane from the glass corner at x 3500. It stays a fire door (FD30S, self-closing).
  b.clearOpeningsAt([4015, FIRST.hallWallY]);
  const hall = b.door([(FIRST.hallDoor.x0 + FIRST.hallDoor.x1) / 2, FIRST.hallWallY], FIRST.hallDoor.x1 - FIRST.hallDoor.x0, { height: FIRST.hallDoor.height, hinge: 'b', into: [4200, 4300] });
  kitchenRun(b);
  // One indicative table where the glass corner makes a dining nook (south of the fridge), and the Warren sofa to size the lounge.
  if (variant === 'open') b.item('table-dining', 1700, 3050, 90, { w: 1400, d: 800, finish: '#b98f5e' });
  b.against('E', 4520, 5750, 'sofa-bed-warren', { tint: '#c9b8a0' });
  // Finishes kept calm and neutral; the interior pass dresses each scheme.
  b.look([1400, 1500], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  b.look([2000, 5200], { floor: 'floor-pale-oak', wall: paint('Warm white'), ceiling: paint('Chalk white'), wood: paint('Chalk white') });
  if (variant === 'open') b.name([1400, 1500], 'Kitchen & living');
  if (cut) {
    if (variant === 'open') {
      b.marker([1400, P], 'IDEA: one long room, 7.4 m from the garden window to the bay. Cooking at the back, a dining corner beside the glass-brick wall, the lounge at the front. The stair stays a protected enclosure behind fire-rated glass blocks.');
      b.marker([1400, 3150], BEAM_OPEN);
      b.marker([3180, 2300], FIRE_OPEN);
      b.marker([2400, 1000], 'Kitchen kept as today: L-shaped, the sink under the window, the hob and the fridge-freezer on the right-hand wall. The plumbing, gas and electrics stay where they are, which saves money. The dishwasher goes beside the sink. The glass-brick corner starts where the worktop and the fridge end, so nothing stands behind the hob or the fridge.');
      b.marker([3500, 3700], 'The reception door is the only door onto the stair, so it is the one that becomes a fire door. ' + HIDDEN_DOOR);
    } else {
      b.marker([1300, P], 'IDEA: the lighter version. A 1.7 m arched opening between two piers; the kitchen stays a room with its own door onto the stair. Cheaper, less to approve, less open.');
      b.marker([1300, 3150], BEAM_ARCH);
      b.marker([3180, 2900], FIRE_ARCH);
      if (hall) b.marker([3500, 3700], HIDDEN_DOOR);
      b.marker([2400, 1000], 'Kitchen kept as today: L-shaped, the sink under the window, the hob and the fridge-freezer on the right-hand wall, the fridge next to the kitchen door. The plumbing, gas and electrics stay where they are, which saves money.');
    }
  }
  return b;
}
