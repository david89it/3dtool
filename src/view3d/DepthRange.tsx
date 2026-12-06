import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { depthRange } from './depthOrder';

/** Keeps the camera's near and far planes as tight as the view allows (see depthRange), which is what stops far surfaces from flickering. */
export function DepthRange({ orbit }: { orbit: boolean }) {
  useFrame(({ camera, controls }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const target = (controls as unknown as { target?: THREE.Vector3 } | null)?.target;
    const { near, far } = depthRange(orbit && target ? cam.position.distanceTo(target) : undefined);
    if (Math.abs(cam.near - near) > 1e-3 || Math.abs(cam.far - far) > 1e-3) {
      cam.near = near;
      cam.far = far;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}
