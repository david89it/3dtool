// The overview camera: a low three-quarter view (about 40 degrees down), pulled
// back just far enough that the whole floor fits the picture with a little air
// around it. Pure maths on three.js vectors, so it is tested without a browser.

import * as THREE from 'three';

export const OVERVIEW_PITCH_DEG = 40;
export const ROOM_PITCH_DEG = 45;
export const OVERVIEW_YAW_DEG = 20;
export const OVERVIEW_FOV = 50;

export interface FitBox {
  /** Plan mm. */
  min: { x: number; y: number };
  max: { x: number; y: number };
  /** Floor height and the height the walls are cut at, mm. */
  floor: number;
  top: number;
}

export interface FittedCamera {
  position: THREE.Vector3;
  target: THREE.Vector3;
  distance: number;
}

/** Where to put the camera so the whole box sits inside the picture (`margin` 0.88 leaves 6% air on each side). */
export function fitOverview(
  box: FitBox,
  aspect: number,
  opts: { pitchDeg?: number; yawDeg?: number; fov?: number; margin?: number; minDistance?: number } = {},
): FittedCamera {
  const pitch = ((opts.pitchDeg ?? OVERVIEW_PITCH_DEG) * Math.PI) / 180;
  const yaw = ((opts.yawDeg ?? OVERVIEW_YAW_DEG) * Math.PI) / 180;
  const fov = opts.fov ?? OVERVIEW_FOV;
  const margin = opts.margin ?? 0.88;
  const M = 0.001;
  const target = new THREE.Vector3(((box.min.x + box.max.x) / 2) * M, (box.floor * 0.7 + box.top * 0.3) * M, ((box.min.y + box.max.y) / 2) * M);
  const corners: THREE.Vector3[] = [];
  for (const x of [box.min.x, box.max.x])
    for (const z of [box.min.y, box.max.y])
      for (const y of [box.floor, box.top]) corners.push(new THREE.Vector3(x * M, y * M, z * M));
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const cam = new THREE.PerspectiveCamera(fov, Math.max(0.3, aspect), 0.05, 500);
  const fits = (d: number) => {
    cam.position.copy(target).addScaledVector(dir, d);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    return corners.every((c) => {
      const p = c.clone().project(cam);
      return Math.abs(p.x) <= margin && Math.abs(p.y) <= margin && p.z < 1;
    });
  };
  let lo = 1;
  let hi = 300;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  const distance = Math.max(opts.minDistance ?? 3, hi);
  return { position: target.clone().addScaledVector(dir, distance), target, distance };
}
