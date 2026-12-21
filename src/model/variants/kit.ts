// Small building kit for the layout ideas (see index.ts). A Builder works on a COPY of a floor's
// current main layout: it finds walls by position (so a floor she has edited still works), skips a
// step it cannot do and says so, and places real catalogue pieces against walls by their inside faces.

import type { DoorStyle, FloorAngle, HeadShape, FloorPattern, Level, Marker, Opening, OpeningType, PlacedItem, Vec2, Wall, WallInfill, WallKind, Structural } from '../types';
import { cloneLevel } from '../schemes';
import { uid } from '../ids';
import { addWall, defaultWallProps, findWallNear, splitWall, wallEnds } from '../../geometry/wallGraph';
import { detectRooms, syncRooms } from '../../geometry/rooms';
import { dist, dot, norm, perpL, pointInPolygon, projectOnSegment, sub } from '../../geometry/vec';
import { CATALOGUE } from '../../catalogue/items';
import { newPlacedItem, stateNames } from '../../catalogue/catalogue';
import { moduleDims } from '../../catalogue/builders';

export type Side = 'N' | 'E' | 'S' | 'W';
type P = [number, number];
const pt = (p: P): Vec2 => ({ x: p[0], y: p[1] });
const cat = (id: string) => CATALOGUE.find((c) => c.id === id);

/** Rotation that puts an item's back against the wall on this side of the room. */
const ROT: Record<Side, number> = { N: 0, E: 90, S: 180, W: 270 };

/** A palette paint by its plain name ("Warm white" gives its id). */
export const paint = (name: string): string => `paint-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

/** How one room looks: floor, walls, ceiling, woodwork (skirting, doors, frames). Paint ids, finish ids or hex colours. */
export interface RoomLook {
  floor?: string;
  wall?: string;
  ceiling?: string;
  wood?: string;
  pattern?: FloorPattern;
  angle?: FloorAngle;
}

export interface ItemOpts {
  /** Fabric or upholstery colour (hex). */
  tint?: string;
  /** Painted finish colour (hex), for cabinets and tables. */
  finish?: string;
  state?: string;
  w?: number;
  d?: number;
  h?: number;
  /** Raise the piece off the floor by this many mm (a speaker on a USM unit, a projector on the ceiling, a pull-down screen). */
  lift?: number;
  /** Parametric pieces: the USM Haller grid is { cols, rows }. */
  params?: Record<string, number>;
}

export interface WallOpts {
  thickness?: number;
  kind?: WallKind;
  structural?: Structural;
  infill?: WallInfill;
  height?: number;
}

export interface DoorOpts {
  type?: OpeningType;
  style?: DoorStyle;
  glazed?: boolean;
  height?: number;
  head?: HeadShape;
  /** Hinged doors: a point in the room the door swings into. */
  into?: P;
  /** Hinged doors: hinges at the wall's first end (a) or second end (b). */
  hinge?: 'a' | 'b';
}

export class Builder {
  readonly L: Level;
  readonly skipped: string[] = [];

  constructor(main: Level, keep: (it: PlacedItem) => boolean = isFixture) {
    this.L = cloneLevel(main);
    delete this.L.scheme;
    this.L.items = this.L.items.filter(keep);
    this.L.groups = [];
    this.L.markers = [...(this.L.markers ?? [])];
  }

  skip(what: string): false {
    this.skipped.push(what);
    return false;
  }

  /** The wall under a point (an end counts), or undefined. */
  wallAt(p: P, tol = 80): Wall | undefined {
    let best: Wall | undefined;
    let bd = tol;
    for (const w of this.L.walls) {
      const [a, b] = wallEnds(this.L, w);
      const d = projectOnSegment(pt(p), a, b).dist;
      if (d <= bd) {
        bd = d;
        best = w;
      }
    }
    return best;
  }

  /** Split the wall that passes through p, if p is inside it. */
  private cutAt(p: P, tol = 40): void {
    const hit = findWallNear(this.L, pt(p), tol);
    if (hit) splitWall(this.L, hit.wall.id, hit.point);
  }

  /** The pieces of wall lying along a to b (a straight run), after cutting the walls at both ends. */
  span(a: P, b: P, tol = 80): Wall[] {
    this.cutAt(a);
    this.cutAt(b);
    const A = pt(a);
    const B = pt(b);
    const out: Wall[] = [];
    for (const w of this.L.walls) {
      const [p, q] = wallEnds(this.L, w);
      if (dist(p, q) < 1) continue;
      const near = (x: Vec2) => projectOnSegment(x, A, B);
      if (near(p).dist <= tol && near(q).dist <= tol && near(p).t >= -0.02 && near(p).t <= 1.02 && near(q).t >= -0.02 && near(q).t <= 1.02) out.push(w);
    }
    return out;
  }

  /** Take out the wall along a to b. Returns false (and says so) when there is no wall there. */
  removeSpan(a: P, b: P, label: string): boolean {
    const ws = this.span(a, b);
    if (!ws.length) return this.skip(`${label}: no wall found there, so it was left alone.`);
    const ids = new Set(ws.map((w) => w.id));
    this.L.walls = this.L.walls.filter((w) => !ids.has(w.id));
    this.pruneNodes();
    return true;
  }

  private pruneNodes(): void {
    const used = new Set<string>();
    for (const w of this.L.walls) {
      used.add(w.a);
      used.add(w.b);
    }
    this.L.nodes = this.L.nodes.filter((n) => used.has(n.id));
  }

  /** Change the walls along a to b (thickness, infill, height, structure). */
  restyleSpan(a: P, b: P, opts: WallOpts, label: string): Wall[] {
    const ws = this.span(a, b);
    if (!ws.length) {
      this.skip(`${label}: no wall found there.`);
      return [];
    }
    for (const w of ws) applyWall(w, opts);
    return ws;
  }

  /** Draw a new wall from a to b. Returns the wall pieces. */
  wall(a: P, b: P, opts: WallOpts = {}): Wall[] {
    const kind = opts.kind ?? 'internal';
    const base = defaultWallProps(kind);
    const ids = addWall(this.L, pt(a), pt(b), { ...base, thickness: opts.thickness ?? base.thickness, structural: opts.structural ?? 'nonLoadBearing' });
    const ws = this.L.walls.filter((w) => ids.includes(w.id));
    for (const w of ws) applyWall(w, { infill: opts.infill, height: opts.height });
    return ws;
  }

  /** A door or cased opening centred at `centre` on the wall that passes through it. */
  door(centre: P, width: number, o: DoorOpts = {}): Opening | undefined {
    const w = this.wallAt(centre);
    if (!w) {
      this.skip(`Opening at ${Math.round(centre[0])}, ${Math.round(centre[1])}: no wall found there.`);
      return undefined;
    }
    const [a, b] = wallEnds(this.L, w);
    const along = projectOnSegment(pt(centre), a, b).t * dist(a, b);
    const type = o.type ?? 'door';
    const op: Opening = {
      id: uid('o'),
      type,
      offset: Math.round(along - width / 2),
      width,
      height: o.height ?? 2100,
      sill: 0,
    };
    if (o.style) op.style = o.style;
    if (o.glazed) op.glazed = true;
    if (o.head && o.head !== 'square') op.head = o.head;
    if (type === 'door' && (!o.style || o.style === 'hinged')) {
      const d = norm(sub(b, a));
      const into = pt(o.into ?? [centre[0], centre[1]]);
      const side = dot(sub(into, pt(centre)), perpL(d)) > 0 ? 'left' : 'right';
      op.swing = { hinge: o.hinge === 'b' ? 'end' : 'start', side, angle: 90 };
    }
    w.openings.push(op);
    w.openings.sort((p, q) => p.offset - q.offset);
    return op;
  }

  /** Remove every opening of a wall whose centre is near p (a door we are replacing). */
  clearOpeningsAt(p: P, tol = 400): void {
    const w = this.wallAt(p);
    if (!w) return;
    const [a, b] = wallEnds(this.L, w);
    const along = projectOnSegment(pt(p), a, b).t * dist(a, b);
    w.openings = w.openings.filter((o) => Math.abs(o.offset + o.width / 2 - along) > tol);
  }

  /** The door at p (any style), for changing its swing or style. */
  openingAt(p: P, tol = 500): Opening | undefined {
    const w = this.wallAt(p);
    if (!w) return undefined;
    const [a, b] = wallEnds(this.L, w);
    const along = projectOnSegment(pt(p), a, b).t * dist(a, b);
    return w.openings.find((o) => along >= o.offset - tol && along <= o.offset + o.width + tol);
  }

  /** Make the swing of the door at p go the other way (same hinge end). */
  flipSwing(p: P): void {
    const o = this.openingAt(p);
    if (!o?.swing) {
      this.skip('A door that should swing the other way was not found.');
      return;
    }
    o.swing = { ...o.swing, side: o.swing.side === 'left' ? 'right' : 'left' };
  }

  // ---- furniture ----

  /** Put a catalogue piece by its centre. */
  item(id: string, x: number, y: number, rot = 0, o: ItemOpts = {}): PlacedItem | undefined {
    const c = cat(id);
    if (!c) {
      this.skip(`Catalogue piece ${id} is missing.`);
      return undefined;
    }
    const it = newPlacedItem(c, { x, y }, rot);
    // A state only changes how the piece is drawn: `dims` and `pos` stay those of its first (folded) state, as in the app,
    // so the open size is not applied twice.
    if (o.state && stateNames(c).includes(o.state)) it.state = o.state;
    if (o.tint) it.tint = o.tint;
    if (o.finish) it.finish = o.finish;
    if (o.w) it.dims.w = o.w;
    if (o.d) it.dims.d = o.d;
    if (o.h) it.dims.h = o.h;
    if (o.params || o.lift) it.params = { ...it.params, ...o.params, ...(o.lift ? { lift: o.lift } : {}) };
    this.L.items.push(it);
    return it;
  }

  /**
   * Put a piece with its back on a wall. `face` is the inside face of that wall (a y for N and S, an
   * x for W and E); `along` is where the piece's centre is along the wall.
   */
  against(side: Side, face: number, along: number, id: string, o: ItemOpts = {}): PlacedItem | undefined {
    const c = cat(id);
    if (!c) return this.item(id, 0, 0);
    // The back goes on the wall in the folded state; an open state grows forward from there (see footprintCentre).
    const base = stateNames(c).length ? c.states![stateNames(c)[0]].dims : c.defaultDims;
    const d = o.d ?? base.d;
    const reach = side === 'N' ? d / 2 : side === 'S' ? -d / 2 : side === 'W' ? d / 2 : -d / 2;
    const x = side === 'N' || side === 'S' ? along : face + reach;
    const y = side === 'N' || side === 'S' ? face + reach : along;
    return this.item(id, x, y, ROT[side], o);
  }

  /** A USM Haller unit of `cols` x `rows` modules with its back on a wall (750 wide, 750 high and 370 deep per module). */
  usm(side: Side, face: number, along: number, cols: number, rows: number, o: ItemOpts = {}): PlacedItem | undefined {
    const dims = moduleDims(cols, rows);
    return this.against(side, face, along, 'modular-storage', { ...o, w: dims.w, d: dims.d, h: dims.h, params: { cols, rows } });
  }

  /** A run of pieces along a wall, each as [catalogue id, width], starting at `start` along the wall. Returns where it ends. */
  run(side: Side, face: number, start: number, parts: [string, number, ItemOpts?][]): number {
    let at = start;
    for (const [id, w, o] of parts) {
      if (id !== '-') this.against(side, face, at + w / 2, id, { ...o, w: o?.w ?? (isFlexible(id) ? w : undefined) });
      at += w;
    }
    return at;
  }

  /** A pin on the plan. */
  marker(at: P, text: string): void {
    const m: Marker = { id: uid('m'), pos: pt(at), text };
    this.L.markers!.push(m);
  }

  /** Replace the "IDEA:" pin (the one-sentence summary of the layout) with another, for a layout that builds on an earlier one. */
  retitle(at: P, text: string): void {
    this.L.markers = (this.L.markers ?? []).filter((m) => !m.text.startsWith('IDEA:'));
    this.marker(at, `IDEA: ${text}`);
  }

  /** Give the room that contains a point a name. */
  name(at: P, name: string): boolean {
    syncRooms(this.L);
    const d = detectRooms(this.L).find((r) => !r.solid && pointInPolygon(pt(at), r.inner));
    const room = d && this.L.rooms.find((r) => r.boundary.join('|') === d.nodeIds.join('|'));
    if (!room) return this.skip(`Could not name the room at ${Math.round(at[0])}, ${Math.round(at[1])}.`);
    room.name = name;
    return true;
  }

  /** Dress the room that contains a point: its floor, walls, ceiling and woodwork. Says so when no room is there. */
  look(at: P, look: RoomLook): boolean {
    syncRooms(this.L);
    const d = detectRooms(this.L).find((r) => !r.solid && pointInPolygon(pt(at), r.inner));
    const room = d && this.L.rooms.find((r) => r.boundary.join('|') === d.nodeIds.join('|'));
    if (!room) return this.skip(`Could not dress the room at ${Math.round(at[0])}, ${Math.round(at[1])}.`);
    if (look.floor) room.floorFinish = look.floor;
    if (look.wall) room.wallFinish = look.wall;
    if (look.ceiling) room.ceilingFinish = look.ceiling;
    if (look.wood) room.woodworkColor = look.wood;
    if (look.pattern) room.floorPattern = look.pattern;
    if (look.angle !== undefined) room.floorAngle = look.angle;
    return true;
  }

  /** Paint one face of the wall under `wallPt`: the face that looks towards `toward`. */
  accent(wallPt: P, toward: P, colour: string): boolean {
    const w = this.wallAt(wallPt);
    if (!w) return this.skip(`Accent wall at ${Math.round(wallPt[0])}, ${Math.round(wallPt[1])}: no wall found there.`);
    const [a, b] = wallEnds(this.L, w);
    const side = dot(sub(pt(toward), pt(wallPt)), perpL(norm(sub(b, a)))) > 0 ? 'L' : 'R';
    w.faces = { ...w.faces, [side]: colour };
    return true;
  }

  /** Tidy up: find the rooms again after wall changes. */
  finish(): { level: Level; skipped: string[] } {
    syncRooms(this.L);
    if (this.skipped.length) {
      const at = this.L.nodes[0]?.pos ?? { x: 0, y: 0 };
      this.marker([at.x + 300, at.y + 300], `Some steps of this idea were left out because this floor has changed: ${this.skipped.join(' ')}`);
    }
    return { level: this.L, skipped: this.skipped };
  }
}

function applyWall(w: Wall, o: WallOpts): void {
  if (o.thickness !== undefined) w.thickness = o.thickness;
  if (o.structural !== undefined) w.structural = o.structural;
  if (o.infill) w.infill = o.infill;
  if (o.height !== undefined) w.height = o.height;
  delete w.estimated;
}

/** Pieces whose width can be set to fit a run. */
function isFlexible(id: string): boolean {
  const r = cat(id)?.resizable;
  return !!r?.w;
}

/** What survives into an idea: the building itself (chimney breasts, radiators, boilers). Furniture does not. */
export function isFixture(it: PlacedItem): boolean {
  return cat(it.catalogueId)?.category === 'structure';
}

/** Chairs round a rectangular table centred at (cx, cy) whose long side runs along x: `perSide` on each long side, optional ends. */
export function seatTable(b: Builder, cx: number, cy: number, w: number, d: number, perSide: number, ends = false): void {
  const gap = 90;
  const span = w / perSide;
  for (let i = 0; i < perSide; i++) {
    const x = cx - w / 2 + span * (i + 0.5);
    b.item('chair-dining', x, cy - d / 2 - 260 + gap, 0); // north side, facing the table
    b.item('chair-dining', x, cy + d / 2 + 260 - gap, 180); // south side
  }
  if (ends) {
    b.item('chair-dining', cx - w / 2 - 260 + gap, cy, 270);
    b.item('chair-dining', cx + w / 2 + 260 - gap, cy, 90);
  }
}

/** Chairs round a round table. */
export function seatRound(b: Builder, cx: number, cy: number, dia: number, n = 4): void {
  const r = dia / 2 + 260 - 90;
  const spots: [number, number, number][] = [
    [cx, cy - r, 0],
    [cx + r, cy, 90],
    [cx, cy + r, 180],
    [cx - r, cy, 270],
  ];
  for (const [x, y, rot] of spots.slice(0, n)) b.item('chair-dining', x, y, rot);
}

/** The x of the vertical wall nearest a point (so a layout follows a wall that has been measured and moved). Falls back to `dflt`. */
export function verticalWallX(b: Builder, near: [number, number], dflt: number, tol = 250): number {
  const w = b.wallAt(near, tol);
  if (!w) return dflt;
  const [p, q] = wallEnds(b.L, w);
  return Math.abs(p.x - q.x) < 2 ? Math.round(p.x) : dflt;
}

/** The y range of the chimney breast on the left wall that lies nearest to `aroundY`, from the breast pieces in the level. Falls back to `dflt`. */
export function breastRange(L: Level, aroundY: number, dflt: [number, number]): [number, number] {
  let best: [number, number] | undefined;
  let bd = Infinity;
  for (const it of L.items) {
    if (it.catalogueId !== 'chimney-breast' || it.pos.x > 600) continue;
    const r: [number, number] = [it.pos.y - it.dims.w / 2, it.pos.y + it.dims.w / 2];
    const d = Math.abs((r[0] + r[1]) / 2 - aroundY);
    if (d < bd) {
      bd = d;
      best = r;
    }
  }
  return best ? [Math.round(best[0]), Math.round(best[1])] : dflt;
}
