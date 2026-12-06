// Finds surfaces that would z-fight ("flicker") in 3D: triangles from different materials that
// lie in the same plane, face the same way and overlap. Pure geometry on the built scene, so a
// unit test can keep the flat free of them. A pair is fine when the two materials have different
// polygon offsets (one reliably wins), when they are the same material, or when they only touch.

import * as THREE from 'three';
import type { MeshSpec } from './sceneBuild';

export interface Overlap {
  a: string;
  b: string;
  /** A point on the overlap, world metres. */
  at: [number, number, number];
}

interface Tri {
  mesh: number;
  p: THREE.Vector3[];
  n: THREE.Vector3;
  d: number;
}

const unitsOf = (m: THREE.Material): number => ((m as THREE.MeshStandardMaterial).polygonOffset ? (m as THREE.MeshStandardMaterial).polygonOffsetUnits : 0);

function trianglesOf(mesh: MeshSpec, index: number): Tri[] {
  const pos = mesh.geometry.getAttribute('position');
  const idx = mesh.geometry.index;
  const count = idx ? idx.count : pos.count;
  const out: Tri[] = [];
  for (let i = 0; i < count; i += 3) {
    const p = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k));
    const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    if (n.length() < 1e-9) continue;
    n.normalize();
    out.push({ mesh: index, p, n, d: n.dot(p[0]) });
  }
  return out;
}

/** Do two coplanar triangles share some area (not just an edge or corner)? Separating axis test in the plane. */
function overlap(a: Tri, b: Tri): boolean {
  const axes: THREE.Vector3[] = [];
  for (const t of [a, b]) {
    for (let i = 0; i < 3; i++) {
      const e = new THREE.Vector3().subVectors(t.p[(i + 1) % 3], t.p[i]);
      axes.push(new THREE.Vector3().crossVectors(a.n, e).normalize());
    }
  }
  for (const ax of axes) {
    const pa = a.p.map((v) => v.dot(ax));
    const pb = b.p.map((v) => v.dot(ax));
    // Less than 0.1 mm of overlap counts as touching.
    if (Math.min(...pa) >= Math.max(...pb) - 1e-4 || Math.min(...pb) >= Math.max(...pa) - 1e-4) return false;
  }
  return true;
}

/** Coplanar, same-facing, overlapping triangles of different materials with the same depth offset. */
export function findCoplanarOverlaps(meshes: MeshSpec[], tolM = 0.0005): Overlap[] {
  const buckets = new Map<string, Tri[]>();
  meshes.forEach((m, i) => {
    for (const t of trianglesOf(m, i)) {
      const key = `${Math.round(t.n.x * 20)},${Math.round(t.n.y * 20)},${Math.round(t.n.z * 20)},${Math.round(t.d / (tolM * 2))}`;
      const list = buckets.get(key);
      if (list) list.push(t);
      else buckets.set(key, [t]);
    }
  });
  const found = new Map<string, Overlap>();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (a.mesh === b.mesh) continue;
        const ma = meshes[a.mesh].material;
        const mb = meshes[b.mesh].material;
        if (ma === mb || unitsOf(ma) !== unitsOf(mb)) continue;
        if (a.n.dot(b.n) < 0.99 || Math.abs(a.d - b.d) > tolM) continue;
        if (!overlap(a, b)) continue;
        const k = `${meshes[a.mesh].key}|${meshes[b.mesh].key}`;
        if (!found.has(k)) {
          const c = new THREE.Vector3().add(a.p[0]).add(a.p[1]).add(a.p[2]).divideScalar(3);
          found.set(k, { a: meshes[a.mesh].key, b: meshes[b.mesh].key, at: [c.x, c.y, c.z] });
        }
      }
    }
  }
  return [...found.values()];
}
