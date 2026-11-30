// "Save a photo": draws the view she is looking at once more, much larger,
// with the full ambient-occlusion pass and extra smoothing, and hands back a
// PNG. It runs on the live canvas (so it matches the view exactly) and puts
// the canvas back the way it was afterwards, so the screen never flickers to
// a different size for longer than the one frame the picture takes.

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { makeComposer } from './postfx';

/** Width in pixels of a saved photo for each quality level. */
export const PHOTO_WIDTH = { fast: 1920, beautiful: 3840 } as const;

export interface PhotoRequest {
  width: number;
  msaa: number;
  /** Resolves to a PNG, or null when the picture could not be made. */
  done: (png: Blob | null) => void;
}

/** A camera to draw a small picture from (world metres). */
export interface ThumbSpec {
  position: [number, number, number];
  target: [number, number, number];
  fovV: number;
}

/** Set by <PhotoRig/> while the 3D view is open. */
export const photoBridge: {
  shoot: ((req: PhotoRequest) => void) | null;
  /** A small JPEG data URL of the scene from another camera, drawn off screen (no flicker). Null if it could not be made. */
  thumb: ((spec: ThumbSpec, width: number, height: number) => string | null) | null;
} = { shoot: null, thumb: null };

/** Save the file under a name she will recognise; the browser may ask where to put it. */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

export function PhotoRig() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const shoot = async (req: PhotoRequest) => {
      const prevSize = gl.getSize(new THREE.Vector2());
      const prevRatio = gl.getPixelRatio();
      let rig: ReturnType<typeof makeComposer> | null = null;
      try {
        const aspect = prevSize.x / Math.max(1, prevSize.y);
        const width = Math.min(req.width, gl.capabilities.maxTextureSize);
        const height = Math.max(1, Math.round(width / aspect));
        gl.setPixelRatio(1);
        gl.setSize(width, height, false);
        rig = makeComposer(gl, scene, camera, width, height, { msaa: req.msaa, aoSamples: 32 });
        rig.composer.render();
        req.done(await toBlob(gl.domElement));
      } catch {
        req.done(null);
      } finally {
        rig?.composer.dispose();
        rig?.ao.dispose();
        gl.setPixelRatio(prevRatio);
        gl.setSize(prevSize.x, prevSize.y, false);
      }
    };
    // Small pictures for the Views buttons: drawn into a render target, so the screen never changes.
    const thumb = (spec: ThumbSpec, width: number, height: number): string | null => {
      let rt: THREE.WebGLRenderTarget | null = null;
      const prev = gl.getRenderTarget();
      try {
        const cam = new THREE.PerspectiveCamera(spec.fovV, width / height, 0.05, 300);
        cam.position.set(...spec.position);
        cam.lookAt(...spec.target);
        cam.updateMatrixWorld(true);
        rt = new THREE.WebGLRenderTarget(width, height);
        rt.texture.colorSpace = THREE.SRGBColorSpace;
        gl.setRenderTarget(rt);
        gl.render(scene, cam);
        const px = new Uint8Array(width * height * 4);
        gl.readRenderTargetPixels(rt, 0, 0, width, height, px);
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const img = ctx.createImageData(width, height);
        for (let y = 0; y < height; y++) img.data.set(px.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
        ctx.putImageData(img, 0, 0);
        return c.toDataURL('image/jpeg', 0.82);
      } catch {
        return null;
      } finally {
        gl.setRenderTarget(prev);
        rt?.dispose();
      }
    };
    photoBridge.shoot = (req) => void shoot(req);
    photoBridge.thumb = thumb;
    return () => {
      photoBridge.shoot = null;
      photoBridge.thumb = null;
    };
  }, [gl, scene, camera]);
  return null;
}

/** Ask the open 3D view for a photo. Resolves to null when 3D is not open or drawing failed. */
export function takePhoto(width: number, msaa: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (!photoBridge.shoot) return resolve(null);
    photoBridge.shoot({ width, msaa, done: resolve });
  });
}
