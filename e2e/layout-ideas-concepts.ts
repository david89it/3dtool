// The short concept text for each architect layout (the long version is docs/variants/architect-brief.md),
// keyed by the layout's name without "Idea · ", and the interior views of each.

/** One interior picture: the eye and the look-at point as [plan x mm, plan y mm, height above the floor mm]; horizontal field of view in degrees. `deploy` puts the wall bed down. */
export interface InteriorView {
  caption: string;
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  deploy?: boolean;
}

export interface Concept {
  floor: 'first' | 'half' | 'second';
  /** What the space is for after the works. */
  purpose: string;
  /** Which walls go, stay or move. */
  walls: string;
  /** Rough cost tier and range (guesses, London, before VAT and fees). */
  cost: string;
  /** Who has to look at it before work starts. */
  needs: string;
  views: InteriorView[];
}

export const CONCEPTS: Record<string, Concept> = {
  'Architect · Open plan, glass-brick corner': {
    floor: 'first',
    purpose: 'One long kitchen-and-living room, 7.4 m from the garden window to the bay. Cooking at the back, a dining corner beside the glass-brick wall, the lounge at the front. Serves a Japandi scheme, dining in the living room, or dining in the kitchen.',
    walls: 'The load-bearing partition comes out for its whole 2.8 m. The stair keeps its fire enclosure: the kitchen door is closed and the wall from y 1450 down, with the stub round the corner, becomes fire-rated glass blocks. The reception door is the one fire door.',
    cost: '£££: roughly £10,000 to £20,000 for beam, corner post, glass blocks, fire door and making good, before the kitchen itself.',
    needs: "Structural engineer, Building Control (beam, fire strategy, glass-block rating), landlord's licence.",
    views: [
      { caption: 'From the bay: the whole room, kitchen at the far end and the glass corner on the right', eye: [3000, 6500, 1600], look: [1300, 500, 1150], fov: 72 },
      { caption: 'From the kitchen: the dining corner against the glass-brick wall and the lounge beyond', eye: [500, 900, 1600], look: [2700, 3500, 1150], fov: 78 },
    ],
  },
  'Architect · Arched opening, lighter works': {
    floor: 'first',
    purpose: 'The lighter alternative: the kitchen stays a room of its own, joined to the lounge by a wide arched opening. Cheaper and easier to approve, less open.',
    walls: 'A 1.7 m cased opening in the load-bearing partition between two piers. Nothing changes at the stair: both doors onto it become fire doors.',
    cost: '££: roughly £6,000 to £11,000 for the shorter beam, arch, two fire doors and making good.',
    needs: "Structural engineer, Building Control, landlord's licence.",
    views: [
      { caption: 'From the lounge, through the opening into the kitchen', eye: [1300, 5600, 1600], look: [1300, 400, 1200], fov: 62 },
      { caption: 'From the kitchen, back through the opening to the bay', eye: [1400, 900, 1600], look: [1300, 6600, 1100], fov: 66 },
    ],
  },
  'Architect · Guest WC, shower room, laundry': {
    floor: 'half',
    purpose: 'A guest WC where the cupboard was, entered through the door that is already there. The bath goes; a walk-in shower stays in its corner. The washer-dryer is built into a tall cupboard where the old toilet stood.',
    walls: "The cupboard's back wall moves 300 mm north (a stud wall) so the pan has 600 mm in front. Its landing door stays, widened to 700 mm as a folding pair. Everything else stays.",
    cost: '££: roughly £8,000 to £14,000 all in, because the shower, drain and wet wall are reused.',
    needs: 'Plumber (where is the soil stack?), Building Control (new WC, ventilation), a lintel check for the wider door.',
    views: [
      { caption: 'From the landing door: walk-in shower in its corner, vanity under the window, laundry cupboard', eye: [3150, -1450, 1600], look: [3300, -3300, 1000], fov: 95 },
      { caption: 'Inside the guest WC, looking at the pan on the back wall', eye: [4350, -300, 1600], look: [3950, -1400, 650], fov: 85 },
    ],
  },
  'Architect · Wall bed, wardrobes, stair storage': {
    floor: 'second',
    purpose: 'Guest room: a study by day (desk under the window), a double bed at night (vertical wall bed), wardrobes in the chimney alcoves. Bedroom 1: fitted wardrobes and the stair cupboard as panelled storage.',
    walls: "No wall moves. The stair cupboard's door is widened to a full-width folding pair of panelled leaves. The guest room door stays.",
    cost: '£: roughly £6,000 to £11,000, mostly joinery (wall bed £1,300 to £3,000, wardrobes, stair storage).',
    needs: "Joiner; a check of the wall for the bed's fixings; Building Control only for the wider cupboard door.",
    views: [
      { caption: 'Guest room, wall bed folded: the study by day', eye: [800, 3200, 1550], look: [2300, 1100, 1150], fov: 85 },
      { caption: 'Guest room, wall bed down: it stops short of the door and the wardrobes', eye: [800, 3200, 1550], look: [2300, 1100, 1000], fov: 85, deploy: true },
      { caption: 'Bedroom 1: fitted wardrobes and the panelled under-stair storage', eye: [2500, 6300, 1550], look: [4190, 4560, 1050], fov: 62 },
    ],
  },
};
