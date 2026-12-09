// The overview's "ground": no big grey slab, only a soft contact shadow under
// the flat, so it rests on the page instead of floating or sitting on a hard
// shadow. The sun's shadows still fall on the floors inside; they just no
// longer run off the model onto a ground plane.

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/** A blurred dark rounded rectangle on a transparent canvas. */
function shadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  // Draw the rectangle far off to the left and keep only its blurred shadow.
  ctx.shadowColor = 'rgba(48, 40, 32, 1)';
  ctx.shadowOffsetX = 1000;
  ctx.fillStyle = '#000';
  // A wide soft pool, then a tighter darker one hugging the walls, so every floor is ringed by shade.
  ctx.shadowBlur = 38;
  ctx.fillRect(-1000 + 64, 64, 128, 128);
  ctx.shadowBlur = 9;
  ctx.fillRect(-1000 + 64, 64, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** `min` and `max` are the flat's footprint in world metres; `y` is the lowest floor. */
export function SoftGround({ min, max, y }: { min: [number, number]; max: [number, number]; y: number }) {
  const tex = useMemo(shadowTexture, []);
  useEffect(() => () => tex?.dispose(), [tex]);
  if (!tex) return null;
  const w = max[0] - min[0];
  const d = max[1] - min[1];
  // The texture's solid core is half its width; blow it up so the core matches the footprint with a margin.
  const k = 2.1;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[(min[0] + max[0]) / 2, y - 0.03, (min[1] + max[1]) / 2]} renderOrder={-1} raycast={() => null}>
      <planeGeometry args={[w * k, d * k]} />
      <meshBasicMaterial map={tex} transparent opacity={0.5} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
