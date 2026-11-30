import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { fitOverview, OVERVIEW_FOV, OVERVIEW_PITCH_DEG, type FitBox } from './overviewFit';

const box: FitBox = { min: { x: 0, y: 0 }, max: { x: 8000, y: 5000 }, floor: 2950, top: 4150 };

function cameraFor(aspect: number) {
  const f = fitOverview(box, aspect);
  const cam = new THREE.PerspectiveCamera(OVERVIEW_FOV, aspect, 0.05, 500);
  cam.position.copy(f.position);
  cam.lookAt(f.target);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return { f, cam };
}

describe('overview camera', () => {
  it('looks down at 35 to 45 degrees', () => {
    expect(OVERVIEW_PITCH_DEG).toBeGreaterThanOrEqual(35);
    expect(OVERVIEW_PITCH_DEG).toBeLessThanOrEqual(45);
    const f = fitOverview(box, 16 / 9);
    const down = Math.asin((f.position.y - f.target.y) / f.distance) * (180 / Math.PI);
    expect(down).toBeCloseTo(OVERVIEW_PITCH_DEG, 1);
  });

  it('fits every corner of the floor in the picture, with air around it', () => {
    for (const aspect of [16 / 9, 1, 0.6]) {
      const { cam } = cameraFor(aspect);
      for (const x of [0, 8])
        for (const z of [0, 5])
          for (const y of [2.95, 4.15]) {
            const p = new THREE.Vector3(x, y, z).project(cam);
            expect(Math.abs(p.x)).toBeLessThanOrEqual(0.9);
            expect(Math.abs(p.y)).toBeLessThanOrEqual(0.9);
          }
    }
  });

  it('is fitted: it fills most of the picture rather than a corner of it', () => {
    const { cam } = cameraFor(16 / 9);
    let maxX = 0;
    let maxY = 0;
    for (const x of [0, 8])
      for (const z of [0, 5]) {
        const p = new THREE.Vector3(x, 2.95, z).project(cam);
        maxX = Math.max(maxX, Math.abs(p.x));
        maxY = Math.max(maxY, Math.abs(p.y));
      }
    expect(Math.max(maxX, maxY)).toBeGreaterThan(0.75);
  });

  it('pulls back further for a bigger flat', () => {
    const big = fitOverview({ ...box, max: { x: 16000, y: 10000 } }, 16 / 9);
    expect(big.distance).toBeGreaterThan(fitOverview(box, 16 / 9).distance * 1.6);
  });
});
