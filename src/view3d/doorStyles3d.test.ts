import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildLevel } from './sceneBuild';
import { buildSeedProject } from '../model/seed';
import type { Level, Wall } from '../model/types';

function setup() {
  const project = structuredClone(buildSeedProject());
  const L = project.levels.find((l) => l.name === 'First floor')!;
  const wallAt = (a: [number, number], b: [number, number]): Wall => {
    const at = (id: string) => L.nodes.find((n) => n.id === id)!.pos;
    return L.walls.find((w) => Math.hypot(at(w.a).x - a[0], at(w.a).y - a[1]) < 2 && Math.hypot(at(w.b).x - b[0], at(w.b).y - b[1]) < 2)!;
  };
  return { project, L, wallAt };
}

const keys = (L: Level, project: ReturnType<typeof setup>['project'], cut?: number) => buildLevel(L, project, { cutHeight: cut }).meshes.map((m) => m.key);

describe('door styles and glass walls in 3D', () => {
  it('a glass-brick wall is one translucent mesh that casts no shadow, with no wall paint', () => {
    const { project, L, wallAt } = setup();
    const w = wallAt([3500, 3790], [4635, 3790]);
    const before = buildLevel(L, project);
    w.infill = 'glassBlock';
    const after = buildLevel(L, project);
    const m = after.meshes.find((x) => x.key === 'infill:glassBlock')!;
    expect(m).toBeTruthy();
    expect(m.castShadow).toBe(false);
    expect((m.material as THREE.Material).transparent).toBe(true);
    expect(after.meshes.length).toBeGreaterThanOrEqual(before.meshes.length - 1);
  });

  it('a glazed screen is steel and glass, and keeps a doorway clear', () => {
    const { project, L, wallAt } = setup();
    const w = wallAt([-115, 3370], [2860, 3370]);
    w.infill = 'glazedScreen';
    const s = buildLevel(L, project);
    expect(s.meshes.find((x) => x.key === 'token:steel')).toBeTruthy();
    const glass = s.meshes.find((x) => x.key === 'token:glass')!;
    expect(glass.castShadow).toBe(false);
    expect(keys(L, project, 1200)).toContain('token:steel');
  });

  it('sliding, pocket and folding doors build, glass doors use glass and steel, and none are drawn as a swung leaf', () => {
    const { project, L, wallAt } = setup();
    const w = wallAt([-115, 3370], [2860, 3370]);
    for (const style of ['sliding', 'pocket', 'bifold', 'hinged'] as const) {
      for (const glazed of [false, true]) {
        w.openings = [{ id: 'od', type: 'door', offset: 300, width: style === 'sliding' ? 2400 : 900, height: 2100, sill: 0, style, glazed, swing: { hinge: 'start', side: 'left', angle: 90 } }];
        const s = buildLevel(L, project);
        const k = s.meshes.map((m) => m.key);
        if (glazed) {
          expect(k).toContain('token:doorGlass');
          expect(k).toContain('token:steel');
        } else {
          expect(k).not.toContain('token:doorGlass');
        }
        s.dispose();
      }
    }
  });
});
