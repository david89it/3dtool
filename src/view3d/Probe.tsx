import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useQuality } from './quality';

declare global {
  interface Window {
    /** Dev only: hold the 3D camera at a still: eye and look-at in plan mm plus height above the floor (mm). */
    __flatplanStill?: (eye: { x: number; y: number; h: number }, look: { x: number; y: number; h: number }, fovH?: number) => void;
    __flatplan3d?: {
      ready: boolean;
      fps: number;
      /** Dev only: the camera's depth planes (metres). */
      near: number;
      far: number;
      camera: { x: number; y: number; z: number };
      view: string;
      /** Dev only: point the camera (radians) for screenshots. */
      look: (yaw: number, pitch: number) => void;
      /** Dev only: where the orbit camera looks (world metres). */
      target?: { x: number; y: number; z: number };
      /** Dev only: put the orbit camera at a position looking at a target (world metres). Used by scripts/flicker-probe.mjs. */
      place: (pos: [number, number, number], target: [number, number, number]) => void;
    };
  }
}

/**
 * Counts frames once a second. The reading feeds automatic quality (a slow Beautiful view
 * drops to Fast), and in dev builds it fills the test hook `window.__flatplan3d`.
 */
export function Probe({ view }: { view: string }) {
  const frames = useRef(0);
  const since = useRef(performance.now());
  const fps = useRef(0);
  useFrame(({ camera, controls }) => {
    frames.current += 1;
    const now = performance.now();
    if (now - since.current >= 1000) {
      fps.current = (frames.current * 1000) / (now - since.current);
      frames.current = 0;
      since.current = now;
      useQuality.getState().sampleFps(fps.current);
    }
    if (import.meta.env.DEV) {
      window.__flatplan3d = {
        ready: true,
        fps: Math.round(fps.current),
        near: (camera as THREE.PerspectiveCamera).near,
        far: (camera as THREE.PerspectiveCamera).far,
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        view,
        look: (yaw, pitch) => camera.rotation.set(pitch, yaw, 0, 'YXZ'),
        target: (controls as { target?: THREE.Vector3 } | null)?.target
          ? { x: (controls as unknown as { target: THREE.Vector3 }).target.x, y: (controls as unknown as { target: THREE.Vector3 }).target.y, z: (controls as unknown as { target: THREE.Vector3 }).target.z }
          : undefined,
        place: (pos, target) => {
          camera.position.set(...pos);
          const c = controls as unknown as { target: THREE.Vector3; update: () => void } | null;
          if (c) {
            c.target.set(...target);
            c.update();
          } else camera.lookAt(...target);
        },
      };
    }
  });
  return null;
}
