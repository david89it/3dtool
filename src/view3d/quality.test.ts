import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { classifyDevice, FPS_SAMPLES, fpsVerdict, PROFILES, SLOW_FPS, useQuality } from './quality';
import { boxProjectUVs } from './uvProject';

describe('quality profiles', () => {
  it('Beautiful turns on the expensive effects and Fast does not', () => {
    expect(PROFILES.fast.ao).toBe(false);
    expect(PROFILES.fast.bevelMm).toBe(0);
    expect(PROFILES.beautiful.ao).toBe(true);
    expect(PROFILES.beautiful.shadowMap).toBeGreaterThan(PROFILES.fast.shadowMap);
  });
});

describe('automatic quality: the device', () => {
  it('a desktop with a mouse and a normal GPU gets Beautiful', () => {
    expect(classifyDevice({ coarsePointer: false, maxTouchPoints: 0, platform: 'MacIntel', cores: 10, gpu: 'Apple M2' }).quality).toBe('beautiful');
    expect(classifyDevice({}).quality).toBe('beautiful');
  });
  it('a touch screen or an iPad (which says it is a Mac) gets Fast', () => {
    expect(classifyDevice({ coarsePointer: true }).quality).toBe('fast');
    expect(classifyDevice({ platform: 'MacIntel', maxTouchPoints: 5 }).quality).toBe('fast');
    expect(classifyDevice({ platform: 'MacIntel', maxTouchPoints: 0 }).quality).toBe('beautiful');
  });
  it('software or weak graphics, little memory and slow processors get Fast', () => {
    expect(classifyDevice({ gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))' }).quality).toBe('fast');
    expect(classifyDevice({ gpu: 'llvmpipe (LLVM 15)' }).quality).toBe('fast');
    expect(classifyDevice({ gpu: 'Mali-T720' }).quality).toBe('fast');
    expect(classifyDevice({ deviceMemory: 2 }).quality).toBe('fast');
    expect(classifyDevice({ cores: 2 }).quality).toBe('fast');
  });
  it('test automation gets Fast, and says why', () => {
    expect(classifyDevice({ webdriver: true })).toEqual({ quality: 'fast', reason: 'automated browser' });
  });
});

describe('automatic quality: the frame rate', () => {
  it('drops a slow Beautiful view to Fast, once enough samples are in', () => {
    expect(fpsVerdict([10, 12, 11, 9], 'beautiful')).toBe('fast');
    expect(fpsVerdict([10, 12], 'beautiful')).toBe('beautiful'); // too early to judge
    expect(fpsVerdict(Array(FPS_SAMPLES).fill(SLOW_FPS - 1), 'beautiful')).toBe('fast');
  });
  it('keeps a smooth view, ignores one stutter, and never goes up by itself', () => {
    expect(fpsVerdict([60, 58, 59, 61], 'beautiful')).toBe('beautiful');
    expect(fpsVerdict([60, 5, 59, 61], 'beautiful')).toBe('beautiful');
    expect(fpsVerdict([60, 60, 60, 60], 'fast')).toBe('fast');
  });
});

describe('automatic quality: the setting', () => {
  beforeEach(() => useQuality.getState().setMode('auto'));

  it('Auto samples the frame rate and drops to Fast when slow (after two warm-up readings)', () => {
    useQuality.setState({ quality: 'beautiful', mode: 'auto' });
    const { sampleFps } = useQuality.getState();
    for (const f of [5, 6, 10, 11, 10, 9]) sampleFps(f);
    expect(useQuality.getState().quality).toBe('fast');
    expect(useQuality.getState().reason).toMatch(/slowly/);
  });

  it('a manual choice is kept and is not overridden by the frame rate', () => {
    useQuality.getState().setMode('beautiful');
    for (const f of [5, 5, 5, 5, 5, 5, 5]) useQuality.getState().sampleFps(f);
    expect(useQuality.getState().quality).toBe('beautiful');
    expect(useQuality.getState().mode).toBe('beautiful');
    useQuality.getState().setMode('auto');
    expect(useQuality.getState().mode).toBe('auto');
  });

  it('a weak graphics chip reported by the 3D context lowers Auto', () => {
    useQuality.setState({ quality: 'beautiful', mode: 'auto' });
    useQuality.getState().noteGpu('Google SwiftShader');
    expect(useQuality.getState().quality).toBe('fast');
  });
});

describe('boxProjectUVs', () => {
  it('gives UVs in metres from world position', () => {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    g.translate(2, 0.5, 3);
    boxProjectUVs(g);
    const uv = g.getAttribute('uv');
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(nor.getY(i)) > 0.9) {
        expect(uv.getX(i)).toBeCloseTo(pos.getX(i));
        expect(uv.getY(i)).toBeCloseTo(pos.getZ(i));
      }
    }
  });
});
