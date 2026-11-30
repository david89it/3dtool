// Costs: a running budget and shopping list for furnishing and decorating,
// in pounds. No React here, so it is easy to test.
//
// Quantities (m², litres, m² to buy) follow the plan's measurements. Prices are only ever ones she
// typed (an item's price, £ per litre, £ per m² of a floor finish), saved in Project.costSettings.
// There are no built-in prices, so a total is only what she has priced.

import type { CostSettings, FloorPattern, Id, ItemStatus, Level, Opening, Project } from './types';
import { activeLevels } from './schemes';
import { computeJoints } from '../geometry/joints';
import { detectRooms, type DetectedRoom } from '../geometry/rooms';
import { dist } from '../geometry/vec';
import { findCatalogueItem } from '../catalogue/catalogue';

/** Catalogue pieces that are part of the building, left out of the budget. */
const BUILDING_PARTS = new Set(['chimney-breast', 'column']);
import { defaultFloorId, FLOOR_FINISHES } from '../view3d/finishes';
import { effectivePattern, floorLabel, patternInfo, patternWastePct } from './floorPatterns';
import { formatLength, type UnitSystem } from './units';

export const STATUSES: ItemStatus[] = ['idea', 'shortlisted', 'bought'];
export const STATUS_LABEL: Record<ItemStatus, string> = { idea: 'Idea', shortlisted: 'Shortlisted', bought: 'Bought' };

/**
 * The old built-in guesses (per m², paint per litre). They are no longer used as prices: a price is
 * only ever one she typed. They are kept only to recognise an old saved plan that stored them
 * unchanged, which is then treated as "no price" (see costSettings).
 */
const LEGACY_FLOOR_PRICES: Record<string, number> = {
  'floor-oak': 60,
  'floor-pale-oak': 60,
  'floor-walnut': 85,
  'floor-carpet-grey': 25,
  'floor-carpet-oatmeal': 25,
  'floor-tile-white': 45,
  'floor-tile-grey': 45,
  'floor-cork': 35,
  'floor-concrete': 15,
  'floor-herringbone': 90,
  'floor-chevron': 95,
  'floor-encaustic': 75,
  'floor-sisal': 30,
  'floor-rubber': 50,
};
const LEGACY_PAINT_PER_LITRE = 12;

/** Quantities use sensible defaults; prices have none (a missing price is "add a price", never a guess). */
export const DEFAULT_COST_SETTINGS: CostSettings = {
  coverage: 12,
  coats: 2,
  flooringWastagePct: 10,
  contingencyPct: 10,
  floorPerM2: {},
};

/** Her settings with the defaults filled in for the quantities she has not changed. Prices stay unset until she types one. */
export function costSettings(project: Pick<Project, 'costSettings'>): CostSettings {
  const s: Partial<CostSettings> = project.costSettings ?? {};
  // A saved price equal to an old built-in guess cannot be told from the guess, so it counts as unset.
  const floorPerM2: Record<string, number> = {};
  for (const [id, v] of Object.entries(s.floorPerM2 ?? {})) {
    if (typeof v === 'number' && v !== LEGACY_FLOOR_PRICES[id]) floorPerM2[id] = v;
  }
  const paint = s.paintPerLitre !== undefined && s.paintPerLitre !== LEGACY_PAINT_PER_LITRE ? s.paintPerLitre : undefined;
  return {
    ...(paint !== undefined ? { paintPerLitre: paint } : {}),
    coverage: s.coverage && s.coverage > 0 ? s.coverage : DEFAULT_COST_SETTINGS.coverage,
    coats: s.coats && s.coats > 0 ? s.coats : DEFAULT_COST_SETTINGS.coats,
    flooringWastagePct: s.flooringWastagePct ?? DEFAULT_COST_SETTINGS.flooringWastagePct,
    contingencyPct: s.contingencyPct ?? DEFAULT_COST_SETTINGS.contingencyPct,
    floorPerM2,
  };
}

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const M2 = 1e6; // mm² in a m²

// ---- pure quantities -------------------------------------------------------

/** Area of one wall face in m²: its length times its height, minus the openings in it. */
export function wallFaceM2(faceLengthMm: number, heightMm: number, openings: { width: number; height: number }[]): number {
  const gross = (faceLengthMm * heightMm) / M2;
  const holes = openings.reduce((sum, o) => sum + (o.width * o.height) / M2, 0);
  return Math.max(0, gross - holes);
}

/** Litres of paint for an area, for all the coats. */
export function paintLitres(areaM2: number, s: Pick<CostSettings, 'coverage' | 'coats'>): number {
  return (areaM2 * s.coats) / s.coverage;
}

/** Floor area to buy: the room's area plus wastage. */
export function flooringBuyM2(areaM2: number, wastagePct: number): number {
  return areaM2 * (1 + wastagePct / 100);
}

// ---- the budget ---------------------------------------------------------------

export interface FurnitureRow {
  itemId: Id;
  levelId: Id;
  name: string;
  /** Width, depth and height in mm, as placed. */
  dims: { w: number; d: number; h: number };
  status: ItemStatus;
  /** Pounds, or undefined while she has not entered one. */
  price?: number;
  supplier?: string;
  link?: string;
}

export interface FurnitureRoomGroup {
  room: string;
  rows: FurnitureRow[];
  total: number;
}

export interface FurnitureFloorGroup {
  levelId: Id;
  floor: string;
  rooms: FurnitureRoomGroup[];
  total: number;
}

export interface DecoratingRow {
  levelId: Id;
  floor: string;
  room: string;
  wallM2: number;
  wallLitres: number;
  /** Pounds, or undefined until she has typed a paint price. */
  wallCost?: number;
  ceilingM2: number;
  ceilingLitres: number;
  ceilingCost?: number;
  floorFinishId: string;
  floorFinishName: string;
  /** How a wood floor is laid, when it is not plain boards. */
  floorPattern?: FloorPattern;
  /** Plain note when the pattern costs more to lay. */
  floorNote?: string;
  floorM2: number;
  floorBuyM2: number;
  /** Her price per m² for this finish, or undefined while she has not typed one. */
  floorPricePerM2?: number;
  floorCost?: number;
  /** Sum of the lines she has priced (0 when none). */
  total: number;
  /** Some of these measurements are still estimates (shown with ≈). */
  estimated: boolean;
}

export interface BudgetSummary {
  byStatus: Record<ItemStatus, { count: number; total: number }>;
  furnitureTotal: number;
  /** Furniture items still without a price. */
  unpriced: number;
  /** Things she has priced: furniture items, the paint price, each floor finish in use. */
  pricedItems: number;
  /** Things still waiting for a price, counted the same way. */
  unpricedItems: number;
  /** Some quantities rest on estimated measurements. */
  anyEstimated: boolean;
  wallPaint: number;
  ceilingPaint: number;
  flooring: number;
  decoratingTotal: number;
  contingencyPct: number;
  contingency: number;
  grandTotal: number;
}

export interface Budget {
  settings: CostSettings;
  furniture: FurnitureFloorGroup[];
  decorating: DecoratingRow[];
  summary: BudgetSummary;
}

const ELSEWHERE = 'Not in a room';

function pointIn(poly: { x: number; y: number }[], p: { x: number; y: number }): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function storedRoom(level: Level, d: DetectedRoom) {
  return level.rooms.find((r) => r.boundary.join('|') === d.nodeIds.join('|'));
}

/** Inside-face length of each wall around a detected room, in mm (centreline length when a corner is missing). */
function faceLengths(level: Level, d: DetectedRoom, J: ReturnType<typeof computeJoints>): { wallId: Id; length: number }[] {
  return d.edges.map((e) => {
    const a = J.leftCorner.get(`${e.wallId}|${e.from}`);
    const b = J.rightCorner.get(`${e.wallId}|${e.to}`);
    if (a && b) return { wallId: e.wallId, length: dist(a, b) };
    const pa = level.nodes.find((n) => n.id === e.from)?.pos;
    const pb = level.nodes.find((n) => n.id === e.to)?.pos;
    return { wallId: e.wallId, length: pa && pb ? dist(pa, pb) : 0 };
  });
}

const holes = (list: Opening[]) => list.map((o) => ({ width: o.width, height: o.height }));

const floorName = (level: Level) => level.name + (level.scheme ? ` (${level.scheme.name})` : '');

/** Decorating quantities for every room of one floor. */
export function decoratingForLevel(level: Level, s: CostSettings): DecoratingRow[] {
  const J = computeJoints(level);
  const rows: DecoratingRow[] = [];
  for (const d of detectRooms(level, J)) {
    if (d.solid) continue;
    const room = storedRoom(level, d);
    const ceiling = room?.ceilingHeight ?? level.ceilingHeight;
    let wallM2 = 0;
    for (const f of faceLengths(level, d, J)) {
      const wall = level.walls.find((w) => w.id === f.wallId);
      if (!wall) continue;
      wallM2 += wallFaceM2(f.length, wall.height ?? ceiling, holes(wall.openings));
    }
    const name = room?.name ?? 'Room';
    const finishId = room?.floorFinish ?? defaultFloorId(name);
    const floorM2 = d.area / M2;
    const finish = FLOOR_FINISHES.find((f) => f.id === finishId);
    const pattern = effectivePattern(room, finish?.kind);
    const buy = flooringBuyM2(floorM2, s.flooringWastagePct + patternWastePct(pattern));
    const pricePer = s.floorPerM2[finishId];
    const wallLitres = paintLitres(wallM2, s);
    const ceilingLitres = paintLitres(floorM2, s);
    // Computed costs are whole pounds, so pennies only ever come from a price she typed.
    const wallCost = s.paintPerLitre !== undefined ? Math.round(wallLitres * s.paintPerLitre) : undefined;
    const ceilingCost = s.paintPerLitre !== undefined ? Math.round(ceilingLitres * s.paintPerLitre) : undefined;
    const floorCost = pricePer !== undefined ? Math.round(buy * pricePer) : undefined;
    const estimated = d.edges.some((e) => level.walls.find((w) => w.id === e.wallId)?.estimated) || (room?.ceilingHeight === undefined && !!level.estimated);
    rows.push({
      levelId: level.id,
      floor: floorName(level),
      room: name,
      wallM2,
      wallLitres,
      wallCost,
      ceilingM2: floorM2,
      ceilingLitres,
      ceilingCost,
      floorFinishId: finishId,
      floorFinishName: floorLabel(finish?.name ?? finishId, pattern),
      floorPattern: pattern && pattern !== 'straight' ? pattern : undefined,
      floorNote: pattern ? patternInfo(pattern).labourNote : undefined,
      floorM2,
      floorBuyM2: buy,
      floorPricePerM2: pricePer,
      floorCost,
      total: round2((wallCost ?? 0) + (ceilingCost ?? 0) + (floorCost ?? 0)),
      estimated,
    });
  }
  return rows;
}

function furnitureForLevel(project: Project, level: Level): FurnitureFloorGroup {
  const detected = detectRooms(level).filter((d) => !d.solid);
  const groups = new Map<string, FurnitureRow[]>();
  const order: string[] = [];
  const ensure = (name: string) => {
    if (!groups.has(name)) {
      groups.set(name, []);
      order.push(name);
    }
  };
  for (const d of detected) ensure(storedRoom(level, d)?.name ?? 'Room');
  for (const item of level.items) {
    const cat = findCatalogueItem(project, item.catalogueId);
    // Parts of the building (a chimney breast, a pillar) are not things to buy.
    if (cat && BUILDING_PARTS.has(cat.id)) continue;
    const home = detected.find((d) => pointIn(d.inner, item.pos));
    const room = home ? (storedRoom(level, home)?.name ?? 'Room') : ELSEWHERE;
    ensure(room);
    groups.get(room)!.push({
      itemId: item.id,
      levelId: level.id,
      name: cat?.name ?? 'Item',
      dims: item.dims,
      status: item.status ?? 'idea',
      ...(item.price !== undefined ? { price: item.price } : {}),
      ...(item.supplier ? { supplier: item.supplier } : {}),
      ...(item.link ? { link: item.link } : {}),
    });
  }
  const rooms = order
    .map((room) => {
      const rows = groups.get(room)!;
      return { room, rows, total: round2(rows.reduce((t, r) => t + (r.price ?? 0), 0)) };
    })
    .filter((g) => g.rows.length > 0);
  return { levelId: level.id, floor: floorName(level), rooms, total: round2(rooms.reduce((t, r) => t + r.total, 0)) };
}

/** Totals by status, decorating and contingency from the rows. */
export function summarise(furniture: FurnitureFloorGroup[], decorating: DecoratingRow[], s: CostSettings): BudgetSummary {
  const byStatus: BudgetSummary['byStatus'] = {
    idea: { count: 0, total: 0 },
    shortlisted: { count: 0, total: 0 },
    bought: { count: 0, total: 0 },
  };
  let unpriced = 0;
  for (const f of furniture) {
    for (const g of f.rooms) {
      for (const r of g.rows) {
        byStatus[r.status].count++;
        byStatus[r.status].total += r.price ?? 0;
        if (r.price === undefined) unpriced++;
      }
    }
  }
  for (const k of STATUSES) byStatus[k].total = round2(byStatus[k].total);
  const furnitureTotal = round2(STATUSES.reduce((t, k) => t + byStatus[k].total, 0));
  const wallPaint = round2(decorating.reduce((t, r) => t + (r.wallCost ?? 0), 0));
  const ceilingPaint = round2(decorating.reduce((t, r) => t + (r.ceilingCost ?? 0), 0));
  const flooring = round2(decorating.reduce((t, r) => t + (r.floorCost ?? 0), 0));
  const decoratingTotal = round2(wallPaint + ceilingPaint + flooring);
  // Spare money is a percentage of what she has priced, shown as its own line.
  const contingency = Math.round(((furnitureTotal + decoratingTotal) * s.contingencyPct) / 100);
  const finishesInUse = new Set(decorating.map((r) => r.floorFinishId));
  const pricedFinishes = [...finishesInUse].filter((id) => s.floorPerM2[id] !== undefined).length;
  const paintPriced = decorating.length > 0 && s.paintPerLitre !== undefined ? 1 : 0;
  const paintWaiting = decorating.length > 0 && s.paintPerLitre === undefined ? 1 : 0;
  const pricedFurniture = STATUSES.reduce((t, k) => t + byStatus[k].count, 0) - unpriced;
  return {
    byStatus,
    furnitureTotal,
    unpriced,
    pricedItems: pricedFurniture + paintPriced + pricedFinishes,
    unpricedItems: unpriced + paintWaiting + (finishesInUse.size - pricedFinishes),
    anyEstimated: decorating.some((r) => r.estimated),
    wallPaint,
    ceilingPaint,
    flooring,
    decoratingTotal,
    contingencyPct: s.contingencyPct,
    contingency,
    grandTotal: round2(furnitureTotal + decoratingTotal + contingency),
  };
}

export function buildBudget(project: Project): Budget {
  const settings = costSettings(project);
  const levels = activeLevels(project);
  const furniture = levels.map((l) => furnitureForLevel(project, l)).filter((f) => f.rooms.length > 0);
  const decorating = levels.flatMap((l) => decoratingForLevel(l, settings));
  return { settings, furniture, decorating, summary: summarise(furniture, decorating, settings) };
}

// ---- text, CSV and money -----------------------------------------------------------

const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const GBP_WHOLE = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

/** "£1,250" for whole pounds, "£12.50" otherwise. */
export function formatGBP(n: number): string {
  const v = round2(n);
  return (Number.isInteger(v) ? GBP_WHOLE : GBP).format(v);
}

export function sizeText(d: { w: number; d: number; h: number }, units: UnitSystem): string {
  return `${formatLength(d.w, units, 'small')} × ${formatLength(d.d, units, 'small')} × ${formatLength(d.h, units, 'small')}`;
}

/** Make a typed web address openable: "www.x.com" becomes "https://www.x.com". Anything else is kept as typed. */
export function normaliseLink(text: string): string {
  const t = text.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t)) return `https://${t}`;
  return t;
}

export const isWebLink = (t: string | undefined): t is string => !!t && /^https?:\/\/\S+$/i.test(t);

/** Read a price the way she types it: "1,250", "£80", "12.5". Undefined when it is not a number. */
export function parsePrice(text: string): number | undefined {
  const t = text.replace(/[£,\s]/g, '');
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(t)) return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** One CSV cell: quoted when it holds a comma, quote or line break; a leading = + - @ is defused so a spreadsheet does not run it. */
export function csvCell(v: string | number | undefined): string {
  if (v === undefined) return '';
  let s = typeof v === 'number' ? String(v) : v;
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvRow(cells: (string | number | undefined)[]): string {
  return cells.map(csvCell).join(',');
}

/** "≈ " in front of a quantity that rests on an estimated measurement. */
export const approx = (estimated: boolean): string => (estimated ? '≈ ' : '');

/** The one-line headline: the sum of the prices she typed (spare money is its own line), and what is still waiting. */
export function budgetHeadline(sum: BudgetSummary): string {
  const priced = `${formatGBP(round2(sum.furnitureTotal + sum.decoratingTotal))} from ${sum.pricedItems} priced ${sum.pricedItems === 1 ? 'item' : 'items'}`;
  return `${priced} · ${sum.unpricedItems} ${sum.unpricedItems === 1 ? 'item' : 'items'} without a price`;
}

export const QUANTITY_NOTE = 'Quantities follow the plan’s measurements; the ≈ ones are estimates until measured.';

export const formatLitres = (n: number): string => `${(Math.round(n * 10) / 10).toFixed(1)} L`;
export const formatM2 = (n: number): string => `${(Math.round(n * 10) / 10).toFixed(1)} m²`;

/** The furniture and decorating as one table for a spreadsheet. */
export function budgetCsv(b: Budget, units: UnitSystem = 'metric'): string {
  const lines = [csvRow(['Section', 'Floor', 'Room', 'Item', 'Size', 'Status', 'Supplier', 'Link', 'Quantity', 'Price (GBP)'])];
  for (const f of b.furniture) {
    for (const g of f.rooms) {
      for (const r of g.rows) {
        lines.push(csvRow(['Furniture', f.floor, g.room, r.name, sizeText(r.dims, units), STATUS_LABEL[r.status], r.supplier, r.link, '', r.price]));
      }
    }
  }
  for (const d of b.decorating) {
    const ap = approx(d.estimated);
    lines.push(csvRow(['Decorating', d.floor, d.room, 'Wall paint', '', '', '', '', `${ap}${formatM2(d.wallM2)}, ${ap}${formatLitres(d.wallLitres)}`, d.wallCost]));
    lines.push(csvRow(['Decorating', d.floor, d.room, 'Ceiling paint', '', '', '', '', `${ap}${formatM2(d.ceilingM2)}, ${ap}${formatLitres(d.ceilingLitres)}`, d.ceilingCost]));
    lines.push(csvRow(['Decorating', d.floor, d.room, `Flooring: ${d.floorFinishName}`, '', '', '', '', `${ap}${formatM2(d.floorBuyM2)} to buy${d.floorNote ? `. ${d.floorNote}` : ''}`, d.floorCost]));
  }
  const s = b.summary;
  lines.push(csvRow(['Total', '', '', 'Your priced items', '', '', '', '', `${s.pricedItems} priced, ${s.unpricedItems} without a price`, round2(s.furnitureTotal + s.decoratingTotal)]));
  lines.push(csvRow(['Total', '', '', `Spare money (${s.contingencyPct}%)`, '', '', '', '', '', s.contingency]));
  lines.push(csvRow(['Total', '', '', 'Grand total', '', '', '', '', '', s.grandTotal]));
  if (s.anyEstimated) lines.push(csvRow(['Note', '', '', QUANTITY_NOTE]));
  return lines.join('\r\n') + '\r\n';
}

/** A tidy plain-text list to paste into a message or a note. */
export function budgetText(b: Budget, projectName: string, units: UnitSystem = 'metric'): string {
  const out: string[] = [`Budget and shopping list: ${projectName}`, '', 'FURNITURE'];
  if (b.furniture.length === 0) out.push('Nothing placed yet.');
  for (const f of b.furniture) {
    out.push('', `${f.floor} (${formatGBP(f.total)})`);
    for (const g of f.rooms) {
      out.push(`  ${g.room} (${formatGBP(g.total)})`);
      for (const r of g.rows) {
        const bits = [`${r.name}, ${sizeText(r.dims, units)}`, STATUS_LABEL[r.status], r.price !== undefined ? formatGBP(r.price) : 'add a price'];
        if (r.supplier) bits.push(r.supplier);
        if (r.link) bits.push(r.link);
        out.push(`    - ${bits.join(' · ')}`);
      }
    }
  }
  out.push('', 'WHAT TO ORDER');
  if (b.decorating.length === 0) out.push('No rooms yet.');
  const money = (n: number | undefined) => (n === undefined ? 'add a price' : formatGBP(n));
  for (const d of b.decorating) {
    const ap = approx(d.estimated);
    out.push(
      `  ${d.floor}, ${d.room}`,
      `    - Wall paint: ${ap}${formatM2(d.wallM2)}, ${ap}${formatLitres(d.wallLitres)}, ${money(d.wallCost)}`,
      `    - Ceiling paint: ${ap}${formatM2(d.ceilingM2)}, ${ap}${formatLitres(d.ceilingLitres)}, ${money(d.ceilingCost)}`,
      `    - Flooring, ${d.floorFinishName}: ${ap}${formatM2(d.floorBuyM2)} to buy, ${money(d.floorCost)}`,
      ...(d.floorNote ? [`      (${d.floorNote})`] : []),
    );
  }
  if (b.summary.anyEstimated) out.push('', QUANTITY_NOTE);
  const s = b.summary;
  out.push(
    '',
    'YOUR SPEND (only prices you typed)',
    `  ${budgetHeadline(s)}`,
    `  Ideas: ${formatGBP(s.byStatus.idea.total)} (${s.byStatus.idea.count})`,
    `  Shortlisted: ${formatGBP(s.byStatus.shortlisted.total)} (${s.byStatus.shortlisted.count})`,
    `  Bought: ${formatGBP(s.byStatus.bought.total)} (${s.byStatus.bought.count})`,
    `  Furniture: ${formatGBP(s.furnitureTotal)}`,
    `  Decorating: ${formatGBP(s.decoratingTotal)}`,
    `  Spare money (${s.contingencyPct}%): ${formatGBP(s.contingency)}`,
    `  Grand total: ${formatGBP(s.grandTotal)}`,
  );
  return out.join('\n') + '\n';
}
