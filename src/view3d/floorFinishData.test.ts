import { describe, expect, it } from 'vitest';
import { FLOOR_FINISHES, findFinish } from './finishes';
import { floorFinishPixels, hasFloorBump, hasFloorPixels, tileGrid } from './floorFinishData';

const WOOD = new Set(['timber', 'herringbone', 'chevron']);
const N = 256;

function spread(a: Uint8ClampedArray, channel: number): number {
  let sum = 0;
  let sq = 0;
  const px = a.length / 4;
  for (let i = 0; i < px; i++) {
    const v = a[i * 4 + channel];
    sum += v;
    sq += v * v;
  }
  const m = sum / px;
  return Math.sqrt(Math.max(0, sq / px - m * m));
}

describe('floor finishes carry a texture, not a flat colour', () => {
  it('every non-wood floor has a bump map, and the made ones have varied colour and height', () => {
    for (const f of FLOOR_FINISHES) {
      if (WOOD.has(f.kind)) continue;
      expect(hasFloorBump(f), f.id).toBe(true);
      if (!hasFloorPixels(f)) continue; // encaustic is drawn as a picture with a grout bump
      const px = floorFinishPixels(f, N)!;
      expect(spread(px.color, 0), `${f.id} colour`).toBeGreaterThan(4);
      expect(spread(px.height, 0), `${f.id} height`).toBeGreaterThan(8);
    }
  });

  it('is seeded: the same finish gives the same pixels', () => {
    const f = findFinish('floor-concrete', FLOOR_FINISHES)!;
    const a = Uint8ClampedArray.from(floorFinishPixels(f, N)!.color);
    floorFinishPixels(findFinish('floor-sisal', FLOOR_FINISHES)!, N); // evict the one-entry cache
    expect(Uint8ClampedArray.from(floorFinishPixels(f, N)!.color)).toEqual(a);
  });

  it('tiles are laid at their real size: grey 600 x 600, white 300 x 300', () => {
    const grey = findFinish('floor-tile-grey', FLOOR_FINISHES)!;
    const white = findFinish('floor-tile-white', FLOOR_FINISHES)!;
    expect(grey.tileM / tileGrid(grey)).toBeCloseTo(0.6);
    expect(white.tileM / tileGrid(white)).toBeCloseTo(0.3);
    // The grout is a dark line on the tile edge, and the tile face is lighter.
    for (const f of [grey, white]) {
      const px = floorFinishPixels(f, N)!;
      const mid = (N / tileGrid(f) / 2) | 0; // middle of a tile
      const at = (x: number, y: number) => px.color[(y * N + x) * 4];
      expect(at(0, mid), f.id).toBeLessThan(at(mid, mid));
      expect(at(mid, 0), f.id).toBeLessThan(at(mid, mid));
    }
  });
});
