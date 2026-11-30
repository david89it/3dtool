import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { stillCamera, type Still } from './cameraViews';
import { DEFAULT_FOV } from './OrbitRig';

/** A still to hold the camera at: where, and which floor it is on. `n` makes asking twice work twice. */
export interface StillGoal {
  still: Still;
  floorMm: number;
  n: number;
}

/**
 * A fixed camera at one of a room's stills. The lens follows the picture's shape so the view is
 * 65 degrees across whatever the window size.
 */
export function StillRig({ goal }: { goal: StillGoal }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    if (size.width < 1 || size.height < 1) return;
    const c = stillCamera(goal.still, goal.floorMm, size.width / size.height);
    camera.rotation.order = 'XYZ';
    camera.position.set(...c.position);
    camera.lookAt(...c.target);
    camera.fov = c.fovV;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }, [goal.n, camera, size.width, size.height]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      camera.fov = DEFAULT_FOV;
      camera.updateProjectionMatrix();
    },
    [camera],
  );
  return null;
}
