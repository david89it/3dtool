// Catalogue items: storage.
import type { CatalogueItem } from '../../model/types';
import { buildModules, buildSurround } from '../builders';
import { cabinet, slab } from '../parts';
import { front, TALL } from './helpers';

export const STORAGE_ITEMS: CatalogueItem[] = [
  {
    id: 'wardrobe-hinged',
    name: 'Wardrobe (hinged doors)',
    aliases: ['wardrobe', 'closet', 'armoire', 'clothes cupboard', 'double wardrobe'],
    category: 'storage',
    defaultDims: { w: 1000, d: 600, h: 2000 },
    resizable: { w: [500, 3000], d: [500, 650], h: [1600, 2600] },
    mount: 'floor',
    geometry: cabinet(1000, 600, 2000, 'white'),
    clearance: [front(500, 700, 'Room to open the doors and stand in front', 'doorSwing')],
    rules: ['wardrobe-hinged-front', ...TALL],
  },
  {
    id: 'wardrobe-sliding',
    name: 'Wardrobe (sliding doors)',
    aliases: ['sliding wardrobe', 'fitted wardrobe', 'built-in wardrobe', 'closet'],
    category: 'storage',
    defaultDims: { w: 1800, d: 650, h: 2200 },
    resizable: { w: [1000, 3600], d: [600, 700], h: [1800, 2600] },
    mount: 'floor',
    geometry: [...cabinet(1800, 650, 2200, 'white'), slab(0, 100, 320, 1800, 2080, 20, 'mirror')],
    clearance: [front(600, 750, 'Room to stand in front and reach in')],
    rules: ['wardrobe-sliding-front', ...TALL],
  },
  {
    id: 'cupboard-eaves',
    name: 'Eaves cupboard',
    aliases: ['eaves storage', 'loft cupboard', 'under eaves', 'knee wall storage'],
    category: 'storage',
    defaultDims: { w: 1200, d: 600, h: 1000 },
    resizable: { w: [500, 3000], d: [400, 900], h: [600, 1400] },
    mount: 'floor',
    geometry: cabinet(1200, 600, 1000, 'white'),
    clearance: [front(500, 700, 'Room to open the doors', 'doorSwing')],
    rules: ['wardrobe-hinged-front', 'loft-headroom', 'door-swing'],
  },
  {
    id: 'shelving-alcove',
    name: 'Alcove shelving',
    aliases: ['alcove shelves', 'built-in shelves', 'bookshelves', 'floating shelves', 'chimney alcove'],
    category: 'storage',
    defaultDims: { w: 900, d: 300, h: 2000 },
    resizable: { w: [500, 1500], d: [200, 450], h: [600, 2600] },
    mount: 'wall',
    geometry: [0, 1, 2, 3, 4, 5].map((i) => slab(0, 300 + i * 340, 0, 900, 30, 300, 'wood')),
    clearance: [],
    rules: ['window-obstruction', 'door-swing'],
  },
  {
    id: 'cupboard-alcove',
    name: 'Alcove cupboard with shelves',
    aliases: ['alcove unit', 'alcove cupboard', 'media cupboard', 'built-in cupboard'],
    category: 'storage',
    defaultDims: { w: 900, d: 400, h: 2000 },
    resizable: { w: [500, 1500], d: [300, 500], h: [800, 2600] },
    mount: 'floor',
    geometry: [...cabinet(900, 400, 850, 'white'), ...[0, 1, 2].map((i) => slab(0, 1150 + i * 350, -50, 900, 30, 300, 'wood'))],
    clearance: [front(500, 700, 'Room to open the doors', 'doorSwing')],
    rules: ['wardrobe-hinged-front', 'door-swing'],
  },
  {
    id: 'drawers-chest',
    name: 'Chest of drawers',
    aliases: ['drawers', 'dresser', 'commode', 'chest'],
    category: 'storage',
    defaultDims: { w: 900, d: 450, h: 800 },
    resizable: { w: [500, 1600], d: [350, 550], h: [600, 1300] },
    mount: 'floor',
    geometry: cabinet(900, 450, 800, 'wood', 60),
    clearance: [front(700, 800, 'Room to pull the drawers out and stand', 'drawerPull')],
    rules: ['drawer-pull', 'door-swing'],
  },
  {
    // A low bench of two wide drawers with fluted fronts (14 mm slats), under an open hanging rail: the "rail over a drawer bench" wardrobe.
    id: 'drawer-bench',
    name: 'Low drawer bench (fluted fronts)',
    aliases: ['drawer bench', 'low drawers', 'bench with drawers', 'fluted bench', 'storage bench', 'under-rail bench'],
    category: 'storage',
    defaultDims: { w: 1100, d: 450, h: 450 },
    resizable: { w: [700, 1800] },
    mount: 'floor',
    geometry: [
      slab(0, 0, -20, 1040, 60, 370, 'dark'), // recessed plinth
      slab(0, 60, 0, 1100, 350, 450, 'white'), // the carcass
      ...Array.from({ length: 29 }, (_, i) => slab(-504 + i * 36, 80, 228, 14, 310, 12, 'white')), // fluted drawer fronts
      slab(0, 70, 232, 6, 330, 8, 'dark'), // the gap between the two drawers
      slab(0, 410, 5, 1120, 40, 460, 'white'), // the top, a little proud of the front
    ],
    clearance: [front(700, 800, 'Room to pull the drawers out and stand', 'drawerPull')],
    rules: ['drawer-pull', 'door-swing'],
  },
  {
    // An open hanging rail on two wall arms, 300 mm out from the wall, with a shelf above it and a row of short-hang clothes (shirts, jackets: they stay above 0.9 m so the bench below is not a wall of cloth). The footprint is the
    // 600 mm that hanging needs; it can stand over a low bench.
    id: 'hanging-rail',
    name: 'Open hanging rail with shelf',
    aliases: ['clothes rail', 'hanging rail', 'open wardrobe', 'garment rail', 'rail and shelf', 'capsule wardrobe'],
    category: 'storage',
    defaultDims: { w: 1000, d: 600, h: 2050 },
    resizable: { w: [600, 1600] },
    mount: 'wall',
    geometry: [
      slab(0, 1760, 0, 1000, 24, 24, 'dark'), // the rail, black
      ...[-1, 1].map((sx) => slab(sx * 480, 1760, -150, 24, 24, 300, 'dark')), // arms to the wall
      ...[-1, 1].map((sx) => slab(sx * 480, 1700, -296, 60, 130, 8, 'dark')), // wall plates
      slab(0, 2000, -100, 1000, 30, 400, 'white'), // the shelf above
      ...['linen', 'oatmeal', 'rug', 'linen', 'stonegrey', 'oatmeal', 'linen', 'shade', 'rug', 'oatmeal'].map((t, i) =>
        slab(-405 + i * 90, 1710 - [790, 800, 700, 760, 620, 800, 790, 700, 770, 650][i], 0, 55, [790, 800, 700, 760, 620, 800, 790, 700, 770, 650][i], 380, t)),
    ],
    clearance: [front(600, 800, 'Room to stand and choose clothes')],
    rules: [],
  },
  {
    // A linen curtain on a ceiling track, drawn open (gathered at one end), to hide an open rail wardrobe. It hangs from the ceiling, so it is not a floor obstacle.
    id: 'curtain-linen-track',
    name: 'Linen curtain on a ceiling track',
    aliases: ['curtain track', 'wardrobe curtain', 'linen curtain'],
    category: 'storage',
    defaultDims: { w: 1300, d: 100, h: 2500 },
    resizable: { w: [600, 3000] },
    mount: 'ceiling',
    geometry: [
      slab(0, 2470, 0, 1300, 16, 16, 'metal'),
      ...Array.from({ length: 9 }, (_, i) => slab(400 + i * 28, 100, ((i % 2) - 0.5) * 30, 34, 2360, 56, 'linen')),
    ],
    clearance: [],
    rules: [],
  },
  {
    // The front of a built-in cupboard under a stair: a pair of flush leaves with inset panels, the east one with a raked (stepped) panel top that follows
    // the stair. It stands in front of the wall opening; the real doors are made by a joiner.
    id: 'understairs-doors',
    name: 'Panelled under-stair doors',
    aliases: ['stair cupboard doors', 'under stairs doors', 'panelled doors', 'understairs storage front'],
    category: 'storage',
    defaultDims: { w: 673, d: 40, h: 1800 },
    resizable: { w: [500, 1400] },
    mount: 'floor',
    geometry: (() => {
      const w = 673;
      const half = w / 2;
      const out = [
        slab(0, 0, -10, w, 1800, 20, 'white'), // the flush face
        slab(0, 0, 8, w, 110, 14, 'white'), // skirting
        slab(0, 120, 4, 5, 1600, 8, 'dark'), // the gap between the two leaves
        slab(-30, 980, 12, 18, 18, 16, 'metal'), // knobs
        slab(30, 980, 12, 18, 18, 16, 'metal'),
      ];
      // West leaf: a plain rectangular panel (inset frame 24 mm wide, 10 mm proud).
      const wl = -half + 60;
      const wr = -30;
      out.push(slab((wl + wr) / 2, 150, 9, wr - wl, 24, 10, 'white'), slab((wl + wr) / 2, 1620, 9, wr - wl, 24, 10, 'white'));
      out.push(slab(wl + 12, 150, 9, 24, 1494, 10, 'white'), slab(wr - 12, 150, 9, 24, 1494, 10, 'white'));
      // East leaf: the panel top follows the stair, a stepped line from 1620 down to 1000.
      const el = 30;
      const er = half - 60;
      const n = 8;
      const step = (er - el) / n;
      out.push(slab((el + er) / 2, 150, 9, er - el, 24, 10, 'white'), slab(el + 12, 150, 9, 24, 1494, 10, 'white'));
      out.push(slab(er - 12, 150, 9, 24, 1000 - 150, 10, 'white'));
      for (let i = 0; i < n; i++) {
        const top = 1644 - (i * (1644 - 1024)) / (n - 1);
        out.push(slab(el + step * (i + 0.5), top - 24 - (620 / (n - 1)), 9, step + 1, 24 + 620 / (n - 1), 10, 'white'));
      }
      return out;
    })(),
    clearance: [front(700, 900, 'Room to open the doors and reach in')],
    rules: [],
  },
  {
    id: 'drawers-tallboy',
    name: 'Tallboy',
    aliases: ['tall chest', 'tall drawers', 'lingerie chest'],
    category: 'storage',
    defaultDims: { w: 600, d: 450, h: 1250 },
    resizable: { w: [450, 900] },
    mount: 'floor',
    geometry: cabinet(600, 450, 1250, 'wood', 60),
    clearance: [front(700, 800, 'Room to pull the drawers out and stand', 'drawerPull')],
    rules: ['drawer-pull', ...TALL],
  },
  {
    id: 'bookcase',
    name: 'Bookcase',
    aliases: ['bookshelf', 'shelving unit', 'shelves', 'etagere'],
    category: 'storage',
    defaultDims: { w: 800, d: 300, h: 1800 },
    resizable: { w: [400, 2000], h: [800, 2400] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 800, 1800, 300, 'wood')],
    clearance: [front(500, 700, 'Room to stand and reach')],
    rules: TALL,
  },
  {
    id: 'bookcase-surround',
    name: 'Bookcase surround (frames an opening)',
    aliases: ['library', 'library wall', 'bookcase around door', 'built-in bookcase', 'opening surround', 'shelving surround', 'alcove library', 'bookshelves'],
    category: 'storage',
    defaultDims: { w: 2400, d: 350, h: 2700 },
    resizable: { w: [1500, 6000], d: [250, 500], h: [2200, 3500] },
    mount: 'wall',
    builder: 'opening-surround',
    geometry: buildSurround({ params: { gapW: 1200, gapH: 2100 } }, { w: 2400, d: 350, h: 2700 }),
    clearance: [front(500, 700, 'Room to stand and reach the shelves')],
    rules: ['door-swing', 'loft-headroom'],
  },
  {
    id: 'shoe-cabinet',
    name: 'Shoe cabinet',
    aliases: ['shoe storage', 'shoe rack', 'tipping shoe cabinet', 'hall storage'],
    category: 'storage',
    defaultDims: { w: 800, d: 250, h: 1000 },
    resizable: { w: [500, 1200], h: [500, 1300] },
    mount: 'floor',
    geometry: cabinet(800, 250, 1000, 'white', 40),
    clearance: [front(500, 600, 'Room for the tilting doors', 'drawerPull')],
    rules: ['drawer-pull', 'door-swing'],
  },
  {
    id: 'modular-storage',
    name: 'Modular storage (USM Haller style)',
    aliases: ['usm', 'usm haller', 'haller', 'modular shelf', 'modular storage', 'cube storage', 'metal storage', 'modules'],
    category: 'storage',
    defaultDims: { w: 750, d: 370, h: 780 },
    resizable: {},
    mount: 'floor',
    builder: 'modules',
    geometry: buildModules({}, { w: 750, d: 370, h: 780 }),
    clearance: [front(450, 600, 'Room to open the doors and drop-down fronts', 'doorSwing')],
    rules: ['door-swing'],
  },
  {
    id: 'sideboard',
    name: 'Sideboard',
    aliases: ['buffet', 'credenza', 'dresser', 'low cabinet'],
    category: 'storage',
    defaultDims: { w: 1600, d: 450, h: 750 },
    resizable: { w: [1000, 2200] },
    mount: 'floor',
    geometry: cabinet(1600, 450, 750, 'wood', 120),
    clearance: [front(500, 700, 'Room to open the doors', 'doorSwing')],
    rules: ['wardrobe-hinged-front', 'door-swing'],
  },
  {
    id: 'tv-unit',
    name: 'TV unit with TV',
    aliases: ['tv', 'television', 'media unit', 'tv stand', 'entertainment unit', 'telly'],
    category: 'storage',
    defaultDims: { w: 1600, d: 400, h: 1200 },
    resizable: { w: [1000, 2200] },
    mount: 'floor',
    geometry: [...cabinet(1600, 400, 450, 'wood', 60), slab(0, 450, -100, 1230, 720, 60, 'screen'), slab(0, 450, -100, 300, 30, 220, 'dark')],
    clearance: [],
    rules: ['door-swing'],
  },
  {
    id: 'coat-rack',
    name: 'Coat and hall storage',
    aliases: ['coat hooks', 'coat stand', 'hallway unit', 'hall tree'],
    category: 'storage',
    defaultDims: { w: 900, d: 350, h: 1800 },
    resizable: { w: [500, 1500] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 900, 450, 350, 'wood'), slab(0, 450, -150, 900, 1350, 50, 'wood')],
    clearance: [front(600, 800, 'Room to take a coat off')],
    rules: ['door-swing', 'walkway'],
  },
];
