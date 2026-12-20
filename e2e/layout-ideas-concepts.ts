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
  'Warren sofa bed on the east wall, facing the 100 inch pull-down screen on the chimney breast. Hisense M2 Pro hung from the ceiling 2.66 m from the screen. Two KEF Q1 on USM modules in the two alcoves, about 2.1 m apart; Cambridge SX-120 in the front corner of the south alcove; Marantz M1 and the turntable on the second module of a 2 x 1 USM beside the left speaker.';

export const CONCEPTS: Record<string, Concept> = {
  'Interior · Japandi minimal': {
    floor: 'first',
    concept:
      'The long room is the luxury, so very little is in it. One kitchen run, one small round oak table by the glass corner, a linen sofa and a big rug in the lounge, and the music wall: the screen drops in front of the chimney breast, the speakers sit on USM plinths in the alcoves. Nothing stands on the long axis and nothing stands in front of the sofa bed.',
    palette: 'Warm white walls, chalk ceiling and woodwork, even pale oak boards, linen sofa, oat rug, pale oak table and chairs, light stone USM, a cream drum pendant.',
    items: MUSIC,
    takes:
      'The architect\'s open plan (£££: beam, post, glass blocks, fire door) plus about £1,500 to £3,000 of decorating, a ceiling bracket for the projector, a recessed pull-down screen case and the USM modules you add. Same engineer, Building Control and landlord\'s licence as the open plan.',
    views: [
      { caption: 'The film-night view from the sofa: the 100 inch screen over the chimney breast, the KEFs on their plinths, the projector hung 2.66 m away', eye: [4250, 5200, 1450], look: [300, 5100, 1250], fov: 75 },
      { caption: 'The long room from the bay: the Warren facing the music wall, the glass corner and the kitchen at the far end', eye: [2000, 7250, 1600], look: [1900, 300, 1200], fov: 75 },
      { caption: 'The glass corner: a round oak table by the glass bricks, where the old partition stood', eye: [900, 900, 1550], look: [2500, 3000, 900], fov: 80 },
    ],
  },
  'Interior · Dining in the living room': {
    floor: 'first',
    concept:
      'The owners\' sketch: a long oak table with a teak bench on each side and a yellow chair at each end, in the middle of the living end. Terracotta walls like Ridge Road (the colour changes at the beam line), pine boards, a kilim. The old dining corner by the glass wall becomes a reading seat.',
    palette: 'Terracotta living end, warm white kitchen end, white cornice, ceiling and woodwork, even pine boards, light oak table, teak benches, yellow chairs, a rust kilim, a rust armchair, a graphite USM wall, two globe pendants.',
    items: MUSIC + ' The dining group is 1.5 m wide and stops 1.4 m short of the sofa so the Warren can still unfold.',
    takes:
      'The open plan (£££) plus about £2,000 to £4,000: painting the living end, two fitted-looking benches (£400 to £1,200 from a joiner), a long table, a ceiling bracket and a screen case. Same approvals as the open plan.',
    views: [
      { caption: 'Bench dining in the middle of the living room: table, two teak benches, yellow chairs', eye: [1000, 2000, 1550], look: [1400, 6000, 800], fov: 70 },
      { caption: 'From the bay: the screen and the music wall beyond the table, the Warren on the right', eye: [3400, 6750, 1550], look: [800, 4700, 1150], fov: 85 },
      { caption: 'The old dining corner as a reading seat against the glass bricks', eye: [800, 1100, 1550], look: [2800, 3000, 800], fov: 80 },
    ],
  },
  'Interior · Dining in the kitchen': {
    floor: 'first',
    concept:
      'The table straddles the old partition line with a teak bench along the glass-brick wall, so the glass corner is where you eat. The lounge is the other half of the room: the same music wall, a kilim, a cream armchair in the bay. Warm cream and teak like Loraine Road.',
    palette: 'Soft cream walls, chalk ceiling and woodwork, even pale oak boards, light oak table, teak bench and chairs, a terracotta kilim under the table and a tan one under the sofa, an olive USM wall, a cream armchair.',
    items: MUSIC + ' The dining table is in the other half of the room, so the line from the speakers to the sofa is clear.',
    takes:
      'The open plan (£££) plus about £1,500 to £3,500: paint, a bench (£400 to £1,200), a table, a ceiling bracket and a screen case. The glass blocks are what make this scheme work: if Building Control refuses them, the fallback plan keeps the kitchen a room and this scheme goes.',
    views: [
      { caption: 'The glass corner: the long table and the teak bench against the glass bricks', eye: [500, 900, 1550], look: [2600, 3000, 900], fov: 80 },
      { caption: 'From the lounge: the table in the kitchen half, the music wall on the left', eye: [3300, 6700, 1550], look: [1500, 2800, 1100], fov: 70 },
      { caption: 'From the sofa end: the olive USM music wall, the screen over the breast, the table in the kitchen half beyond', eye: [4000, 6850, 1550], look: [700, 4900, 1100], fov: 85 },
    ],
  },
  'Architect · Arched opening, lighter works': {
    floor: 'first',
    concept:
      'The lighter alternative, dressed: the kitchen stays a room of its own, joined to the lounge by a wide arched opening. The lounge has the same screen, speakers and sofa as the open plan. Cheaper and easier to approve, less open, and there is no dining table.',
    palette: 'Warm white walls, chalk ceiling and woodwork, even pale oak boards, linen sofa, oat rug, light stone USM.',
    items: 'The same music wall as the open plan, with the Marantz M1 and the turntable sharing the two speaker modules, because the partition pier takes the space for a 2 x 1 unit.',
    takes: '££: roughly £6,000 to £11,000 for the shorter beam, arch, two fire doors and making good. Structural engineer, Building Control, landlord\'s licence.',
    walls: 'A 1.7 m cased opening in the load-bearing partition between two piers. Nothing changes at the stair: both doors onto it become fire doors.',
    views: [
      { caption: 'From the lounge, across the rug to the arched opening and the kitchen beyond', eye: [3500, 6500, 1550], look: [1300, 3400, 1200], fov: 80 },
      { caption: 'The sofa facing the screen from the bay', eye: [3400, 6750, 1550], look: [800, 4700, 1150], fov: 85 },
    ],
  },
  'Interior · Shower room and guest WC, finished': {
    floor: 'half',
    concept:
      'The architect\'s layout, finished in place. Shower room: beige stacked vertical tile, a walk-in shower in its corner with one glass panel, a dark fluted vanity under the window, brushed brass, the laundry in a flush cupboard. Guest WC: painted sage, a wall-hung pan, through the cupboard\'s own door.',
    palette: 'Beige stacked vertical tile on every wall of the shower room, a sand floor, a near-black vanity, brushed brass, chalk ceiling; sage walls, door and skirting in the WC.',
    items: 'None of the owners\' own pieces live here. The finishes follow the reference shower room and the green bathroom.',
    takes: '££ on top of the architect\'s works (£8,000 to £14,000): tiling the shower room is about £2,500 to £4,500, brass fittings and a bespoke vanity about £1,500 to £3,000. Plumber, tiler, Building Control for the WC and extract.',
    views: [
      { caption: 'The shower corner: beige stacked tile, a brass towel rail, the walk-in with its one glass panel', eye: [3100, -3400, 1650], look: [4400, -2200, 1100], fov: 80 },
      { caption: 'From the door: the dark vanity under the window, the brass rail, tile to the ceiling', eye: [3150, -1450, 1600], look: [3500, -3300, 1150], fov: 95 },
      { caption: 'The guest WC, painted sage, through the cupboard\'s own door', eye: [3480, -350, 1550], look: [4000, -1300, 700], fov: 85 },
    ],
  },
  'Interior · Guest study, bedroom 1, stair storage': {
    floor: 'second',
    concept:
      'The architect\'s layout, finished in place. The guest room is a study by day (a desk under the window, teak shelving, a chair tucked in) and a double bed at night (the vertical Studio MORPHY on the right-hand wall); wall-coloured wardrobes fill the alcoves. Bedroom 1 is Ridge Road: blush walls, teak, linen, and the cupboard under the loft stair as painted, panelled storage in warm white against the blush wall.',
    palette: 'Guest room: oat walls, even pale oak boards, teak desk and shelving, a rust kilim. Bedroom 1: blush walls and wardrobes, even pine boards, linen bed, teak drawers, a tan kilim, chalk woodwork; the stair cupboard in warm white.',
    items: 'Studio MORPHY upright bed (1.45 m wide, 0.4 m deep folded, 2.05 m out when down) on the east wall of the guest room, folded and down.',
    takes: '£ on top of the architect\'s joinery (£6,000 to £11,000): paint, a desk top and shelving about £800 to £1,800, panelled stair-cupboard leaves about £600 to £1,200. A joiner; Building Control only for the wider cupboard door.',
    views: [
      { caption: 'Guest room, wall bed folded: the study by day, desk under the window, teak shelving, the black MORPHY on the right', eye: [700, 2900, 1550], look: [1950, 200, 1000], fov: 75 },
      { caption: 'Guest room, wall bed down: a double bed along the east wall, clear of the door and the wardrobes', eye: [700, 2900, 1550], look: [1950, 200, 1000], fov: 75, deploy: true },
      { caption: 'Bedroom 1, storage: flush blush wardrobes in both alcoves either side of the chimney breast, the linen bed on the right', eye: [3700, 5300, 1550], look: [300, 5200, 1100], fov: 80 },
      { caption: 'Bedroom 1, stair storage: the cupboard under the loft stair, painted warm white against the blush wall like the reference', eye: [4150, 6350, 1550], look: [4150, 4500, 1000], fov: 55 },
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
