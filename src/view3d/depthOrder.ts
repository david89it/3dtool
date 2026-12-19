// Who wins when two surfaces sit in the same plane. A fixed order of "layers", each a polygon
// offset in depth units (negative: nearer, so it wins). Units only, never the slope factor: a
// surface seen at a grazing angle is then never pulled through the wall in front of it.
//
// Steps are at least 4 units apart, because two coplanar triangles can differ by a few units just
// from interpolation, so a gap of 1 or 2 would still flicker.
//
// Order, lowest to highest: floors and ceilings (0, no offset), wall paint (-4 to
// -32, one layer per colour so overlapping wall tops of different colours never fight),
// glass, woodwork (skirting and frames), doors, stairs, furniture and rugs, then overlays drawn
// on the floor (sun-hours heatmap) and on a wall (the selected face).

export const DEPTH = {
  surface: 0,
  wallFirst: -4,
  wallSlots: 8,
  woodwork: -40,
  frame: -40,
  glass: -36,
  door: -48,
  stair: -52,
  piece: -64,
  heatmap: -96,
  faceHighlight: -128,
} as const;

/** The depth layer of a token material (see materials.ts). */
export function tokenDepth(token: string): number {
  switch (token) {
    case 'frame':
      return DEPTH.frame;
    case 'glass':
    case 'doorGlass':
    case 'water':
      return DEPTH.glass;
    case 'door':
    case 'steel':
      return DEPTH.door;
    case 'stair':
      return DEPTH.stair;
    default:
      return DEPTH.piece;
  }
}

const wallSlot = new Map<string, number>();

/** A wall colour's own layer: the first eight colours in use take eight different layers. */
export function wallDepth(id: string): number {
  let slot = wallSlot.get(id);
  if (slot === undefined) {
    slot = wallSlot.size % DEPTH.wallSlots;
    wallSlot.set(id, slot);
  }
  return DEPTH.wallFirst * (slot + 1);
}

/**
 * Near and far planes for a camera. Depth precision is spent mostly close to the near plane, so
 * the near plane is as far out as the view allows: at a distance d from what she looks at nothing
 * relevant is nearer than d / 50 (never under 10 cm, which is closer than the walk collision
 * radius lets her get). `distance` is undefined for walking and stills.
 */
export function depthRange(distance?: number): { near: number; far: number } {
  if (distance === undefined) return { near: 0.1, far: 120 };
  return { near: Math.min(1, Math.max(0.1, distance * 0.02)), far: Math.max(60, distance * 4) };
}
