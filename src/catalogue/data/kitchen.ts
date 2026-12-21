// Catalogue items: kitchen.
import type { CatalogueItem } from '../../model/types';
import { cabinet, kitchenBase, slab } from '../parts';
import { front, around, TALL, kitchenItem } from './helpers';

// The larder with a fold-down table (see 'larder-fold-table'). Local x across (left bay -600..150, tall door 150..600),
// z front (+) to back (-), y up. `dz` moves the cupboard back when the table is down.
const larderBody = (dz: number, flapUp: boolean) => [
  slab(0, 0, dz - 210, 1200, 2400, 30, 'joinery'), // back
  slab(-585, 0, dz, 30, 2400, 450, 'joinery'), // left side
  slab(585, 0, dz, 30, 2400, 450, 'joinery'), // right side
  slab(150, 0, dz, 30, 2400, 450, 'joinery'), // divider
  slab(375, 0, dz + 210, 420, 2400, 30, 'joinery'), // tall larder door
  slab(-225, 0, dz, 720, 560, 450, 'joinery'), // low cubbies
  slab(-225, 1900, dz, 720, 500, 450, 'joinery'), // top cupboards
  slab(-225, 560, dz - 185, 720, 1340, 12, 'oak'), // oak lining
  slab(-225, 1350, dz, 720, 25, 420, 'oak'), // shelf
  slab(-225, 1640, dz, 720, 25, 420, 'oak'), // shelf
  ...(flapUp ? [slab(-225, 880, dz + 212, 720, 1000, 30, 'joinery')] : []), // the flap, folded up over the bay
];
const LARDER_FOLDED = larderBody(0, true);
const LARDER_OPEN = [
  ...larderBody(-500, false),
  slab(-225, 830, 225, 720, 30, 1000, 'oak'), // the table top, down
  slab(-225, 0, 690, 60, 830, 60, 'oak'), // its leg
];

// Oak shelves fixed to a wall (or a chimney breast) with a table that folds flat against the wall below them: no cupboard.
// Folded: three 25 cm deep shelves at 1.2, 1.5 and 1.8 m, the 70 cm leaf hanging flat from its hinge at 75 cm.
// Down: the leaf is a 1.2 x 0.7 m table at 75 cm on two folding brackets.
const WALL_SHELVES = (back: number) => [1200, 1500, 1800].map((y) => slab(0, y, back + 125, 1200, 25, 250, 'oak'));
const WALL_TABLE_FOLDED = [...WALL_SHELVES(-125), slab(0, 50, -110, 1200, 700, 30, 'oak')];
const WALL_TABLE_DOWN = [
  ...WALL_SHELVES(-350),
  slab(0, 720, 0, 1200, 30, 700, 'oak'),
  slab(-480, 520, -230, 25, 200, 220, 'metal'),
  slab(480, 520, -230, 25, 200, 220, 'metal'),
];

export const KITCHEN_ITEMS: CatalogueItem[] = [
  kitchenItem('kitchen-base-600', 'Kitchen base unit 60 cm', ['base cabinet', 'base unit', 'kitchen cupboard', 'worktop'], 600),
  kitchenItem('kitchen-base-1000', 'Kitchen base unit 100 cm', ['base cabinet', 'double base unit', 'worktop', 'drawer unit'], 1000),
  {
    ...kitchenItem('kitchen-base-corner', 'Kitchen corner base unit', ['corner unit', 'l corner', 'carousel'], 1000),
    defaultDims: { w: 1000, d: 1000, h: 910 },
    resizable: {},
    geometry: [...kitchenBase(1000).map((p) => ({ ...p, pos: [p.pos[0], p.pos[1], p.pos[2] - 200] as [number, number, number] })), slab(200, 0, 300, 600, 870, 400, 'cabinet'), slab(200, 870, 300, 600, 40, 400, 'worktop')],
  },
  {
    id: 'kitchen-wall',
    name: 'Kitchen wall unit',
    aliases: ['wall cabinet', 'wall cupboard', 'overhead cupboard', 'upper cabinet'],
    category: 'kitchen',
    defaultDims: { w: 600, d: 350, h: 2200 },
    resizable: { w: [300, 1200] },
    mount: 'wall',
    geometry: [slab(0, 1480, 0, 600, 720, 350, 'cabinet')],
    clearance: [],
    rules: [],
  },
  {
    id: 'kitchen-tall',
    name: 'Kitchen tall unit',
    aliases: ['tall cabinet', 'larder unit', 'oven housing', 'pantry'],
    category: 'kitchen',
    defaultDims: { w: 600, d: 600, h: 2200 },
    resizable: { w: [300, 900] },
    mount: 'floor',
    geometry: cabinet(600, 600, 2200, 'cabinet', 150),
    clearance: [front(900, 1200, 'Room to open the door', 'doorSwing')],
    rules: ['kitchen-aisle', ...TALL],
  },
  kitchenItem('kitchen-sink', 'Sink unit', ['sink', 'kitchen sink', 'belfast sink', 'washing up'], 1000, kitchenBase(1000, [slab(-150, 830, 20, 500, 80, 420, 'metal'), slab(-150, 910, -260, 40, 250, 40, 'metal')]), ['kitchen-sink-hob', 'kitchen-triangle']),
  kitchenItem('kitchen-hob', 'Hob unit', ['hob', 'cooktop', 'induction', 'gas hob', 'stove top', 'cooker'], 600, kitchenBase(600, [slab(0, 910, 0, 580, 8, 520, 'dark')]), ['kitchen-worktop-landing', 'kitchen-sink-hob', 'kitchen-triangle']),
  kitchenItem('kitchen-oven', 'Cooker (freestanding)', ['oven', 'range', 'range cooker', 'stove', 'cooker'], 600, [slab(0, 0, 0, 600, 900, 600, 'metal'), slab(0, 900, 0, 600, 8, 600, 'dark'), slab(0, 200, 300, 500, 450, 10, 'glass')], ['kitchen-worktop-landing', 'kitchen-sink-hob', 'kitchen-triangle'], [front(900, 1200, 'Room to open the oven door and bend down', 'doorSwing')]),
  {
    id: 'fridge-freezer',
    name: 'Fridge-freezer',
    aliases: ['fridge', 'freezer', 'refrigerator'],
    category: 'kitchen',
    defaultDims: { w: 600, d: 650, h: 1850 },
    resizable: { w: [550, 700] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 600, 1850, 650, 'metal'), slab(0, 1150, 330, 560, 6, 10, 'dark')],
    clearance: [front(900, 1200, 'Room to open the door wide', 'doorSwing')],
    rules: ['kitchen-triangle', 'kitchen-aisle', ...TALL],
  },
  {
    id: 'fridge-american',
    name: 'American fridge-freezer',
    aliases: ['american fridge', 'side by side fridge', 'double door fridge', 'fridge'],
    category: 'kitchen',
    defaultDims: { w: 910, d: 720, h: 1780 },
    resizable: {},
    mount: 'floor',
    geometry: [slab(0, 0, 0, 910, 1780, 720, 'metal'), slab(0, 0, 362, 6, 1780, 6, 'dark')],
    clearance: [front(900, 1200, 'Room to open the doors', 'doorSwing')],
    rules: ['kitchen-triangle', 'kitchen-aisle', ...TALL],
  },
  {
    id: 'dishwasher',
    name: 'Dishwasher',
    aliases: ['dish washer', 'integrated dishwasher'],
    category: 'kitchen',
    defaultDims: { w: 600, d: 600, h: 910 },
    resizable: { w: [450, 600] },
    mount: 'floor',
    geometry: kitchenBase(600, [slab(0, 150, 302, 590, 700, 6, 'metal')]),
    clearance: [front(900, 1200, 'The door drops down and you stand beside it', 'drawerPull')],
    rules: ['drawer-pull', 'kitchen-aisle', 'door-swing'],
  },
  {
    id: 'kitchen-island',
    name: 'Kitchen island',
    aliases: ['island', 'island unit', 'centre island'],
    category: 'kitchen',
    defaultDims: { w: 1800, d: 900, h: 910 },
    resizable: { w: [1000, 3000], d: [600, 1200] },
    mount: 'floor',
    geometry: [slab(0, 0, 0, 1800, 870, 900, 'cabinet'), slab(0, 870, 0, 1900, 40, 1000, 'worktop')],
    clearance: [around(900, 1200, 'Walkway all round the island')],
    rules: ['kitchen-aisle', 'walkway', 'door-swing'],
  },
  {
    // From the owners' reference picture (a painted larder with an oak-lined bay): a tall cupboard, 1.2 m wide and
    // 45 cm deep, to ceiling height. Left bay 75 cm: cupboards on top, two oak shelves, a flap that folds down into a
    // 1.0 m oak breakfast table on one leg at worktop height (86 cm), low cubbies below. Right: a tall larder door.
    // Sizes are a sensible guess from the picture (no maker), so they are typical, not stated.
    id: 'larder-fold-table',
    name: 'Larder cupboard with fold-down table',
    aliases: ['fold down table', 'fold-down table', 'drop down table', 'flap table', 'wall table', 'murphy table', 'larder', 'pantry cupboard', 'breakfast table', 'kitchen dresser'],
    category: 'kitchen',
    defaultDims: { w: 1200, d: 450, h: 2400 },
    resizable: {},
    mount: 'floor',
    // Pale sage paint like the picture (the oak shelves, lining and table keep their oak); change it with Colour.
    tint: '#c5ccbd',
    geometry: LARDER_FOLDED,
    states: {
      folded: { dims: { w: 1200, d: 450, h: 2400 }, geometry: LARDER_FOLDED },
      deployed: { dims: { w: 1200, d: 1450, h: 2400 }, geometry: LARDER_OPEN },
    },
    clearance: [front(1000, 1600, 'The table folds down here, with room for stools: keep it clear', 'deploy')],
    rules: ['door-swing', 'walkway'],
  },
  {
    // The owners' variant of the larder picture: no cupboard, just oak shelves on the wall and the fold-down table under them.
    id: 'wall-fold-table-shelves',
    name: 'Wall shelves with fold-down table',
    aliases: ['fold down table', 'fold-down table', 'drop leaf table', 'wall table', 'flap table', 'wall mounted table', 'floating shelves', 'breakfast table'],
    category: 'kitchen',
    defaultDims: { w: 1200, d: 250, h: 1850 },
    resizable: { w: [800, 1600] },
    mount: 'floor',
    geometry: WALL_TABLE_FOLDED,
    states: {
      folded: { dims: { w: 1200, d: 250, h: 1850 }, geometry: WALL_TABLE_FOLDED },
      deployed: { dims: { w: 1200, d: 700, h: 1850 }, geometry: WALL_TABLE_DOWN },
    },
    clearance: [front(700, 900, 'The table folds down here, with room for stools: keep it clear', 'deploy')],
    rules: ['door-swing', 'walkway'],
  },
  {
    // The owners' pick (Cotswold Co, Inglesham). Overall 140 x 70 x 90 cm as given by the owner from the maker's page.
    // Drawn simply: a whitewash oak cupboard body, set back so the top overhangs about 14 cm at the back for stools,
    // under a whitewash oak top. The exact cupboard and shelf layout was not readable from the page.
    id: 'island-inglesham',
    name: 'Inglesham breakfast bar island, whitewash oak (Cotswold Co)',
    aliases: ['inglesham', 'breakfast bar island', 'cotswold co island', 'whitewash oak island', 'island', 'breakfast bar'],
    category: 'kitchen',
    defaultDims: { w: 1400, d: 700, h: 900 },
    resizable: {},
    mount: 'floor',
    tint: '#e4d9c6',
    geometry: [
      slab(0, 0, 70, 1340, 860, 560, 'wood'),
      slab(0, 860, 0, 1400, 40, 700, 'wood'),
    ],
    clearance: [around(900, 1200, 'Walkway all round the island')],
    rules: ['kitchen-aisle', 'walkway', 'door-swing'],
    source: {
      kind: 'link',
      url: 'https://www.cotswoldco.com/kitchen-furniture/kitchen-islands/inglesham-whitewash-oak-breakfast-bar-island/',
      text: 'Inglesham whitewash oak breakfast bar island: H 90 x W 140 x D 70 cm',
      sizeConfidence: 'stated',
    },
  },
  {
    id: 'kitchen-peninsula',
    name: 'Kitchen peninsula',
    aliases: ['peninsula', 'breakfast peninsula', 'g-shaped kitchen'],
    category: 'kitchen',
    defaultDims: { w: 1500, d: 900, h: 910 },
    resizable: { w: [900, 2400], d: [600, 1200] },
    mount: 'floor',
    geometry: [slab(0, 0, -50, 1500, 870, 800, 'cabinet'), slab(0, 870, 0, 1500, 40, 900, 'worktop')],
    clearance: [front(900, 1200, 'Walkway past the peninsula')],
    rules: ['kitchen-aisle', 'walkway', 'door-swing'],
  },
  {
    id: 'breakfast-bar',
    name: 'Breakfast bar',
    aliases: ['bar', 'kitchen bar', 'counter', 'high table'],
    category: 'kitchen',
    defaultDims: { w: 1200, d: 450, h: 1050 },
    resizable: { w: [800, 2400], d: [300, 600] },
    mount: 'floor',
    geometry: [slab(0, 1010, 0, 1200, 40, 450, 'worktop'), slab(-500, 0, -150, 60, 1010, 60, 'metal'), slab(500, 0, -150, 60, 1010, 60, 'metal')],
    clearance: [front(700, 900, 'Room for stools and to get past them')],
    rules: ['walkway', 'door-swing'],
  },
];
