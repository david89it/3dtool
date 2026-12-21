// The short concept text for each layout (the long versions are docs/variants/architect-brief.md and interior-brief.md), keyed by
// the layout's name without "Idea · ", and the eye-level views of each. index.json is written from this and from the pins on the plans.

/** One interior picture: the eye and the look-at point as [plan x mm, plan y mm, height above the floor mm]; horizontal field of view in degrees. `deploy` puts the wall bed down. */
export interface InteriorView {
  caption: string;
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  deploy?: boolean;
}

export interface Concept {
  floor: 'first' | 'half' | 'second' | 'loft';
  /** What the layout is and what it is for, in two or three sentences. */
  concept: string;
  /** Wall, floor and fabric colours. */
  palette: string;
  /** Which of the owners' own pieces it uses, and where. */
  items: string;
  /** What it takes: the works, a rough cost tier (guesses, London, before VAT and fees) and who has to look at it. */
  takes: string;
  /** Which walls go, stay or move (architect layouts). */
  walls?: string;
  views: InteriorView[];
}

const MUSIC =
  'Warren sofa bed on the east wall, facing the 100 inch pull-down screen on the chimney breast. Hisense M2 Pro hung from the ceiling 2.66 m from the screen. The two living-end alcoves are fitted joinery (cupboards below, the owners\' books above): the two KEF Q1 stand on the cupboard tops at the outer ends, about 3.25 m apart, tweeters at 1.1 m and 50 mm of air behind them; the Marantz M1 and the turntable on the north top beside the left speaker; the Cambridge SX-120 on the south top. The owners\' USM is a 1 x 1 console against the front wall. At the kitchen end: a coffee bar (Gaggia E24 and Eureka Mignon on a 900 mm top, cups above) in the south alcove and, on the face of the kitchen chimney breast, three oak shelves with a fold-down oak table under them (no cupboard).';

export const CONCEPTS: Record<string, Concept> = {
  'Interior · Japandi minimal': {
    floor: 'first',
    concept:
      'The long room is the luxury, so very little is in it. The kitchen stays as it is today (an L, the sink under the window, the hob and the fridge on the right-hand wall), one small round oak table south of the fridge by the glass corner, a linen sofa and a big rug in the lounge, and the music wall: the screen drops in front of the chimney breast, the speakers stand on fitted alcove units with the owners\' books above. Nothing stands on the long axis and nothing stands in front of the sofa bed.',
    palette: 'Warm white walls, chalk ceiling and woodwork, even pale oak boards, linen sofa, oat rug, pale oak table and chairs, fitted alcove units in warm white, a light stone USM console, a cream drum pendant.',
    items: MUSIC,
    takes:
      'The architect\'s open plan (£££: beam, post, glass blocks, fire door) plus about £1,500 to £3,000 of decorating, a ceiling bracket for the projector, a recessed pull-down screen case and the fitted alcove joinery (about £3,000 to £6,000 for the four units, books and cups not included) and the USM console. Same engineer, Building Control and landlord\'s licence as the open plan. The reception door moves to the east end of the stair-hall wall as a hidden flush fire door: roughly £1,200 to £2,500 fitted (rough guess).',
    views: [
      { caption: 'The film-night view from the sofa: the 100 inch screen over the chimney breast, the KEFs on the alcove cupboards, the projector hung 2.66 m away', eye: [4250, 5200, 1450], look: [300, 5100, 1250], fov: 75 },
      { caption: 'The long room from the bay: the Warren facing the music wall, the glass corner and the kitchen at the far end', eye: [2000, 7250, 1600], look: [1900, 300, 1200], fov: 75 },
      { caption: 'The kitchen kept as today: the L with the sink under the window, the hob and the tall fridge-freezer on the right-hand wall, and the round oak table by the glass corner beyond', eye: [700, 1000, 1650], look: [2810, 1900, 1000], fov: 90 },
      { caption: 'The glass corner: a round oak table by the glass bricks, south of the fridge, where the old partition stood', eye: [700, 3300, 1550], look: [2500, 3100, 900], fov: 80 },
      { caption: 'The coffee bar (Gaggia E24 and Eureka Mignon on the worktop) in the south kitchen alcove, and the oak shelves and fold-down table on the chimney breast', eye: [2650, 1350, 1550], look: [150, 2650, 1200], fov: 95 },
      { caption: 'The music wall with its books: the north alcove (KEF, Marantz, turntable on the cupboard top), the screen over the breast, the south alcove with the second KEF and the sub', eye: [3300, 6500, 1500], look: [150, 5100, 1300], fov: 85 },
      { caption: 'The clean corner: the stair-hall wall as one unbroken plane from the glass corner, with the hidden flush fire door at its east end, painted to match', eye: [2300, 6000, 1500], look: [4050, 3790, 1250], fov: 75 },
    ],
  },
  'Interior · Dining in the living room': {
    floor: 'first',
    concept:
      'The owners\' sketch: a long oak table with a teak bench on each side and a yellow chair at each end, in the middle of the living end. Dusty clay walls like Ridge Road (the colour changes at the beam line), pine boards, a kilim. The old dining corner by the glass wall, just south of the fridge, becomes a reading seat. The kitchen stays as it is today: an L, the sink under the window, the hob and the fridge on the right-hand wall.',
    palette: 'Dusty clay living end, warm white kitchen end, white cornice, ceiling and woodwork, even pine boards, light oak table, teak benches, yellow chairs, a dusty-rose kilim, a clay armchair, fitted alcove units in cream, a graphite USM console, two globe pendants.',
    items: MUSIC + ' The dining group is 1.5 m wide and stops 1.4 m short of the sofa so the Warren can still unfold.',
    takes:
      'The open plan (£££) plus about £2,000 to £4,000: painting the living end, two fitted-looking benches (£400 to £1,200 from a joiner), a long table, a ceiling bracket and a screen case. Same approvals as the open plan.',
    views: [
      { caption: 'Bench dining in the middle of the living room: table, two teak benches, yellow chairs', eye: [1000, 2000, 1550], look: [1400, 6000, 800], fov: 70 },
      { caption: 'From the bay: the screen and the music wall beyond the table, the Warren on the right', eye: [3400, 6750, 1550], look: [800, 4700, 1150], fov: 85 },
      { caption: 'The kitchen kept as today (the L with the hob and the fridge on the right-hand wall) and the reading seat against the glass bricks just south of it', eye: [700, 1000, 1650], look: [2810, 2200, 900], fov: 95 },
    ],
  },
  'Interior · Dining in the kitchen': {
    floor: 'first',
    concept:
      'The table straddles the old partition line with a teak bench along the glass-brick wall, so the glass corner, just south of the fridge, is where you eat. The kitchen is kept as today: an L, the sink under the window, the hob and the fridge on the right-hand wall. The lounge is the other half of the room: the same music wall, a kilim, a cream armchair in the bay. Warm cream and teak like Loraine Road.',
    palette: 'Soft cream walls, chalk ceiling and woodwork, even pale oak boards, light oak table, teak bench and chairs, a clay-rose kilim under the table and a tan one under the sofa, fitted alcove units in cream, an olive USM console, a cream armchair.',
    items: MUSIC + ' The dining table is in the other half of the room, so the line from the speakers to the sofa is clear.',
    takes:
      'The open plan (£££) plus about £1,500 to £3,500: paint, a bench (£400 to £1,200), a table, a ceiling bracket and a screen case. The glass blocks are what make this scheme work: if Building Control refuses them, the fallback plan keeps the kitchen a room and this scheme goes.',
    views: [
      { caption: 'The kitchen kept as today: the L with the hob and the fridge on the right-hand wall, and the long table with its teak bench against the glass bricks beyond', eye: [700, 1000, 1650], look: [2810, 2300, 950], fov: 95 },
      { caption: 'From the lounge: the table in the kitchen half, the music wall on the left', eye: [3300, 6700, 1550], look: [1500, 2800, 1100], fov: 70 },
      { caption: 'From the sofa end: the music wall with its books, the screen over the breast, the table in the kitchen half beyond', eye: [4000, 6850, 1550], look: [700, 4900, 1100], fov: 85 },
    ],
  },
  'Architect · Arched opening, lighter works': {
    floor: 'first',
    concept:
      'The lighter alternative, dressed: the kitchen stays a room of its own, kept as today (an L, the sink under the window, the hob and the fridge on the right-hand wall), joined to the lounge by a wide arched opening. The lounge has the same screen, speakers and sofa as the open plan. Cheaper and easier to approve, less open, and there is no dining table.',
    palette: 'Warm white walls, chalk ceiling and woodwork, even pale oak boards, linen sofa, oat rug, light stone USM.',
    items: 'The same music wall as the open plan, with the Marantz M1 and the turntable sharing the two speaker modules, because the partition pier takes the space for a 2 x 1 unit.',
    takes: '££: roughly £6,000 to £11,000 for the shorter beam, arch, two fire doors and making good. Structural engineer, Building Control, landlord\'s licence.',
    walls: 'A 1.7 m cased opening in the load-bearing partition between two piers. Nothing changes at the stair: both doors onto it become fire doors.',
    views: [
      { caption: 'From the lounge, across the rug to the arched opening and the kitchen beyond', eye: [3500, 6500, 1550], look: [1300, 3400, 1200], fov: 80 },
      { caption: 'The sofa facing the screen from the bay', eye: [3400, 6750, 1550], look: [800, 4700, 1150], fov: 85 },
      { caption: 'The kitchen kept as today: the L with the sink under the window, the hob and the fridge on the right-hand wall, the fridge next to the kitchen door', eye: [700, 1000, 1650], look: [2810, 1900, 1000], fov: 90 },
    ],
  },
  'Interior · Shower room and guest WC, finished': {
    floor: 'half',
    concept:
      'The architect\'s layout, finished in place. Shower room: beige stacked vertical tile, a walk-in shower in its corner with one glass panel and a tiled niche, an XL dark fluted vanity on the left wall, brushed brass, the laundry in a flush cupboard in the top-right corner, a telescopic sliding door with reeded glass. Guest WC: painted sage, a wall-hung pan, a small hand basin, through the cupboard\'s own door.',
    palette: 'Beige stacked vertical tile on every wall of the shower room, a sand floor, a near-black vanity, brushed brass, chalk ceiling; sage walls, door and skirting in the WC.',
    items: 'None of the owners\' own pieces live here. The finishes follow the reference shower room and the green bathroom.',
    takes: '££ on top of the architect\'s works (£8,000 to £14,000): tiling the shower room is about £2,500 to £4,500, brass fittings and a bespoke vanity about £1,500 to £3,000. Plumber, tiler, Building Control for the WC and extract.',
    views: [
      { caption: 'The vanity wall: an XL dark fluted vanity with a large basin and a mirror above, from the window corner down the left wall', eye: [3600, -1800, 1500], look: [2270, -2900, 1250], fov: 95 },
      { caption: 'The laundry corner and the shower: the washer-dryer\'s flush cupboard top right, the walk-in with its tiled niche and one glass panel below it', eye: [3000, -1750, 1500], look: [4450, -2850, 1150], fov: 100 },
      { caption: 'The guest WC: the pan sideways to the door, the small hand basin on the east wall with its brass tap', eye: [3480, -300, 1500], look: [4200, -800, 800], fov: 110 },
      { caption: 'The bathroom door from inside: a telescopic sliding door with reeded glass at the west end of the landing wall, parking east; the guest WC\'s folding door is a quarter-turn to the right', eye: [3350, -2150, 1550], look: [2640, -1255, 1100], fov: 80 },
    ],
  },
  'Interior · Guest study, bedroom 1, stair storage': {
    floor: 'second',
    concept:
      'The architect\'s layout, finished in place. The guest room is a study by day and a double bed at night: a warm oak wall-bed cabinet on the right-hand wall with a desk that folds down from its front at 750 mm (the reference picture), open teak shelving beside it, wall-coloured wardrobes in the alcoves. Bedroom 1 is Ridge Road, kept calm: blush walls, oat carpet, linen, teak, the cupboard under the loft stair as painted, panelled storage, and beside it an open wardrobe (a black rail under a shelf over a low fluted drawer bench) that reads as one composition with the panelled doors.',
    palette: 'Guest room: oat walls, oat wool-look carpet, oak wall-bed cabinet, teak shelving. Bedroom 1: blush walls and wardrobes, oat carpet, linen bed, teak drawers, chalk woodwork; the stair doors and the drawer bench in warm white.',
    items: 'The wall bed in the guest room is a generic oak desk-front cabinet (1.65 m wide, 0.8 m deep with the desk down, 2.15 m out when the bed is down). The owners\' own black Studio MORPHY (upright, 1.45 x 0.4 m, 2.05 m out) is the alternative: it is in the catalogue and fits the same wall, but it has no desk.',
    takes: '£ on top of the architect\'s joinery (£6,000 to £11,000): the oak desk-front wall bed about £2,500 to £4,500 as joinery or ready-made, shelving about £600 to £1,200, panelled stair-cupboard leaves about £600 to £1,200, the rail and fluted bench about £900 to £1,800. Carpet instead of boards in both bedrooms is the cheaper floor: about £35 to £60 a square metre laid against £90 to £140 for boards, and the lease asks for carpet anyway. A joiner; Building Control only for the wider cupboard door.',
    views: [
      { caption: 'Guest room, wall bed folded: the study by day, with the desk down on the oak cabinet front, teak shelving beside it', eye: [700, 350, 1500], look: [2500, 2000, 1000], fov: 80 },
      { caption: 'Guest room, wall bed down: a double bed along the east wall, clear of the door and the wardrobes', eye: [700, 350, 1500], look: [2500, 2000, 1000], fov: 80, deploy: true },
      { caption: 'Bedroom 1, the open wardrobe: a black rail under a shelf over a fluted drawer bench, with the panelled stair doors beside it', eye: [2350, 6700, 1500], look: [4450, 5000, 1000], fov: 75 },
      { caption: 'Bedroom 1, storage: flush blush wardrobes in both alcoves either side of the chimney breast, the linen bed on the right', eye: [3700, 5300, 1550], look: [300, 5200, 1100], fov: 80 },
      { caption: 'Bedroom 1, stair storage: panelled doors under the loft stair with the raked panel, like the reference', eye: [2500, 5900, 1450], look: [4150, 4630, 1000], fov: 60 },
    ],
  },
  'Interior · Bedroom 1, bed on the chimney wall': {
    floor: 'second',
    concept:
      'An alternative for bedroom 1; the guest room and the stair storage are the same as the main second-floor layout. A king bed (1.6 x 2.0 m, the owners\' 200 x 160) with its head on the chimney breast, centred on it, running east into the room. Behind the bed, in the two alcoves, one USM module on each side as bedsides, and nothing else on that wall. The hanging is an open rail over a low fluted drawer bench along the east wall, with a linen curtain on a ceiling track to hide it. Thoughts: the room reads as one calm composition and the bed is the focus from the door; but the alcove wardrobes go (about 1.2 m of rail plus drawers is the hanging), the USM at 780 mm is a little high next to a mattress, and the headboard wall is a chimney breast, which is cold: it wants a good headboard or a wall panel.',
    palette: 'Blush walls, oat wool-look carpet, linen bed, light stone USM bedsides, warm white rail wardrobe and bench, a linen curtain, chalk woodwork.',
    items: 'USM Haller: two single modules (750 x 750 x 370) in the alcoves, each 0.78 m high with its feet. A king bed 1.6 x 2.15 m with its head on the breast face.',
    takes: '£ on top of the architect\'s joinery: a king bed and mattress (the owners\' own), the rail and bench about £900 to £1,800, a ceiling track and curtain about £250, the two USM modules about £250 each. Carpet about £35 to £60 a square metre laid.',
    views: [
      { caption: 'From the bay end: the king bed head-on to the chimney breast, a USM bedside in each alcove behind it', eye: [3300, 6750, 1500], look: [320, 5100, 900], fov: 85 },
      { caption: 'The open rail wardrobe on the east wall with its drawer bench and the linen curtain drawn open, the stair cupboard doors beside it', eye: [2500, 6500, 1500], look: [4450, 5300, 1000], fov: 80 },
    ],
  },
  'Interior · Loft media room': {
    floor: 'loft',
    concept:
      'A media room under a dual-pitch roof. The ridge runs along the loft between the two gable walls, and both slopes fall to 0.5 m knee walls at the back and the front, so only a strip about 0.5 m deep along the middle is 1.9 m high or more. So the room is low on purpose: the Togo 2-seater faces the LG C9 on the Pedestal Bendy Low stand along the ridge, you sit with your head under the slope and stand up in the strip. A rug, a floor lamp in the strip, and one low USM under the slope at the back.',
    palette: 'Biscuit walls and ceiling over the slopes, warm white woodwork, the existing pale laminate floor, a cognac Togo, an oat rug, a linen pouf, a light stone USM.',
    items: 'Togo 2-seater (Ligne Roset), about 1.74 x 1.02 m and 0.70 m high; the LG C9 55 inch hung on the Pedestal Bendy Low stand (80 x 50 x 76 cm, screen centre about 0.77 m up) against the left gable between the chimney breasts; a 2 x 1 USM (1.5 m wide, 0.75 m high) 0.33 m off the back knee wall. The TV is up here and the projector stays downstairs, where the music is.',
    takes: '£: paint on the walls and the slopes, a rug, the USM modules and the stand. No building work. Eye to screen is only about 1.6 m (the stair door\'s swing stops the Togo sliding back), under the 2.0 to 2.5 m usually advised for 55 inches; the app says so.',
    views: [
      { caption: 'From the Togo: the LG on the Bendy Low stand between the chimney breasts, the rug, the slopes coming down on both sides', eye: [1750, 3400, 850], look: [150, 3350, 780], fov: 95 },
      { caption: 'From the screen end, standing in the full-height strip: the Togo, the lamp behind it and the stair door beyond', eye: [450, 3050, 1450], look: [2700, 3300, 750], fov: 90 },
    ],
  },
};
