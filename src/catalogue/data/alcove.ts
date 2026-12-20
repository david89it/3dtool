// Catalogue items: fitted alcove joinery (base cupboards with a worktop, open shelves above) and the coffee kit that stands on it.
// The units follow the reference picture: painted in the wall colour, shaker doors below with the top at 900 mm, open shelves above to the
// ceiling. A chimney breast is only 320 mm deep, so the base is 450 deep (130 mm proud of the breast) and the shelves are 300 deep.
// The three versions differ only in what stands on the shelves: books, cups and jars, or bottles and glasses.
import type { CatalogueItem, PrimitivePart } from '../../model/types';
import { slab } from '../parts';
import { front } from './helpers';

const W = 900;
const D = 450;
const H = 2600;
const TOP = 900;
const BACK = -D / 2; // the wall
/** Shelf undersides from the worktop up: five bays, the lowest the tallest (bottles, a lamp). */
const SHELVES = [1300, 1600, 1900, 2200, 2480];

const BOOK_TOKENS = ['linen', 'oatmeal', 'stonegrey', 'rug', 'shade', 'green', 'art', 'wood', 'dark', 'worktop'];

/** A row of books standing on `bottom`, `n` of them across `w`, a little different in height and width so it reads as books. */
function books(bottom: number, w: number, n: number, seed: number, maxH = 250): PrimitivePart[] {
  const out: PrimitivePart[] = [];
  const pitch = (w - 40) / n;
  for (let i = 0; i < n; i++) {
    const r = ((i * 7 + seed * 5) % 9) / 9;
    const h = maxH - 60 + Math.round(r * 60);
    out.push(slab(-w / 2 + 20 + pitch * (i + 0.5), bottom, BACK + 130, pitch - 4, h, 200, BOOK_TOKENS[(i * 3 + seed) % BOOK_TOKENS.length]));
  }
  return out;
}

/** What stands on one shelf. */
type Fill = 'books' | 'cups' | 'bottles' | 'empty';

function fillShelf(kind: Fill, bottom: number, seed: number): PrimitivePart[] {
  switch (kind) {
    case 'books':
      return books(bottom, W - 80, 15, seed);
    case 'cups': {
      // Mugs and cups in two groups, and a couple of jars.
      const out: PrimitivePart[] = [];
      for (let i = 0; i < 8; i++) out.push(slab(-340 + i * 52, bottom, BACK + 110, 44, 70, 44, 'ceramic'));
      for (let i = 0; i < 4; i++) out.push(slab(30 + i * 90, bottom, BACK + 100, 70, 120 + (i % 2) * 30, 70, i % 2 ? 'glass' : 'wood'));
      return out;
    }
    case 'bottles': {
      const out: PrimitivePart[] = [];
      for (let i = 0; i < 9; i++) out.push(slab(-370 + i * 78, bottom, BACK + 110, 62, 280 - (i % 3) * 20, 62, ['green', 'glass', 'wood', 'dark'][i % 4]));
      return out;
    }
    default:
      return [];
  }
}

function alcoveUnit(fills: Fill[]): PrimitivePart[] {
  const t = 24; // shelf thickness
  const parts: PrimitivePart[] = [
    slab(0, 0, BACK + 190, W - 80, 100, D - 160, 'dark'), // recessed plinth
    slab(0, 100, 0, W, TOP - 140, D, 'white'), // the base carcass
    slab(0, TOP - 40, 5, W + 10, 40, D + 10, 'white'), // the worktop top at 900
    // Two shaker doors: stiles and rails 14 mm proud.
    ...[-1, 1].flatMap((sx) => {
      const cx = (sx * W) / 4;
      const dw = W / 2 - 30;
      const z = D / 2 + 7;
      return [
        slab(cx, 130, z, dw, 55, 14, 'white'),
        slab(cx, TOP - 40 - 85, z, dw, 55, 14, 'white'),
        slab(cx - dw / 2 + 27, 185, z, 55, TOP - 40 - 85 - 185, 14, 'white'),
        slab(cx + dw / 2 - 27, 185, z, 55, TOP - 40 - 85 - 185, 14, 'white'),
        slab(cx + sx * -dw / 2 + sx * -5, 560, z + 6, 16, 16, 16, 'metal'),
      ];
    }),
    // Open shelves above: two uprights (the sides of the alcove) and a shelf at each height, 300 deep.
    ...[-1, 1].map((sx) => slab((sx * (W - t)) / 2, TOP, BACK + 150, t, H - TOP, 300, 'white')),
    ...SHELVES.map((y) => slab(0, y, BACK + 150, W - 2 * t, t, 300, 'white')),
  ];
  // The bays between the shelves: the lowest bay is the one right above the worktop (kept clear for machines and lamps), the rest take `fills`.
  fills.forEach((f, i) => parts.push(...fillShelf(f, SHELVES[i] + t, i + 1)));
  return parts;
}

const UNIT_BASE: Pick<CatalogueItem, 'category' | 'defaultDims' | 'resizable' | 'mount' | 'clearance' | 'rules'> = {
  category: 'storage',
  defaultDims: { w: W, d: D, h: H },
  resizable: { w: [500, 1500] },
  mount: 'floor',
  clearance: [front(700, 900, 'Room to open the doors and stand at the worktop', 'doorSwing')],
  rules: ['door-swing'],
};

export const ALCOVE_ITEMS: CatalogueItem[] = [
  {
    ...UNIT_BASE,
    id: 'alcove-unit-books',
    name: 'Fitted alcove unit: cupboards and bookshelves',
    aliases: ['alcove joinery', 'fitted alcove unit', 'alcove bookcase', 'cupboards and shelves', 'built-in bookcase', 'alcove shelving with cupboards'],
    geometry: alcoveUnit(['books', 'books', 'books', 'books', 'books']),
    measureNote: 'Built to fit an alcove: base cupboards 450 deep (130 mm proud of a 320 mm breast), open shelves 300 deep, top of the cupboards at 900. Set the width to the alcove.',
  },
  {
    ...UNIT_BASE,
    id: 'alcove-unit-coffee',
    name: 'Fitted alcove unit: coffee bar',
    aliases: ['coffee bar', 'coffee alcove', 'coffee corner', 'espresso bar'],
    geometry: alcoveUnit(['cups', 'cups', 'books', 'books', 'books']),
    measureNote: 'The coffee bar: cupboards below, cups and jars on the lowest shelves. It needs a socket, ideally a fused spur, and wants to be near the kitchen water.',
  },
  {
    ...UNIT_BASE,
    id: 'alcove-unit-drinks',
    name: 'Fitted alcove unit: drinks bar',
    aliases: ['drinks bar', 'drinks cabinet', 'bar alcove', 'bottles and glasses'],
    geometry: alcoveUnit(['bottles', 'cups', 'bottles', 'books', 'books']),
    measureNote: 'The drinks bar: bottles and glasses on the shelves, bottles and a bucket in the cupboards below.',
  },
  {
    id: 'espresso-gaggia-e24',
    name: 'Gaggia E24 espresso machine',
    aliases: ['gaggia', 'gaggia e24', 'espresso machine', 'coffee machine'],
    category: 'kitchen',
    defaultDims: { w: 240, d: 330, h: 380 },
    resizable: {},
    mount: 'floor',
    geometry: [
      slab(0, 0, 0, 240, 40, 330, 'dark'), // drip tray
      slab(0, 40, -20, 240, 300, 290, 'metal'), // the body
      slab(0, 340, -20, 240, 40, 290, 'metal'), // the cup warmer top
      slab(0, 170, 130, 70, 70, 80, 'dark'), // the group head
      slab(0, 190, 130, 14, 20, 120, 'dark'), // the portafilter handle
      slab(80, 220, 145, 40, 40, 8, 'dark'), // the controls
    ],
    clearance: [front(300, 500, 'Room to pull a shot and to lift the water tank out')],
    rules: [],
    measureNote: 'Approximate size, from the maker\'s figures. Check it against your own machine. Needs a socket, ideally a fused spur.',
    source: { kind: 'description', text: 'Your own kit, sizes approximate', sizeConfidence: 'typical' },
  },
  {
    id: 'grinder-eureka-mignon',
    name: 'Eureka Mignon coffee grinder',
    aliases: ['eureka', 'eureka mignon', 'coffee grinder', 'grinder', 'mignon'],
    category: 'kitchen',
    defaultDims: { w: 120, d: 180, h: 350 },
    resizable: {},
    mount: 'floor',
    geometry: [
      slab(0, 0, 0, 120, 260, 180, 'dark'), // the body
      slab(0, 260, -10, 110, 90, 110, 'glass'), // the hopper
      slab(0, 0, 91, 100, 90, 4, 'metal'), // the front panel
    ],
    clearance: [front(150, 300, 'Room to fit a cup under the spout')],
    rules: [],
    measureNote: 'Approximate size, from the maker\'s figures. Check it against your own grinder. Keep it beside the machine on the same socket.',
    source: { kind: 'description', text: 'Your own kit, sizes approximate', sizeConfidence: 'typical' },
  },
];
