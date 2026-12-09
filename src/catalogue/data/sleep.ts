// Catalogue items: sleep.
import type { CatalogueItem } from '../../model/types';
import { cabinet, slab, sofa } from '../parts';
import { front, side, ANY, bedItem } from './helpers';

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
