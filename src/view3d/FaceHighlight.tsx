import { useMemo } from 'react';
import type { Level } from '../model/types';
import type { FaceSel } from './FinishPanel';
import { MM } from './sceneBuild';
import { DEPTH } from './depthOrder';
import { wallDir } from './wallProfile';

/** A thin tinted sheet over the selected wall face, drawn only while a face is selected (never on hover). */
export function FaceHighlight({ level, face, cut }: { level: Level; face: FaceSel; cut?: number }) {
  const wall = level.walls.find((w) => w.id === face.wallId);
  const spec = useMemo(() => {
    if (!wall) return null;
    const { a, d, length } = wallDir(level, wall);
    if (length < 1) return null;
    const h = Math.min(wall.height ?? level.ceilingHeight, cut ?? Infinity);
    const sign = face.side === 'L' ? 1 : -1;
    const n = { x: -d.y * sign, y: d.x * sign };
    const off = wall.thickness / 2 + 4;
    const mid = { x: a.x + d.x * (length / 2) + n.x * off, y: a.y + d.y * (length / 2) + n.y * off };
    return {
      position: [mid.x * MM, (level.elevation + h / 2) * MM, mid.y * MM] as [number, number, number],
      // The plane's normal (+z) must point out of the face: yaw so +z maps to (n.x, n.y) in (x, z).
      rotationY: Math.atan2(n.x, n.y),
      size: [length * MM, h * MM] as [number, number],
    };
  }, [level, wall, face.side, cut]);
  if (!spec) return null;
  return (
    <mesh position={spec.position} rotation={[0, spec.rotationY, 0]} raycast={() => null} renderOrder={5}>
      <planeGeometry args={spec.size} />
      <meshBasicMaterial color="#2563eb" transparent opacity={0.28} depthWrite={false} polygonOffset polygonOffsetFactor={0} polygonOffsetUnits={DEPTH.faceHighlight} />
    </mesh>
  );
}
