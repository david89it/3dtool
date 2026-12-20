// Catalogue items: sleep.
import type { CatalogueItem } from '../../model/types';
import { cabinet, slab, sofa } from '../parts';
import { front, side, ANY, bedItem } from './helpers';


// Wall bed with a fold-down desk on its front, like the oak "home office / guest room" cabinets: panelled doors above and below, the desk
// flap open at 750 mm with a recessed back behind it, a cornice on top. Local frame: the back (against the wall) is at -d/2 = -400;
// the cabinet is 450 deep (z -400 to 50) and the desk shelf adds 350 in front of it (z 50 to 400). The cabinet is "wood" so it takes an oak
// or wall-coloured finish; the mattress is "linen" and keeps its colour.
const panelledDoor = (cx: number, bottom: number, w: number, h: number) => {
  const bar = 55; // stile and rail width, standing 14 mm proud of the carcass front (z 50)
  const z = 57;
  return [
    slab(cx, bottom, z, w, bar, 14, 'wood'),
    slab(cx, bottom + h - bar, z, w, bar, 14, 'wood'),
    slab(cx - w / 2 + bar / 2, bottom + bar, z, bar, h - 2 * bar, 14, 'wood'),
    slab(cx + w / 2 - bar / 2, bottom + bar, z, bar, h - 2 * bar, 14, 'wood'),
  ];
};
const MURPHY_DESK_FOLDED = [
  slab(0, 0, -175, 1650, 750, 450, 'wood'), // the cabinet below the desk
  slab(0, 750, -190, 1650, 350, 420, 'wood'), // the recessed back behind the open desk (30 mm back from the doors)
  slab(0, 1100, -175, 1650, 1000, 450, 'wood'), // the cabinet above it: the bed's front
  slab(0, 2100, -175, 1720, 100, 470, 'wood'), // cornice
  ...[-1, 1].flatMap((sx) => panelledDoor(sx * 410, 1130, 790, 960)), // the bed's two upper panels
  ...[-1, 1].flatMap((sx) => panelledDoor(sx * 410, 60, 790, 640)), // the two lower doors under the desk
  slab(0, 710, 225, 1560, 40, 350, 'wood'), // the desk shelf at 750 mm (top face)
  ...[-1, 1].map((sx) => slab(sx * 790, 665, 225, 16, 36, 330, 'metal')), // the stays under the shelf
  slab(0, 940, 10, 520, 6, 8, 'metal'), // a cable rail / light strip along the back of the niche
];
const MURPHY_DESK_DEPLOYED = [
  slab(0, 0, -850, 1650, 2200, 450, 'wood'), // the cabinet stays on the wall
  slab(0, 350, 225, 1650, 150, 1700, 'wood'), // the bed base
  slab(0, 500, 225, 1560, 200, 1620, 'linen'), // the mattress
  slab(0, 700, -420, 1100, 110, 380, 'linen'), // pillows
  ...[-1, 1].map((sx) => slab(sx * 780, 0, 1030, 40, 350, 40, 'metal')), // legs at the foot
];

export const SLEEP_ITEMS: CatalogueItem[] = [
  bedItem('bed-single', 'Single bed', ['single', 'kids bed', '3ft bed', 'twin bed'], 950, 2050, [800, 1100]),
  bedItem('bed-double', 'Double bed', ['double', '4ft6 bed', 'queen'], 1450, 2050, [1300, 1600]),
  bedItem('bed-king', 'King size bed', ['king', '5ft bed'], 1600, 2150, [1500, 1750]),
  bedItem('bed-superking', 'Super king bed', ['super king', '6ft bed', 'emperor'], 1900, 2150, [1800, 2100]),
  {
    id: 'bed-murphy',
    name: 'Murphy bed',
    aliases: ['wall bed', 'fold-down bed', 'fold away bed', 'pull down bed', 'hideaway bed', 'cabinet bed'],
    category: 'sleep',
    defaultDims: { w: 1550, d: 450, h: 2100 },
    resizable: { w: [1000, 1800] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 1550, 2100, 450, 'white'), slab(0, 2050, 0, 1550, 50, 460, 'wood')],
    states: {
      folded: { dims: { w: 1550, d: 450, h: 2100 }, geometry: [slab(0, 0, 0, 1550, 2100, 450, 'white'), slab(0, 2050, 0, 1550, 50, 460, 'wood')] },
      deployed: {
        dims: { w: 1550, d: 2150, h: 2100 },
        geometry: [
          slab(0, 0, -850, 1550, 2100, 450, 'white'),
          slab(0, 0, 225, 1550, 350, 1700, 'white'),
          slab(0, 350, 225, 1490, 200, 1660, 'linen'),
          slab(0, 550, -400, 1100, 110, 380, 'white'),
        ],
      },
    },
    clearance: [front(1800, 1900, 'The bed folds down here: keep it clear', 'deploy'), side('left', 0, 500, 'Space to get in once it is down')],
    rules: ['murphy-deploy', 'bed-foot', 'door-swing', 'loft-headroom'],
  },
  {
    // A real product: Wallbed King "Studio MORPHY" wall bed, horizontal (sideways)
    // fold, 135 x 190 cm mattress, black. Sizes and price are the maker's stated
    // figures (frame 2000 wide, 1385 tall, 400 out closed, 1500 out open; GBP 1299).
    id: 'bed-murphy-studio-h',
    name: 'Studio MORPHY sideways bed, black (135 x 190)',
    aliases: ['wallbed king', 'murphy bed', 'studio morphy', 'horizontal wall bed', 'sideways murphy bed', 'black wall bed'],
    category: 'sleep',
    defaultDims: { w: 2000, d: 400, h: 1385 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 2000, 1385, 400, 'dark'), slab(0, 60, 185, 1900, 1265, 30, 'dark')],
    states: {
      folded: { dims: { w: 2000, d: 400, h: 1385 }, geometry: [slab(0, 0, 0, 2000, 1385, 400, 'dark'), slab(0, 60, 185, 1900, 1265, 30, 'dark')] },
      deployed: {
        dims: { w: 2000, d: 1500, h: 1385 },
        geometry: [
          slab(0, 0, -550, 2000, 1385, 400, 'dark'),
          slab(0, 200, 200, 1960, 150, 1100, 'dark'),
          slab(0, 350, 195, 1900, 200, 1080, 'linen'),
          slab(-720, 550, 195, 380, 110, 900, 'white'),
          ...[-1, 1].map((sx) => slab(sx * 940, 0, 720, 40, 200, 40, 'dark')),
        ],
      },
    },
    clearance: [front(1100, 1700, 'The bed folds down here: keep it clear', 'deploy')],
    rules: ['murphy-deploy', 'door-swing', 'loft-headroom'],
    price: 1299,
    source: {
      kind: 'link',
      url: 'https://www.wallbedking.co.uk/en/products/beds/studio-morphy-bed?size=135x190&format=horizontal&color=black',
      sizeConfidence: 'stated',
    },
  },
  {
    // The same maker's Studio MORPHY, VERTICAL (upright) fold: the bed folds up lengthwise, so it is
    // narrow (1450) and tall (1935) when closed. The maker's stated figures for the 135 x 190 black
    // one: frame 1450 wide, 1935 tall, 400 out when closed, 2050 out when down, GBP 1299, bed base
    // 204 mm off the floor.
    id: 'bed-murphy-studio-v',
    name: 'Studio MORPHY upright bed, black (135 x 190)',
    aliases: ['wallbed king', 'murphy bed', 'studio morphy', 'vertical wall bed', 'upright murphy bed', 'black wall bed', 'morphy vertical'],
    category: 'sleep',
    defaultDims: { w: 1450, d: 400, h: 1935 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 1450, 1935, 400, 'dark'), slab(0, 60, 185, 1350, 1815, 30, 'dark')],
    states: {
      folded: { dims: { w: 1450, d: 400, h: 1935 }, geometry: [slab(0, 0, 0, 1450, 1935, 400, 'dark'), slab(0, 60, 185, 1350, 1815, 30, 'dark')] },
      deployed: {
        dims: { w: 1450, d: 2050, h: 1935 },
        geometry: [
          slab(0, 0, -825, 1450, 1935, 400, 'dark'), // the frame stays on the wall
          slab(0, 204, 75, 1400, 100, 1900, 'dark'), // the bed base, 204 mm off the floor
          slab(0, 304, 75, 1350, 200, 1880, 'linen'),
          slab(0, 504, -700, 1100, 110, 380, 'white'),
          ...[-1, 1].map((sx) => slab(sx * 650, 0, 980, 40, 204, 40, 'dark')), // legs at the foot
        ],
      },
    },
    clearance: [front(1500, 2100, 'The bed folds down here: keep it clear', 'deploy')],
    rules: ['murphy-deploy', 'door-swing', 'loft-headroom'],
    price: 1299,
    source: {
      kind: 'link',
      url: 'https://www.wallbedking.co.uk/en/products/beds/studio-morphy-bed?size=135x190&format=vertical&color=black',
      sizeConfidence: 'stated',
    },
  },
  {
    // A wall bed whose front carries a desk shelf at 750 mm that stays level as the bed comes down
    // (the classic desk-front wall bed). The sizes are a typical guess, not one maker's figures.
    id: 'bed-murphy-desk',
    name: 'Wall bed with fold-out desk (double)',
    aliases: ['murphy bed with desk', 'wall bed desk', 'desk bed', 'fold down bed with desk', 'study bed', 'guest room bed'],
    category: 'sleep',
    defaultDims: { w: 1650, d: 800, h: 2200 },
    resizable: { w: [1500, 1800] },
    mount: 'floor',
    tint: '#b98d5b', // warm oak; a finish (wall colour, teak) replaces it
    geometry: MURPHY_DESK_FOLDED,
    states: {
      folded: { dims: { w: 1650, d: 800, h: 2200 }, geometry: MURPHY_DESK_FOLDED },
      deployed: { dims: { w: 1650, d: 2150, h: 2200 }, geometry: MURPHY_DESK_DEPLOYED },
    },
    clearance: [front(1600, 1800, 'The bed folds down here: keep it clear', 'deploy'), side('left', 0, 400, 'Space to get in once it is down')],
    rules: ['murphy-deploy', 'door-swing', 'loft-headroom'],
    measureNote: 'The size is a typical guess, not a maker\'s figure. Check the real product before you plan around it.',
    source: {
      kind: 'description',
      sizeConfidence: 'guess',
      text: 'Typical double wall bed with a desk shelf on the front: about 165 cm wide and 220 cm tall; the cabinet is about 45 cm deep and the desk shelf adds about 35 cm at 75 cm high. The bed reaches about 215 cm from the wall when it is down. Real products differ: check the maker\'s sizes.',
    },
  },
  {
    id: 'bed-bunk',
    name: 'Bunk bed',
    aliases: ['bunks', 'kids bunk', 'double decker'],
    category: 'sleep',
    defaultDims: { w: 1000, d: 2000, h: 1600 },
    resizable: { w: [900, 1100] },
    mount: 'floor',
    geometry: [
      slab(0, 150, 0, 1000, 250, 2000, 'wood'),
      slab(0, 400, 0, 940, 150, 1940, 'linen'),
      slab(0, 1050, 0, 1000, 250, 2000, 'wood'),
      slab(0, 1300, 0, 940, 150, 1940, 'linen'),
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => slab((sx * 950) / 2, 0, (sz * 1950) / 2, 50, 1600, 50, 'wood'))),
    ],
    clearance: [side('right', 600, 700, 'Space to climb in'), front(600, 800, 'Space at the end')],
    rules: ['bed-foot', 'window-obstruction', 'door-swing', 'loft-headroom'],
  },
  {
    id: 'sofa-bed',
    name: 'Sofa bed',
    aliases: ['sofabed', 'pull-out bed', 'futon', 'guest bed'],
    category: 'sleep',
    defaultDims: { w: 2000, d: 950, h: 850 },
    resizable: { w: [1600, 2200] },
    mount: 'floor',
    geometry: sofa(2000, 950),
    states: {
      sofa: { dims: { w: 2000, d: 950, h: 850 }, geometry: sofa(2000, 950) },
      bed: {
        dims: { w: 2000, d: 2150, h: 850 },
        geometry: [...sofa(2000, 950).map((p) => ({ ...p, pos: [p.pos[0], p.pos[1], p.pos[2] - 600] as [number, number, number] })), slab(0, 0, 450, 1600, 450, 1250, 'linen')],
      },
    },
    clearance: [front(1300, 1400, 'Pulls out into a bed here', 'deploy')],
    rules: ['murphy-deploy', 'radiator-blocked', 'sofa-tv-distance', 'door-swing'],
  },
  {
    id: 'cot',
    name: 'Cot',
    aliases: ['crib', 'baby bed', 'cot bed'],
    category: 'sleep',
    defaultDims: { w: 740, d: 1340, h: 900 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 740, 900, 1340, 'white'), slab(0, 350, 0, 660, 120, 1260, 'linen')],
    clearance: [side('left', 500, 600, 'Space to reach in')],
    rules: ANY,
  },
  {
    id: 'bedside-table',
    name: 'Bedside table',
    aliases: ['nightstand', 'bedside cabinet', 'night table'],
    category: 'storage',
    defaultDims: { w: 450, d: 400, h: 550 },
    resizable: { w: [300, 600], d: [300, 500], h: [400, 700] },
    mount: 'floor',
    geometry: cabinet(450, 400, 550, 'wood', 60),
    clearance: [],
    rules: ANY,
  },
];
