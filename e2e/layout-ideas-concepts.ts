// The short concept text for each idea (from docs/variants/concepts.md), keyed by "floor/slug", and
// the two interior views of each idea.
/** One interior picture: the eye and the look-at point as [plan x mm, plan y mm, height above the floor mm]; horizontal field of view in degrees. `deploy` puts the wall bed down. */
export interface InteriorView {
  caption: string;
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  deploy?: boolean;
}

export interface Concept {
  concept: string;
  intent: string;
  wow: string;
  palette: string;
  realism: string;
  views: [InteriorView, InteriorView];
}

export const CONCEPTS: Record<string, Concept> = {
  'first/open-beam': {
    concept: 'One 7.4 m room from the garden window to the bay; the island and the dining table share one axis.',
    intent: 'A terrace that feels like a loft: the long view is the luxury, so everything stands against a wall or stays low.',
    wow: 'Standing at the stair door and seeing island, table, sofa and bay in one sweep.',
    palette: 'Warm white walls, herringbone oak, forest-green island, off-black beam and woodwork, rust sofa, ochre banquette.',
    realism: 'Load-bearing wall: steel beam, engineer, Building Control (roughly £4,000 to £9,000). Open kitchen by the escape stair needs a fire strategy. Kitchen £10,000 to £25,000.',
    views: [
      {caption: "From the kitchen end, looking along the room to the bay", eye: [2350, 800, 1600], look: [1900, 7000, 1150], fov: 72},
      {caption: "From the sofa, back to the island and the garden window", eye: [3400, 6400, 1600], look: [700, 1800, 1000], fov: 75},
    ],
  },
  'first/glazed-sliding': {
    concept: 'Two rooms that become one when the black steel sliding doors open.',
    intent: 'Keep the cooking smells in their room but let the bay light and the view travel through glass.',
    wow: 'The kitchen framed in black steel like a picture, seen from the sofa.',
    palette: 'Black steel, clear glass, sage kitchen with a concrete-look floor, oak and warm white lounge, inky-blue sofa.',
    realism: 'A 2.5 m opening in a load-bearing wall: beam roughly £3,000 to £7,000, made-to-measure steel doors and screen £4,000 to £9,000.',
    views: [
      {caption: "Through the black steel screen, from the lounge into the kitchen", eye: [1300, 5600, 1600], look: [1300, 500, 1150], fov: 65},
      {caption: "From the kitchen, through the glazed doors to the bay", eye: [1400, 1000, 1600], look: [1700, 6800, 1250], fov: 70},
    ],
  },
  'first/glass-brick': {
    concept: 'A 1.2 m doorway, a stub of wall for the units, and glass bricks that pass light but not the washing-up.',
    intent: 'A warm, slightly 1930s flat: privacy for the mess, light for the dark kitchen.',
    wow: 'The brick panel glowing at the end of the room.',
    palette: 'Pale stone walls, chevron oak, terracotta accent wall, banquette and sofa, ochre armchair.',
    realism: 'Smaller opening, lighter lintel or beam: roughly £2,500 to £6,000. Bricks about £600 to £1,500 fitted. Fire and sound ratings to check.',
    views: [
      {caption: "Through the wide doorway, looking into the kitchen with the glass brick wall at the side", eye: [1500, 5500, 1550], look: [1500, 300, 1200], fov: 70},
      {caption: "From the kitchen, through the doorway to the lounge", eye: [1500, 1200, 1550], look: [1500, 6800, 1100], fov: 70},
    ],
  },
  'first/kitchen-bay': {
    concept: 'Swap the rooms: kitchen and dining in the big bright front room, a deep teal snug at the back.',
    intent: 'Gatherings want the big room and the best light; a snug wants to be small and dark.',
    wow: 'The deep teal snug glimpsed through the wide opening.',
    palette: 'Duck-egg walls, herringbone oak, walnut table, deep teal snug with matching ceiling and woodwork.',
    realism: 'The biggest plumbing change: new waste and water about 6 m from the stack (may need a pump), a gas run for the hob. Opening roughly £3,000 to £7,000; kitchen move £4,000 to £10,000 extra.',
    views: [
      {caption: "From the bay, looking across the dining table to the teal snug", eye: [1900, 7000, 1550], look: [1500, 200, 1100], fov: 72},
      {caption: "From the snug, looking through the opening to the kitchen and bay", eye: [1400, 1000, 1550], look: [1800, 6500, 1100], fov: 70},
    ],
  },
  'half/closet-wc': {
    concept: 'A proper guest WC where the cupboard was (the wall moves 300 mm), a big shower behind glass bricks, laundry in a tall cupboard.',
    intent: 'A toilet needs 1.25 m of depth; the cupboard has 0.99 m, so take a little from the bathroom.',
    wow: 'Window light glowing through the brick screen over the shower.',
    palette: 'Eucalyptus walls, grey tile, glass bricks, off-black tapware, a forest-green WC jewel box.',
    realism: 'Stud walls and a new fall for the waste to the stack: roughly £8,000 to £15,000 all in. Extractor needed.',
    views: [
      {caption: "From the doorway: glass-brick shower, vanity and laundry tower", eye: [3000, -1450, 1600], look: [3900, -3300, 1100], fov: 90},
      {caption: "Looking into the separate WC", eye: [4040, -1450, 1600], look: [4040, -300, 900], fov: 80},
    ],
  },
  'half/bath-alcove': {
    concept: 'Keep the bath; the cupboard opens as an alcove for the WC; the washer-dryer stands in a tall cupboard.',
    intent: 'The family bath stays and the toilet simply moves into the old cupboard.',
    wow: 'A deep bath under the window against plaster-pink walls.',
    palette: 'Plaster-pink walls, pattern tile floor, warm white woodwork, cream cupboard.',
    realism: 'Light work if the partition is stud: roughly £6,000 to £12,000. WC stays at the stack end.',
    views: [
      {caption: "From the doorway: bath under the window and the tall cupboard", eye: [3000, -1400, 1600], look: [3300, -3500, 1000], fov: 90},
      {caption: "The WC in the alcove, past the vanity", eye: [3400, -2600, 1600], look: [4000, -500, 800], fov: 75},
    ],
  },
  'half/wet-room': {
    concept: 'One waterproof room with a level walk-in shower; the old cupboard is a laundry behind folding doors.',
    intent: 'A small bathroom has no business keeping a shower screen: make the whole room the shower.',
    wow: 'A slate-blue room with the window lighting the shower.',
    palette: 'Slate-blue walls, grey tile, white ceiling, off-black fittings, navy vanity.',
    realism: 'Tanking, a drain and a fall to it: roughly £4,000 to £9,000. Ventilation needed.',
    views: [
      {caption: "From the doorway: the walk-in shower, vanity and WC", eye: [2350, -1450, 1550], look: [4000, -3000, 1000], fov: 85},
      {caption: "The WC and the laundry cupboard doors", eye: [2700, -2400, 1550], look: [4000, -1300, 1000], fov: 85},
    ],
  },
  'second/study-by-day': {
    concept: 'A wall bed with a desk on its front, shelves in the alcoves, a reading chair.',
    intent: 'The room is a study 340 days a year and a double bedroom for the weekend.',
    wow: 'The desk-front bed with the room clear.',
    palette: 'Sage walls, pale oak, white woodwork, mustard armchair.',
    realism: 'Wall bed with desk roughly £1,500 to £3,500 fitted; the thin partition needs a solid fixing.',
    views: [
      {caption: "Wall bed folded: the room as a study", eye: [400, 2900, 1550], look: [2400, 1200, 1000], fov: 85},
      {caption: "The wall bed down: the room as a guest bedroom", eye: [400, 2900, 1550], look: [2400, 1200, 1000], fov: 85, deploy: true},
    ],
  },
  'second/morphy-desk': {
    concept: 'The real Studio MORPHY sideways bed on the wall and a proper desk under the window.',
    intent: 'A proper workspace and a real guest bed.',
    wow: 'A walnut desk in the window light.',
    palette: 'Warm grey walls, oak floor, walnut desk, ochre rug.',
    realism: 'The bed is about £1,300 plus fitting; needs about 1.1 m clear when down.',
    views: [
      {caption: "Morphy bed folded on the wall", eye: [700, 1900, 1550], look: [2800, 1500, 1100], fov: 85},
      {caption: "Morphy bed down", eye: [700, 1900, 1550], look: [2800, 1500, 1100], fov: 85, deploy: true},
    ],
  },
  'second/glass-brick-light': {
    concept: 'Glass bricks in the landing wall bring daylight to the dark landing; a pocket door frees the corner for a long-wall wall bed.',
    intent: 'Share the rear window with the stairs.',
    wow: 'A glowing brick wall between room and landing.',
    palette: 'Duck-egg walls, pale oak, terracotta bench, ochre chair.',
    realism: 'Pocket door needs a stud wall and clear cavity; bricks need a fire and sound rating check.',
    views: [
      {caption: "Glass bricks bringing light to the landing wall", eye: [500, 800, 1550], look: [2800, 700, 1300], fov: 80},
      {caption: "Wall bed down, seen from the window end", eye: [2400, 400, 1550], look: [1200, 3000, 1000], fov: 75, deploy: true},
    ],
  },
  'second/bedroom-suite': {
    concept: 'The stair cupboard becomes a glass-fronted dressing closet and the chimney alcoves become wardrobes.',
    intent: 'Use the corners Bedroom 1 wastes.',
    wow: 'A dusty-rose dressing closet seen through glass.',
    palette: 'Oat walls, inky-blue bed wall, oatmeal carpet, dusty-rose closet.',
    realism: 'Check the ceiling height under the loft stair and what the cupboard holds.',
    views: [
      {caption: "Bedroom 1: bed wall and the new alcove wardrobes", eye: [3500, 6800, 1550], look: [1800, 3600, 1100], fov: 75},
      {caption: "The glass-fronted dressing closet", eye: [2200, 6300, 1550], look: [3790, 4000, 1250], fov: 70},
    ],
  },
  'loft/main-suite': {
    concept: 'A double bed on the party wall, a deep teal shower room in the tall middle strip, low cupboards under the slopes.',
    intent: 'A hotel-style top floor.',
    wow: 'The bed under the sloping ceiling.',
    palette: 'Warm white, pale oak, deep teal bathroom.',
    realism: 'Speculative: roughly £60,000 to £100,000, subject to ownership of the roof space, planning, Building Regulations.',
    views: [
      {caption: "The bed under the sloping ceiling", eye: [2200, 500, 1500], look: [3500, 5500, 1000], fov: 75},
      {caption: "Back towards the teal shower room", eye: [4000, 6700, 1500], look: [1900, 3300, 800], fov: 70},
    ],
  },
  'loft/studio': {
    concept: 'Two long desks, a guest sofa bed, storage under the slopes.',
    intent: 'A studio for two with a spare bed.',
    wow: 'Two desks under the sloping roof.',
    palette: 'Pale stone, pale oak, slate-blue sofa bed.',
    realism: 'Speculative; rooflights would transform it and need planning checks.',
    views: [
      {caption: "Two desks under the slope", eye: [3200, 6200, 1500], look: [500, 3300, 800], fov: 70},
      {caption: "The guest sofa bed under the eaves", eye: [1500, 1800, 1500], look: [4300, 4400, 800], fov: 70},
    ],
  },
};
