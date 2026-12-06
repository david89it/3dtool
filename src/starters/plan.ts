// Finds where a starter recipe fits in a real room. Deterministic: the longest free wall
// first, centred, then slid along in 200 mm steps; table layouts search outwards from the
// middle. A layout is kept only when every piece is inside the room, clear of walls, door
// swings, the space in front of doors and other furniture, and the layout rules find no
// errors (and, preferably, no warnings) on the new pieces.

import type { CatalogueItem, Level, PlacedItem, Project, Vec2 } from '../model/types';
import type { DetectedRoom } from '../geometry/rooms';
import { findCatalogueItem, newPlacedItem } from '../catalogue/catalogue';
import { clampTypical as clampDim, rotationFacing } from '../editor2d/itemOps';
import { distanceToPolygonEdges, pointInPolygon } from '../geometry/vec';
import { levelGeometry, runRules } from '../rules/engine';
import { makePlaced, type Placed } from '../rules/context';
import { convexOverlap } from '../rules/poly';
import { roomFeatures } from '../view3d/cameraViews';
import { framePoint, roomFrames, type WallFrame } from './frame';
import { GAP, makeKit, type Face, type Piece, type Variant } from './recipes';

export interface StarterPlan {
  /** New pieces, ready to add to the floor (fresh ids). */
  items: PlacedItem[];
  /** Layout-rule warnings the plan still has (0 = clean). */
  warnings: number;
  /** Softer tips from the layout rules (e.g. "90 cm would be more comfortable"). */
  tips: number;
}

const STEP = 200;
const MAX_RULE_RUNS = 50;

const faceVec = (f: Pick<WallFrame, 'u' | 'n'>, face: Face): Vec2 =>
  face === 'in' ? f.n : face === 'out' ? { x: -f.n.x, y: -f.n.y } : face === 'right' ? f.u : { x: -f.u.x, y: -f.u.y };

function build(cat: CatalogueItem, piece: Piece, f: Pick<WallFrame, 'o' | 'u' | 'n'>, scale = 1): PlacedItem {
  const item = newPlacedItem(cat, framePoint(f, piece.x, piece.y), rotationFacing(faceVec(f, piece.face)));
  if (piece.dims || scale !== 1) {
    const w = clampDim(cat, 'w', (piece.dims?.w ?? item.dims.w) * scale, item.dims.w);
    const d = clampDim(cat, 'd', (piece.dims?.d ?? item.dims.d) * scale, item.dims.d);
    item.dims = { ...item.dims, w, d };
  }
  return item;
}

class Fitter {
  readonly placed: Placed[];
  private readonly zones: Vec2[][];
  private readonly geo;
  constructor(
    readonly level: Level,
    readonly project: Project,
    readonly room: DetectedRoom,
  ) {
    this.geo = levelGeometry(level);
    this.placed = [];
    for (const it of level.items) {
      const cat = findCatalogueItem(project, it.catalogueId);
      if (cat) this.placed.push(makePlaced(it, cat));
    }
    // The floor in front of each door, so a doorway is never blocked.
    this.zones = roomFeatures(level, room).doors.map((d) => {
      const p = { x: -d.inward.y, y: d.inward.x };
      const c = (a: number, b: number) => ({ x: d.at.x + p.x * a + d.inward.x * b, y: d.at.y + p.y * a + d.inward.y * b });
      return [c(-450, -50), c(450, -50), c(450, 900), c(-450, 900)];
    });
  }

  /** Does the piece fit among what is already there? */
  fits(p: Placed, flat: boolean): boolean {
    const inside = this.room.inner;
    if (!p.poly.every((c) => pointInPolygon(c, inside))) return false;
    if (flat || !p.obstacle) return true;
    const hits = (polys: Vec2[][]) => p.solids.some((s) => polys.some((q) => convexOverlap(s, q, 2)));
    if (hits(this.geo.wallPolys.map((w) => w.poly))) return false;
    if (hits(this.geo.doors.map((d) => d.sector))) return false;
    if (hits(this.zones)) return false;
    return !this.placed.some((q) => q.obstacle && q.solids.some((s) => p.solids.some((t) => convexOverlap(s, t, 2))));
  }
}

/** Places the recipe's pieces in a frame; null when a required one does not fit. On success the pieces stay in `fit.placed` until the caller resets it. */
function layOut(fit: Fitter, project: Project, pieces: Piece[], f: Pick<WallFrame, 'o' | 'u' | 'n'>): PlacedItem[] | null {
  const added: PlacedItem[] = [];
  const before = fit.placed.length;
  const undo = () => fit.placed.splice(before);
  for (const piece of pieces) {
    const cat = findCatalogueItem(project, piece.id);
    if (!cat) return (undo(), null);
    let ok: PlacedItem | null = null;
    for (const scale of piece.flat ? [1, 0.8, 0.65] : [1]) {
      const item = build(cat, piece, f, scale);
      const p = makePlaced(item, cat);
      if (fit.fits(p, !!piece.flat)) {
        fit.placed.push(p);
        ok = item;
        break;
      }
    }
    if (ok) added.push(ok);
    else if (!piece.optional) return (undo(), null);
  }
  return added;
}

/** Pieces that go against any wall (not the main one, if they can help it). */
function placeOthers(fit: Fitter, project: Project, frames: WallFrame[], main: WallFrame | null, others: NonNullable<Variant['others']>): PlacedItem[] | null {
  const added: PlacedItem[] = [];
  const base = fit.placed.length;
  const order = main ? [...frames.filter((f) => f !== main), main] : frames;
  for (const o of others) {
    const cat = findCatalogueItem(project, o.id);
    if (!cat) continue;
    let done: PlacedItem | null = null;
    search: for (const f of order) {
      const w = o.dims?.w ?? cat.defaultDims.w;
      for (let x = w / 2 + GAP; x <= f.len - w / 2 - GAP; x += STEP) {
        const item = build(cat, { id: o.id, x, y: (o.dims?.d ?? cat.defaultDims.d) / 2 + GAP, face: 'in', dims: o.dims }, f);
        const p = makePlaced(item, cat);
        if (fit.fits(p, false)) {
          fit.placed.push(p);
          done = item;
          break search;
        }
      }
    }
    if (done) added.push(done);
    else if (!o.optional) return (fit.placed.splice(base), null);
  }
  fit.placed.splice(base);
  return added;
}

/** Errors and warnings the layout rules find on the new pieces. */
export function checkNew(level: Level, project: Project, items: PlacedItem[]): { errors: number; warnings: number; tips: number } {
  const ids = new Set(items.map((i) => i.id));
  const issues = runRules({ ...level, items: [...level.items, ...items] }, project).filter((i) => i.itemIds.some((id) => ids.has(id)));
  return { errors: issues.filter((i) => i.severity === 'error').length, warnings: issues.filter((i) => i.severity === 'warning').length, tips: issues.filter((i) => i.severity === 'tip').length };
}

function* anchors(len: number): Generator<number> {
  yield len / 2;
  for (let k = 1; k * STEP <= len; k++) {
    yield len / 2 + k * STEP;
    yield len / 2 - k * STEP;
  }
}

/** The same bounds a human would pick: points across the room, nearest the middle first. */
function tablePoints(room: DetectedRoom): Vec2[] {
  const xs = room.inner.map((p) => p.x);
  const ys = room.inner.map((p) => p.y);
  const pts: Vec2[] = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 150) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 150) pts.push({ x, y });
  const c = room.label;
  return pts
    .filter((p) => pointInPolygon(p, room.inner))
    .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y) || a.x - b.x || a.y - b.y);
}

/** Where a recipe goes in a room, or null when it will not fit. */
export function planStarter(variant: Variant, level: Level, project: Project, room: DetectedRoom): StarterPlan | null {
  if (room.area < variant.minArea) return null;
  const frames = roomFrames(room.inner);
  if (frames.length === 0) return null;
  const fit = new Fitter(level, project, room);
  let best: StarterPlan | null = null;
  let runs = 0;

  // Fewer warnings win; a layout with every piece beats one with a piece left out. Stop at the first clean, complete one.
  const rank = (p: StarterPlan) => p.warnings * 2 + p.tips * 0.6 - p.items.length;
  const consider = (items: PlacedItem[] | null, want: number): boolean => {
    if (!items || items.length === 0 || runs++ >= MAX_RULE_RUNS) return false;
    const { errors, warnings, tips } = checkNew(level, project, items);
    if (errors > 0 || (variant.kind === 'kitchen' && warnings > 0)) return false;
    const plan = { items, warnings, tips };
    if (!best || rank(plan) < rank(best)) best = plan;
    return warnings === 0 && tips === 0 && items.length >= want;
  };

  if (variant.layout === 'wall') {
    for (const f of frames) {
      if (f.len < (variant.minWall ?? 0)) continue;
      const mine = makeKit(project, f, room.area);
      for (const sA of anchors(f.len)) {
        if (sA < 0 || sA > f.len) continue;
        const mark = fit.placed.length;
        const recipe = variant.pieces(mine);
        const own = layOut(fit, project, recipe, { o: framePoint(f, sA, 0), u: f.u, n: f.n });
        const rest = own && (variant.others ? placeOthers(fit, project, frames, f, variant.others) : []);
        fit.placed.length = mark;
        if (own && rest && consider([...own, ...rest], recipe.length + (variant.others?.length ?? 0))) return best;
      }
    }
    return best;
  }

  // Table layouts: round a point near the middle, along the longest wall or across it.
  const axes = [frames[0], { ...frames[0], u: frames[0].n, n: { x: -frames[0].u.x, y: -frames[0].u.y } }];
  const kit = makeKit(project, frames[0], room.area);
  for (const p of tablePoints(room)) {
    for (const a of axes) {
      const frame = { o: p, u: a.u, n: a.n };
      const pieces = variant.pieces(kit);
      // The table needs room to pull chairs out all round: keep its corners well off the walls.
      const t = pieces[0];
      const tableCat = findCatalogueItem(project, t.id);
      if (!tableCat || !makePlaced(build(tableCat, t, frame), tableCat).poly.every((c) => distanceToPolygonEdges(c, room.inner) >= 700)) continue;
      const mark = fit.placed.length;
      const items = layOut(fit, project, pieces, frame);
      fit.placed.length = mark;
      if (items && consider(items, pieces.length)) return best;
      if (runs >= MAX_RULE_RUNS) return best;
    }
  }
  return best;
}
