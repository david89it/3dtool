// The starter layouts, written as recipes. Each recipe lists pieces in a little frame:
// x runs along the wall, y runs out from it (wall layouts), or x/y run along the room's
// axes round a point (table layouts). Pieces face "in" (away from the wall), "out"
// (towards it), or along it. The planner (plan.ts) finds where the recipe fits.

import { findCatalogueItem } from '../catalogue/catalogue';
import type { Project } from '../model/types';
import type { WallFrame } from './frame';

export type RoomKind = 'living' | 'bedroom' | 'dining' | 'office' | 'kitchen';
export type Face = 'in' | 'out' | 'left' | 'right';

export interface Piece {
  id: string;
  x: number;
  y: number;
  face: Face;
  /** Without a required piece the whole layout is dropped; others are simply left out when they do not fit. */
  optional?: boolean;
  /** A rug or similar: only has to sit inside the room, and may shrink to fit. */
  flat?: boolean;
  dims?: { w?: number; d?: number };
}

export interface Variant {
  id: string;
  kind: RoomKind;
  title: string;
  blurb: string;
  layout: 'wall' | 'table';
  /** Smallest floor area (mm²) worth offering this on. */
  minArea: number;
  /** Shortest wall a wall layout can go against. */
  minWall?: number;
  pieces: (k: Kit) => Piece[];
  /** Pieces that go against some other wall (a wardrobe, a bookcase). */
  others?: { id: string; optional?: boolean; dims?: { w?: number; d?: number } }[];
}

export interface Kit {
  size: (id: string) => { w: number; d: number };
  wall: WallFrame;
  area: number;
}

export const GAP = 10; // from the wall face, so nothing is jammed into the plaster
const TABLE_GAP = 450;

export function makeKit(project: Pick<Project, 'catalogueOverrides'>, wall: WallFrame, area: number): Kit {
  return {
    size: (id) => findCatalogueItem(project, id)?.defaultDims ?? { w: 600, d: 600 },
    wall,
    area,
  };
}

const against = (k: Kit, id: string, x = 0, dims?: Piece['dims'], optional?: boolean): Piece => ({
  id,
  x,
  y: ((dims?.d ?? k.size(id).d) as number) / 2 + GAP,
  face: 'in',
  dims,
  optional,
});

function livingA(k: Kit): Piece[] {
  const sofa = k.wall.len >= 3300 ? 'sofa-3' : 'sofa-2';
  const s = k.size(sofa);
  const table = k.size('table-coffee');
  const front = s.d + GAP;
  const tableY = front + TABLE_GAP + table.d / 2;
  const tv = k.wall.flushOpposite && k.wall.depth >= 2800 ? k.wall.depth - k.size('tv-unit').d / 2 - GAP : null;
  return [
    against(k, sofa),
    { id: 'table-coffee', x: 0, y: tableY, face: 'in' },
    { id: 'rug', x: 0, y: front - 150 + 800, face: 'in', flat: true, optional: true, dims: { w: Math.min(2300, s.w + 400) } },
    { id: 'armchair', x: table.w / 2 + 450 + k.size('armchair').d / 2, y: Math.max(tableY, front + 900 + k.size('armchair').w / 2), face: 'left', optional: true },
    ...(tv ? [{ id: 'tv-unit', x: 0, y: tv, face: 'out' as Face, optional: true }] : []),
  ];
}

function livingB(k: Kit): Piece[] {
  const sofa = k.wall.len >= 3300 ? 'sofa-3' : 'sofa-2';
  const s = k.size(sofa);
  const table = k.size('table-coffee');
  const front = s.d + GAP;
  const tableY = front + TABLE_GAP + table.d / 2;
  const reach = table.w / 2 + 450 + k.size('armchair').d / 2;
  const armY = Math.max(tableY, front + 900 + k.size('armchair').w / 2);
  return [
    against(k, sofa),
    { id: 'table-coffee', x: 0, y: tableY, face: 'in' },
    { id: 'armchair', x: reach, y: armY, face: 'left' },
    { id: 'armchair', x: -reach, y: armY, face: 'right', optional: true },
    { id: 'rug', x: 0, y: front - 150 + 800, face: 'in', flat: true, optional: true, dims: { w: Math.min(2300, s.w + 400) } },
  ];
}

function livingC(k: Kit): Piece[] {
  const arm = k.size('armchair');
  return [
    against(k, 'armchair'),
    { id: 'table-side', x: arm.w / 2 + 20 + 225, y: 225 + GAP, face: 'in', optional: true },
    { id: 'rug-round', x: 0, y: arm.d + 100, face: 'in', flat: true, optional: true, dims: { w: 1600, d: 1600 } },
  ];
}

function bedroom(bed: 'bed-double' | 'bed-king' | 'bed-single', sides: number) {
  return (k: Kit): Piece[] => {
    const b = k.size(bed);
    const side = k.size('bedside-table');
    const reach = b.w / 2 + side.w / 2 + 30;
    const out: Piece[] = [against(k, bed)];
    if (sides >= 1) out.push({ ...against(k, 'bedside-table', reach), optional: true });
    if (sides >= 2) out.push({ ...against(k, 'bedside-table', -reach), optional: true });
    return out;
  };
}

function diningTable(id: string, dims: Piece['dims'], seats: 'long4' | 'long6' | 'round4' | 'round2') {
  return (k: Kit): Piece[] => {
    const t = { w: dims?.w ?? k.size(id).w, d: dims?.d ?? k.size(id).d };
    const c = k.size('chair-dining');
    const reach = (half: number) => half + c.d / 2 + 15;
    const table: Piece = { id, x: 0, y: 0, face: 'in', dims };
    const chair = (x: number, y: number, face: Face): Piece => ({ id: 'chair-dining', x, y, face });
    if (seats === 'round4') {
      const r = reach(t.w / 2);
      return [table, chair(0, -r, 'in'), chair(0, r, 'out'), chair(-r, 0, 'right'), chair(r, 0, 'left')];
    }
    if (seats === 'round2') {
      const r = reach(t.w / 2);
      return [table, chair(0, -r, 'in'), chair(0, r, 'out')];
    }
    const ry = reach(t.d / 2);
    const xs = [-t.w / 4, t.w / 4];
    const sides = xs.flatMap((x) => [chair(x, -ry, 'in'), chair(x, ry, 'out')]);
    if (seats === 'long4') return [table, ...sides];
    const rx = reach(t.w / 2);
    return [table, ...sides, chair(-rx, 0, 'right'), chair(rx, 0, 'left')];
  };
}

function office(deskW: number, deskD: number, shelves: number) {
  return (k: Kit): Piece[] => {
    const dims = { w: deskW, d: deskD };
    const chair = k.size('chair-desk');
    const book = k.size('bookcase');
    const out: Piece[] = [
      against(k, 'desk', 0, dims),
      { id: 'chair-desk', x: 0, y: deskD + GAP + chair.d / 2 + 10, face: 'out' },
    ];
    for (let i = 0; i < shelves; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      out.push({ ...against(k, 'bookcase', side * (deskW / 2 + 20 + book.w / 2 + Math.floor(i / 2) * (book.w + 10))), optional: true });
    }
    return out;
  };
}

export const VARIANTS: Variant[] = [
  { id: 'living-classic', kind: 'living', title: 'Classic living room', blurb: 'Sofa on the longest wall, coffee table, rug, armchair and a media unit opposite.', layout: 'wall', minArea: 11e6, minWall: 2600, pieces: livingA },
  { id: 'living-conversation', kind: 'living', title: 'Conversation corner', blurb: 'A sofa and two armchairs around a coffee table, on a rug.', layout: 'wall', minArea: 13e6, minWall: 3000, pieces: livingB },
  { id: 'living-nook', kind: 'living', title: 'Reading nook', blurb: 'An armchair, side table and rug for a small room.', layout: 'wall', minArea: 4e6, minWall: 1500, pieces: livingC, others: [{ id: 'bookcase', optional: true }] },
  { id: 'bedroom-king', kind: 'bedroom', title: 'King bed and wardrobe', blurb: 'King bed centred on the longest wall, two bedsides and a sliding wardrobe.', layout: 'wall', minArea: 13e6, minWall: 3000, pieces: bedroom('bed-king', 2), others: [{ id: 'wardrobe-sliding' }] },
  { id: 'bedroom-double', kind: 'bedroom', title: 'Double bed and wardrobe', blurb: 'Double bed, two bedsides and a wardrobe.', layout: 'wall', minArea: 8e6, minWall: 2500, pieces: bedroom('bed-double', 2), others: [{ id: 'wardrobe-hinged' }] },
  { id: 'bedroom-single', kind: 'bedroom', title: 'Single bed and wardrobe', blurb: 'A single bed, one bedside and a wardrobe: good for a small or guest room.', layout: 'wall', minArea: 4.5e6, minWall: 1800, pieces: bedroom('bed-single', 1), others: [{ id: 'wardrobe-hinged' }] },
  { id: 'dining-four', kind: 'dining', title: 'Table for four', blurb: 'A 1.4 m table with four chairs, centred in the room.', layout: 'table', minArea: 8e6, pieces: diningTable('table-dining', { w: 1400, d: 850 }, 'long4') },
  { id: 'dining-six', kind: 'dining', title: 'Table for six', blurb: 'A 1.8 m table with six chairs.', layout: 'table', minArea: 12e6, pieces: diningTable('table-dining', { w: 1800, d: 900 }, 'long6') },
  { id: 'dining-round', kind: 'dining', title: 'Round table for four', blurb: 'A round table with four chairs: easy to walk round.', layout: 'table', minArea: 8e6, pieces: diningTable('table-round', { w: 1100, d: 1100 }, 'round4') },
  { id: 'office-desk', kind: 'office', title: 'Desk, chair and shelving', blurb: 'A desk against the longest wall, a chair, and a bookcase beside it.', layout: 'wall', minArea: 4.5e6, minWall: 1900, pieces: office(1400, 650, 1) },
  { id: 'office-shelves', kind: 'office', title: 'Desk and a wall of shelves', blurb: 'A wide desk with a bookcase on each side.', layout: 'wall', minArea: 7e6, minWall: 3200, pieces: office(1500, 700, 2) },
  { id: 'kitchen-nook-two', kind: 'kitchen', title: 'Breakfast table for two', blurb: 'A small round table and two chairs, if there is space.', layout: 'table', minArea: 8e6, pieces: diningTable('table-round', { w: 800, d: 800 }, 'round2') },
  { id: 'kitchen-nook-four', kind: 'kitchen', title: 'Dining nook for four', blurb: 'A table for four in the free part of the kitchen.', layout: 'table', minArea: 12e6, pieces: diningTable('table-dining', { w: 1400, d: 850 }, 'long4') },
];

const NAME_KINDS: [RegExp, RoomKind][] = [
  [/kitchen/i, 'kitchen'],
  [/dining/i, 'dining'],
  [/office|study|workroom|work room/i, 'office'],
  [/living|lounge|sitting|reception|drawing|family|front room|snug/i, 'living'],
  [/bed|nursery|guest|master|loft room/i, 'bedroom'],
];

/** What a room's name says it is for, or undefined for a hall, bathroom or a name we cannot read. */
export function roomKindOf(name: string): RoomKind | undefined {
  return NAME_KINDS.find(([re]) => re.test(name))?.[1];
}

/** Rooms nobody would furnish with a starter. */
export const NO_STARTER = /bath|wc|toilet|shower|cloak|hall|landing|stair|utility|store|cupboard|porch|lobby|en.?suite|laundry/i;
