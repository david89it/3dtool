// "Is there room for this piece here?" for pieces Claude suggests or a command adds or moves.
// It reuses the rules engine's geometry (wall outlines, door swings, solid parts of furniture)
// so the answer agrees with what the Checks panel would say.

import type { CatalogueItem, Level, PlacedItem, Project, Vec2 } from '../model/types';
import { makeContext, levelGeometry } from '../rules/engine';
import { makePlaced, type RuleContext } from '../rules/context';
import { convexOverlap } from '../rules/poly';
import { matchDetected } from '../geometry/rooms';
import { add, distanceToPolygonEdges, mul, perpL, pointInPolygon } from '../geometry/vec';

/** How far in front of a doorway (each side) is kept clear, mm. */
export const DOORWAY_CLEAR = 600;
/** Grid of small moves tried when a suggested spot does not fit, mm. */
const NUDGES = [25, 50, 100, 150, 200, 300, 400, 600];
const GRID = 100;
const MAX_SPOTS = 1200;

/** Rectangles in front of every door and cased opening, both sides, that furniture must not block. */
function doorwayZones(level: Level, ctx: RuleContext): Vec2[][] {
  const zones: Vec2[][] = [];
  for (const w of level.walls) {
    const o = ctx.geo.joints.outlines.get(w.id);
    if (!o) continue;
    const n = perpL(o.dir);
    const half = w.thickness / 2 + DOORWAY_CLEAR;
    const at = (along: number, across: number) => add(add(o.a, mul(o.dir, along)), mul(n, across));
    for (const op of w.openings) {
      if (op.type !== 'door' && !(op.type === 'opening' && op.sill < 100)) continue;
      zones.push([at(op.offset, -half), at(op.offset + op.width, -half), at(op.offset + op.width, half), at(op.offset, half)]);
    }
  }
  return zones;
}

export class Space {
  private ctx: RuleContext;
  private readonly zones: Vec2[][];
  /** The room's inside outline, or null when pieces may go anywhere the walls allow. */
  readonly inner: Vec2[] | null;

  constructor(
    level: Level,
    project: Pick<Project, 'catalogueOverrides'>,
    roomId: string | null,
    /** Items to leave out, e.g. the one being moved. */
    skipIds: Set<string> = new Set(),
  ) {
    this.ctx = makeContext(level, project);
    if (skipIds.size) this.ctx = this.ctx.withItems(level.items.filter((i) => !skipIds.has(i.id)));
    this.zones = doorwayZones(level, this.ctx);
    const room = roomId ? level.rooms.find((r) => r.id === roomId) : undefined;
    this.inner = room ? (matchDetected(room, levelGeometry(level).rooms)?.inner ?? null) : null;
  }

  private inside(p: Vec2): boolean {
    if (!this.inner) return true;
    return pointInPolygon(p, this.inner) || distanceToPolygonEdges(p, this.inner) < 6;
  }

  /** Why the piece does not fit, or null when it does. */
  problem(item: PlacedItem, cat: CatalogueItem): string | null {
    const p = makePlaced(item, cat);
    if (cat.mount === 'ceiling') return this.inside(p.centre) ? null : 'outside the room';
    if (!p.solids.every((s) => s.every((pt) => this.inside(pt)))) return 'does not fit inside the room';
    if (!p.obstacle) return null; // rugs and the like can lie under other pieces
    if (this.ctx.overlapsSomething(p.solids, new Set())) return 'overlaps a wall or another piece';
    if (this.ctx.geo.doors.some((d) => p.solids.some((s) => convexOverlap(d.sector, s, 1)))) return 'blocks a door swing';
    if (this.zones.some((z) => p.solids.some((s) => convexOverlap(z, s, 1)))) return 'blocks a doorway';
    return null;
  }

  /** Remember a piece that was accepted, so later ones do not overlap it. */
  keep(item: PlacedItem): void {
    this.ctx = this.ctx.withItems([...this.ctx.placed.map((q) => q.item), item]);
  }

  /**
   * The piece where it was asked for, or the nearest small nudge that fits. `far` searches the whole room
   * on a 100 mm grid for the closest free spot (adding a piece "next to the sofa"), also turned a quarter.
   * Returns null when nothing fits.
   */
  place(item: PlacedItem, cat: CatalogueItem, far = false): { item: PlacedItem; nudged: boolean } | null {
    if (!this.problem(item, cat)) return { item, nudged: false };
    for (const r of NUDGES) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const moved = { ...item, pos: { x: item.pos.x + dx * r, y: item.pos.y + dy * r } };
        if (!this.problem(moved, cat)) return { item: moved, nudged: true };
      }
    }
    if (!far || !this.inner) return null;
    const xs = this.inner.map((p) => p.x);
    const ys = this.inner.map((p) => p.y);
    const spots: Vec2[] = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += GRID) for (let y = Math.min(...ys); y <= Math.max(...ys); y += GRID) spots.push({ x, y });
    const d = (p: Vec2) => Math.hypot(p.x - item.pos.x, p.y - item.pos.y);
    spots.sort((a, b) => d(a) - d(b));
    for (const turn of [0, 90]) {
      for (const pos of spots.slice(0, MAX_SPOTS)) {
        const moved = { ...item, pos, rotationDeg: (item.rotationDeg + turn) % 360 };
        if (!this.problem(moved, cat)) return { item: moved, nudged: true };
      }
    }
    return null;
  }
}
