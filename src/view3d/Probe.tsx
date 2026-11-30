import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useQuality } from './quality';

declare global {
  interface Window {
    __flatplan3d?: {
      ready: boolean;
      fps: number;
      camera: { x: number; y: number; z: number };
      view: string;
      /** Dev only: point the camera (radians) for screenshots. */
      look: (yaw: number, pitch: number) => void;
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
  useFrame(({ camera }) => {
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
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        view,
        look: (yaw, pitch) => camera.rotation.set(pitch, yaw, 0, 'YXZ'),
      };
    }
  });
  return null;
}
