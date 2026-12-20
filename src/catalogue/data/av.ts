// Catalogue items: the owners' own sound and screen kit. Sizes are approximate (from the makers'
// published figures as remembered by the owners, not measured on the real units), so each item
// carries a "check against yours" note and is marked estimated when placed.
import type { CatalogueItem } from '../../model/types';
import { slab } from '../parts';
import { front, ANY } from './helpers';

const CHECK = 'Approximate size, from the maker\'s figures. Check it against your own unit.';
const OWN = { kind: 'description', text: 'Your own kit, sizes approximate', sizeConfidence: 'typical' } as const;

/** A 100-inch 16:9 picture is 2214 mm wide; the Hisense M2 Pro throws at about 1.2 : 1. */
export const PROJECTOR_THROW_RATIO = 1.2;
export const PICTURE_100_IN = { w: 2214, h: 1245 };
/** Lens to wall for a 100-inch picture: 2214 x 1.2 = about 2.65 m. */
export const THROW_100_IN = Math.round(PICTURE_100_IN.w * PROJECTOR_THROW_RATIO);

const speakerBody = (w: number, d: number, h: number, bottom: number) => [
  slab(0, bottom, 0, w, h, d, 'wood'),
  slab(0, bottom + 10, d / 2 - 4, w - 20, h - 20, 8, 'dark'), // the front panel
  slab(0, bottom + h * 0.68, d / 2, w * 0.4, w * 0.4, 6, 'metal'), // tweeter
  slab(0, bottom + h * 0.2, d / 2, w * 0.7, h * 0.4, 6, 'metal'), // woofer
];

// Pedestal "Bendy Low" stand, charcoal (maker's figures, https://uk.pedestal.com/products/bendy-low-stand-charcoal):
// 80 cm wide, 50 cm deep, 76 cm high, powder-coated steel. Two bent uprights: each goes up straight from a flat floor
// rail, kinks back at about knee height and rises vertically; two horizontal VESA rails join them at the top and the TV
// hangs on those, its lower edge around 0.40 m. Drawn simply: two floor rails, two bent uprights, two cross rails.
const BENDY_SOURCE = { kind: 'link', url: 'https://uk.pedestal.com/products/bendy-low-stand-charcoal', text: 'Pedestal Bendy Low stand, charcoal: 80 x 50 x 76 cm', sizeConfidence: 'stated' } as const;
const bendyStand = (withTv: boolean) => [
  ...[-1, 1].flatMap((sx) => [
    slab(sx * 380, 0, 0, 40, 30, 500, 'dark'), // floor rail, front to back
    slab(sx * 380, 30, 150, 36, 320, 36, 'dark'), // upright, front
    slab(sx * 380, 330, -15, 36, 36, 366, 'dark'), // the kink: back at knee height
    slab(sx * 380, 350, -180, 36, 410, 36, 'dark'), // upright, set back
    slab(sx * 380, 30, -180, 36, 320, 36, 'dark'), // back post down to the rail
  ]),
  slab(0, 480, -180, 760, 30, 20, 'dark'), // VESA rails
  slab(0, 700, -180, 760, 30, 20, 'dark'),
  ...(withTv ? [slab(0, 400, -137, 1228, 738, 47, 'screen'), slab(0, 560, -170, 300, 300, 14, 'dark')] : []),
];

export const AV_ITEMS: CatalogueItem[] = [
  {
    id: 'stand-pedestal-bendy-low',
    name: 'Pedestal Bendy Low TV stand, charcoal',
    aliases: ['pedestal', 'bendy low', 'bendy stand', 'tv stand', 'floor stand', 'steel tv stand'],
    category: 'av',
    defaultDims: { w: 800, d: 500, h: 760 },
    resizable: {},
    mount: 'floor',
    geometry: bendyStand(false),
    clearance: [],
    rules: ['door-swing', 'loft-headroom'],
    measureNote: 'Sizes from the maker (80 x 50 x 76 cm). The TV hangs on its two rails, lower edge about 40 cm up.',
    source: BENDY_SOURCE,
  },
  {
    id: 'tv-lg-c9-pedestal',
    name: 'LG C9 55" OLED TV on the Pedestal Bendy Low stand',
    aliases: ['lg c9 pedestal', 'tv on bendy low', 'lg c9 on pedestal', 'low tv stand', 'oled'],
    category: 'av',
    defaultDims: { w: 1228, d: 500, h: 1138 },
    resizable: {},
    mount: 'floor',
    // The screen's lower edge is about 0.40 m, its centre about 0.77 m: a good height for low seating.
    geometry: bendyStand(true),
    clearance: [],
    rules: ['door-swing', 'loft-headroom'],
    measureNote: 'The stand is 80 x 50 x 76 cm (maker). The LG panel is about 1228 x 738 mm (approximate, check against yours) and hangs on its rails: lower edge about 0.40 m, centre about 0.77 m.',
    source: BENDY_SOURCE,
  },
  {
    id: 'speaker-kef-q1',
    name: 'KEF Q1 bookshelf speaker',
    aliases: ['kef', 'kef q1', 'speaker', 'bookshelf speaker', 'hi-fi speaker', 'monitor speaker'],
    category: 'av',
    defaultDims: { w: 180, d: 271, h: 302 },
    resizable: {},
    mount: 'floor',
    geometry: speakerBody(180, 271, 302, 0),
    clearance: [front(500, 1500, 'Keep the front clear so the sound is not blocked')],
    rules: ANY,
    measureNote: CHECK + ' Place one each side of the screen, or on a stand or shelf.',
    source: OWN,
  },
  {
    id: 'speaker-stand',
    name: 'Speaker stand (600 mm)',
    aliases: ['speaker stand', 'stand', 'hi-fi stand', 'kef stand'],
    category: 'av',
    defaultDims: { w: 240, d: 280, h: 600 },
    resizable: { h: [300, 1000] },
    mount: 'floor',
    geometry: [
      slab(0, 0, 0, 240, 15, 280, 'dark'), // base plate
      slab(0, 15, 0, 60, 545, 60, 'dark'), // column
      slab(0, 560, 0, 220, 40, 260, 'dark'), // top plate
    ],
    clearance: [],
    rules: ANY,
    source: { kind: 'description', text: 'A typical 600 mm speaker stand', sizeConfidence: 'typical' },
  },
  {
    id: 'sub-cambridge-sx120',
    name: 'Cambridge Audio SX-120 subwoofer',
    aliases: ['subwoofer', 'sub', 'cambridge audio', 'cambridge sub', 'sx120', 'bass'],
    category: 'av',
    defaultDims: { w: 300, d: 340, h: 330 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 300, 330, 340, 'dark'), slab(0, 40, 170, 240, 250, 6, 'metal')],
    clearance: [front(300, 500, 'Keep the front and port clear')],
    rules: ANY,
    measureNote: CHECK,
    source: OWN,
  },
  {
    id: 'tv-lg-c9-stand',
    name: 'LG C9 55" OLED TV on its stand',
    aliases: ['lg c9', 'lg oled', 'oled', 'tv', 'television', '55 inch tv', 'lg tv'],
    category: 'av',
    defaultDims: { w: 1228, d: 250, h: 750 },
    resizable: {},
    mount: 'floor',
    // Stand plate at the front, the panel upright near the back of the plate.
    geometry: [slab(0, 0, 20, 820, 14, 210, 'dark'), slab(0, 14, -40, 180, 120, 40, 'dark'), slab(0, 12, -78, 1228, 738, 47, 'screen')],
    clearance: [],
    rules: ['door-swing'],
    measureNote: CHECK + ' The stand is a wide plate about 25 cm deep.',
    source: OWN,
  },
  {
    id: 'tv-lg-c9-wall',
    name: 'LG C9 55" OLED TV, wall-mounted',
    aliases: ['lg c9 wall', 'wall mounted tv', 'tv on the wall', 'oled'],
    category: 'av',
    defaultDims: { w: 1228, d: 47, h: 1438 },
    resizable: {},
    mount: 'wall',
    // Centre about 1.07 m up: the bottom edge at 700 mm. A flat bracket adds roughly 20 to 60 mm.
    geometry: [slab(0, 700, 0, 1228, 738, 47, 'screen')],
    clearance: [],
    rules: [],
    measureNote: CHECK + ' A wall bracket adds roughly 2 to 6 cm to the depth.',
    source: OWN,
  },
  {
    id: 'amp-marantz-m1',
    name: 'Marantz Model M1 amplifier',
    aliases: ['marantz', 'marantz m1', 'amp', 'amplifier', 'streaming amp', 'hi-fi'],
    category: 'av',
    defaultDims: { w: 217, d: 245, h: 86 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 217, 86, 245, 'dark'), slab(0, 20, 122, 160, 46, 4, 'metal')],
    clearance: [front(100, 300, 'Room for the cables and the remote to reach it')],
    rules: [],
    measureNote: CHECK + ' It is small: it sits on a shelf or a unit, not on the floor.',
    source: OWN,
  },
  {
    id: 'turntable',
    name: 'Turntable (vinyl player)',
    aliases: ['record player', 'vinyl', 'vinyl player', 'deck', 'turntable'],
    category: 'av',
    defaultDims: { w: 450, d: 350, h: 130 },
    resizable: {},
    mount: 'floor',
    geometry: [
      slab(0, 0, 0, 450, 70, 350, 'dark'), // plinth
      slab(0, 70, -10, 300, 8, 300, 'metal'), // platter
      slab(150, 70, -100, 30, 60, 30, 'metal'), // arm pivot
      slab(0, 78, -10, 100, 2, 100, 'white'), // record label
    ],
    clearance: [front(150, 300, 'Room to lift the lid and change a record')],
    rules: [],
    measureNote: CHECK + ' Keep it on a solid shelf, away from the speakers, so it does not pick up the bass.',
    source: OWN,
  },
  {
    id: 'projector-hisense-m2-pro',
    name: 'Hisense M2 Pro projector',
    aliases: ['projector', 'hisense', 'hisense m2', 'm2 pro', 'beamer'],
    category: 'av',
    defaultDims: { w: 140, d: 140, h: 170 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 140, 170, 140, 'white'), slab(0, 85, 70, 70, 70, 6, 'dark')],
    // About 1.2 : 1 throw. A 100-inch picture (2214 mm wide) needs the lens about 2.65 m from the wall;
    // closer gives a smaller picture. The front clearance draws that distance on the plan.
    clearance: [front(1800, THROW_100_IN, 'Lens to screen: about 2.65 m gives a 100-inch picture (about 1.8 m gives 70 inches). Keep this clear.')],
    rules: [],
    measureNote: CHECK + ' Throw about 1.2 : 1, so a 100-inch picture needs about 2.65 m between lens and wall.',
    source: OWN,
  },
  {
    id: 'screen-projection-100',
    name: 'Projection screen, 100" (16:9)',
    aliases: ['projector screen', 'screen', 'pull down screen', 'cinema screen', 'projection wall'],
    category: 'av',
    defaultDims: { w: 2294, d: 50, h: 1325 },
    resizable: { w: [1200, 3200] },
    mount: 'wall',
    // The picture is 2214 x 1245; a 40 mm black border all round. A fixed thin panel (a pull-down case works too).
    geometry: [slab(0, 0, -3, 2294, 1325, 44, 'dark'), slab(0, 40, 22, 2214, 1245, 6, 'white')],
    clearance: [front(2000, THROW_100_IN, 'Place the projector about 2.65 m from this screen for a 100-inch picture')],
    rules: [],
    measureNote: 'The picture is 2214 x 1245 mm (100 inches, 16:9). Plan the wall space about 2.3 m wide.',
    source: { kind: 'description', text: 'A thin 100-inch 16:9 screen', sizeConfidence: 'typical' },
  },
];
