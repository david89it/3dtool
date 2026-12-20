// Catalogue items: sit.
import type { CatalogueItem } from '../../model/types';
import { chair, cyl, slab, sofa } from '../parts';
import { front, ANY } from './helpers';

// Warren sofa bed: upholstered base, seat top at 520, back at 820, arms 200 wide.
const WARREN_ARM = 200;
const WARREN_SOFA = [
  slab(0, 0, 0, 1800, 380, 960, 'fabric'),
  slab(0, 380, 60, 1800 - 2 * WARREN_ARM, 140, 960 - 260, 'fabric'),
  slab(0, 380, -480 + 120, 1800, 440, 240, 'fabric'),
  ...[-1, 1].map((sx) => slab(sx * (900 - WARREN_ARM / 2), 380, 0, WARREN_ARM, 260, 960, 'fabric')),
];
// Opened: 2250 long with the back where it was, so the sofa body sits at the
// back (z -645) and the 1320 x 1820 mattress runs out to the front edge.
const WARREN_BED = [
  slab(0, 0, -645, 1800, 380, 960, 'fabric'),
  slab(0, 380, -645 - 480 + 120, 1800, 440, 240, 'fabric'),
  ...[-1, 1].map((sx) => slab(sx * (900 - WARREN_ARM / 2), 380, -645, WARREN_ARM, 260, 960, 'fabric')),
  slab(0, 300, 1125 - 910, 1320, 160, 1820, 'linen'),
  slab(0, 460, -280, 1100, 100, 380, 'white'),
  ...[-1, 1].map((sx) => slab(sx * 620, 0, 1080, 40, 300, 40, 'dark')),
];

// Ligne Roset Togo 2-seater (loveseat): about 174 wide, 102 deep, 70 high, seat about 40 high. Soft, low and quilted, no
// legs: it sits on the floor. Drawn as stacked, stepped slabs to suggest the rolls: seat, two arm rolls, and a back
// that leans away in three folds.
const TOGO = [
  slab(0, 20, 120, 1300, 360, 760, 'fabric'), // seat, low roll
  slab(0, 380, 140, 1220, 40, 700, 'fabric'), // seat top, softer
  ...[-1, 1].flatMap((sx) => [
    slab(sx * 755, 20, 20, 230, 400, 980, 'fabric'), // arm roll
    slab(sx * 755, 420, 40, 190, 80, 900, 'fabric'),
  ]),
  slab(0, 20, -300, 1740, 400, 380, 'fabric'), // back, lower fold
  slab(0, 420, -340, 1640, 160, 320, 'fabric'), // middle fold, leaning back
  slab(0, 580, -390, 1540, 120, 250, 'fabric'), // top fold
];

export const SIT_ITEMS: CatalogueItem[] = [
  {
    id: 'sofa-togo-2',
    name: 'Togo 2-seater (Ligne Roset)',
    aliases: ['ligne roset', 'low sofa', 'loveseat', 'couch'],
    category: 'sit',
    defaultDims: { w: 1740, d: 1020, h: 700 },
    resizable: {},
    mount: 'floor',
    geometry: TOGO,
    clearance: [front(450, 600, 'Leg room: the seat is only about 40 cm high, so you need room to get up')],
    rules: ['radiator-blocked', 'sofa-tv-distance', 'door-swing', 'walkway', 'loft-headroom'],
    measureNote: 'Approximate size (about 174 x 102 x 70 cm, seat about 40 cm). Check it against your own Togo.',
    source: { kind: 'description', text: 'Your own Togo 2-seater, sizes approximate', sizeConfidence: 'typical' },
  },
  {
    id: 'armchair',
    name: 'Armchair',
    aliases: ['chair', 'accent chair', 'reading chair', 'easy chair'],
    category: 'sit',
    defaultDims: { w: 850, d: 900, h: 950 },
    resizable: { w: [700, 1000], d: [750, 1000] },
    mount: 'floor',
    geometry: sofa(850, 900),
    clearance: [front(450, 600, 'Leg room in front')],
    rules: ['radiator-blocked', 'door-swing'],
  },
  {
    id: 'sofa-2',
    name: '2-seat sofa',
    aliases: ['sofa', 'settee', 'couch', 'loveseat', 'two seater'],
    category: 'sit',
    defaultDims: { w: 1700, d: 900, h: 850 },
    resizable: { w: [1400, 1900], d: [800, 1000] },
    mount: 'floor',
    geometry: sofa(1700, 900),
    clearance: [front(450, 600, 'Leg room, or the gap to a coffee table')],
    rules: ['radiator-blocked', 'sofa-tv-distance', 'door-swing', 'walkway'],
  },
  {
    id: 'sofa-3',
    name: '3-seat sofa',
    aliases: ['sofa', 'settee', 'couch', 'three seater'],
    category: 'sit',
    defaultDims: { w: 2200, d: 950, h: 850 },
    resizable: { w: [1900, 2500], d: [850, 1050] },
    mount: 'floor',
    geometry: sofa(2200, 950),
    clearance: [front(450, 600, 'Leg room, or the gap to a coffee table')],
    rules: ['radiator-blocked', 'sofa-tv-distance', 'door-swing', 'walkway'],
  },
  {
    // Rowen & Wren Warren loose cover sofa bed, natural linen. Maker's stated
    // sizes: 180 wide, 96 deep, 82 high, seat 52 high; opened as a bed it is
    // 225 long from the back; mattress 132 x 182.
    id: 'sofa-bed-warren',
    name: 'Warren sofa bed, natural linen (Rowen & Wren)',
    aliases: ['rowen and wren', 'rowen & wren', 'warren', 'linen sofa bed', 'loose cover sofa', 'two seater sofa bed'],
    category: 'sit',
    defaultDims: { w: 1800, d: 960, h: 820 },
    resizable: {},
    mount: 'floor',
    geometry: WARREN_SOFA,
    states: {
      sofa: { dims: { w: 1800, d: 960, h: 820 }, geometry: WARREN_SOFA },
      bed: { dims: { w: 1800, d: 2250, h: 820 }, geometry: WARREN_BED },
    },
    clearance: [front(1290, 1500, 'The mattress pulls out here: keep it clear', 'deploy')],
    rules: ['murphy-deploy', 'radiator-blocked', 'sofa-tv-distance', 'door-swing', 'walkway'],
    price: 3848,
    source: {
      kind: 'link',
      url: 'https://www.rowenandwren.co.uk/products/warren-loose-cover-sofa-bed-natural-linen',
      sizeConfidence: 'stated',
    },
  },
  {
    id: 'sofa-corner',
    name: 'Corner sofa',
    aliases: ['l-shaped sofa', 'sectional', 'chaise sofa', 'modular sofa'],
    category: 'sit',
    defaultDims: { w: 2600, d: 1700, h: 850 },
    resizable: { w: [2200, 3200], d: [1500, 2200] },
    mount: 'floor',
    geometry: [
      ...sofa(2600, 950).map((p) => ({ ...p, pos: [p.pos[0], p.pos[1], p.pos[2] - 375] as [number, number, number] })),
      slab(950, 0, 475, 700, 420, 750, 'fabric'),
      slab(950, 420, 475, 600, 120, 700, 'fabric'),
    ],
    clearance: [front(450, 600, 'Leg room in front')],
    rules: ['radiator-blocked', 'sofa-tv-distance', 'door-swing', 'walkway'],
    handed: 'Swap chaise side',
  },
  {
    id: 'chair-dining',
    name: 'Dining chair',
    aliases: ['chair', 'kitchen chair', 'side chair'],
    category: 'sit',
    defaultDims: { w: 450, d: 520, h: 880 },
    resizable: {},
    mount: 'floor',
    geometry: chair(450, 520, 880),
    clearance: [],
    rules: ANY,
  },
  {
    id: 'chair-desk',
    name: 'Desk chair',
    aliases: ['office chair', 'swivel chair', 'task chair'],
    category: 'sit',
    defaultDims: { w: 620, d: 620, h: 1050 },
    resizable: {},
    mount: 'floor',
    geometry: [cyl(0, 30, 0, 620, 60, 'dark'), cyl(0, 250, 0, 60, 380, 'metal'), slab(0, 440, 0, 500, 80, 480, 'fabric'), slab(0, 520, -220, 460, 530, 60, 'fabric')],
    clearance: [],
    rules: ANY,
  },
  {
    id: 'bench-seat',
    name: 'Bench seat',
    aliases: ['bench', 'banquette', 'window seat', 'storage bench', 'settle', 'built-in seat'],
    category: 'sit',
    defaultDims: { w: 1400, d: 450, h: 450 },
    resizable: { w: [600, 3000], d: [350, 650], h: [400, 500] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 1400, 400, 450, 'wood'), slab(0, 400, 0, 1400, 50, 450, 'fabric')],
    clearance: [front(450, 600, 'Leg room in front')],
    rules: ['radiator-blocked', 'door-swing'],
  },
  {
    id: 'footstool',
    name: 'Footstool',
    aliases: ['pouffe', 'ottoman', 'pouf'],
    category: 'sit',
    defaultDims: { w: 550, d: 550, h: 420 },
    resizable: { w: [400, 1000], d: [400, 800] },
    mount: 'floor',
    geometry: [cyl(0, 210, 0, 550, 420, 'fabric')],
    clearance: [],
    rules: ANY,
  },
  {
    id: 'bar-stool',
    name: 'Bar stool',
    aliases: ['stool', 'counter stool', 'high stool'],
    category: 'sit',
    defaultDims: { w: 400, d: 400, h: 750 },
    resizable: {},
    mount: 'floor',
    geometry: [cyl(0, 730, 0, 400, 40, 'wood'), cyl(0, 360, 0, 50, 700, 'metal'), cyl(0, 10, 0, 380, 20, 'metal')],
    clearance: [],
    rules: ANY,
  },
];
