import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Level } from '../model/types';
import { CUTAWAY_HEIGHT, levelBoundsMm } from './sceneBuild';
import { fitOverview, OVERVIEW_FOV, ROOM_PITCH_DEG, type FitBox } from './overviewFit';

/** A room to look into from above (plan mm), with a counter so asking twice moves the camera twice. */
export interface RoomFrame {
  levelId: string;
  polygon: { x: number; y: number }[];
  n: number;
}

/** The lens of the overview and walk views (vertical field of view, degrees). */
export const DEFAULT_FOV = 60;

/**
 * The overview: a low three-quarter view (about 40 degrees down) fitted to the floor, or to
 * one room when she asked to frame it. Fitting waits for the picture to have a size, and runs
 * again only for a new floor or a new room, so her own orbiting is never undone.
 */
export function OrbitRig({ level, frame, cut, lowest }: { level: Level; frame: RoomFrame | null; cut: boolean; lowest: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const ready = size.width > 0 && size.height > 0;
  const aspect = useRef(1);
  aspect.current = ready ? size.width / size.height : 1;

  useEffect(() => {
    if (!ready) return;
    const room = frame && frame.levelId === level.id && frame.polygon.length > 0 ? frame.polygon : null;
    const top = level.elevation + (cut ? CUTAWAY_HEIGHT : Math.min(level.ceilingHeight, 2400));
    let box: FitBox;
    if (room) {
      const xs = room.map((p) => p.x);
      const ys = room.map((p) => p.y);
      box = { min: { x: Math.min(...xs) - 300, y: Math.min(...ys) - 300 }, max: { x: Math.max(...xs) + 300, y: Math.max(...ys) + 300 }, floor: level.elevation, top };
    } else {
      const b = levelBoundsMm(level);
      // The floors below hang under this one in the picture: keep most of them in frame too.
      box = { min: b?.min ?? { x: 0, y: 0 }, max: b?.max ?? { x: 6000, y: 4000 }, floor: level.elevation - Math.min(1500, Math.max(0, level.elevation - lowest)), top };
    }
    const fit = fitOverview(box, aspect.current, { pitchDeg: room ? ROOM_PITCH_DEG : undefined, minDistance: room ? 3 : 6 });
    camera.fov = OVERVIEW_FOV;
    camera.updateProjectionMatrix();
    camera.position.copy(fit.position);
    camera.lookAt(fit.target);
    if (controls.current) {
      controls.current.target.copy(fit.target);
      controls.current.update();
    }
  }, [level.id, camera, frame?.n, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back to the default lens when the overview closes (Walk and the stills set their own).
  useEffect(
    () => () => {
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
    },
    [camera],
  );
  return <OrbitControls ref={controls} makeDefault maxPolarAngle={Math.PI / 2.02} minDistance={1.5} maxDistance={60} enableDamping />;
}
