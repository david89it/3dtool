// A 3D renderer that is never on screen, for the print pack. It owns its own
// WebGL canvas (so it works whether or not the 3D view is open, and never
// touches the camera or settings she is using there) and draws one picture at
// a time on request: one floor of any project, from above at an angle with the
// walls cut away to 1.2 m. The pack mounts it, lazily, only while it is open.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { depthRange } from './depthOrder';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Project } from '../model/types';
import { activeLevelsResolved } from '../model/schemes';
import { LevelMesh } from './LevelMesh';
import { CUTAWAY_HEIGHT, levelBoundsMm, MM } from './sceneBuild';
import { view3dBridge, type OverviewRequest } from './captureBridge';
import { fitOverview, OVERVIEW_FOV } from './overviewFit';
import { SoftGround } from './SoftGround';

export const OFFSCREEN_W = 1200;
export const OFFSCREEN_H = 646; // same shape as the plan pictures (1040 x 560)
/** Longest one picture may take before the pack gives up on it. */
const JOB_TIMEOUT_MS = 20_000;
/** Frames to let pass so the floors have been built and drawn before the capture. */
const SETTLE_FRAMES = 3;

interface Job {
  id: number;
  req: OverviewRequest;
  finish: (url: string | null) => void;
}

/** Where the camera goes: the same low three-quarter view, fitted to the floor, as the overview in 3D. */
export function overviewCamera(project: Pick<Project, 'levels' | 'activeSchemes'>, levelId: string) {
  const level = activeLevelsResolved(project).find((l) => l.id === levelId) ?? project.levels.find((l) => l.id === levelId);
  if (!level) return null;
  const b = levelBoundsMm(level);
  const min = b?.min ?? { x: 0, y: 0 };
  const max = b?.max ?? { x: 6000, y: 4000 };
  const fit = fitOverview({ min, max, floor: level.elevation, top: level.elevation + CUTAWAY_HEIGHT }, OFFSCREEN_W / OFFSCREEN_H, { minDistance: 6 });
  return { level, centre: fit.target, position: fit.position, min, max };
}

/** Draws the job's floor (and the floors below it), then captures once it has settled. */
function Shot({ job }: { job: Job }) {
  const { project, levelId } = job.req;
  const cam = overviewCamera(project, levelId);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const frames = useRef(0);
  const done = useRef(false);

  useLayoutEffect(() => {
    if (!cam) return;
    const own = job.req.camera;
    (camera as THREE.PerspectiveCamera).fov = own ? own.fovV : OVERVIEW_FOV;
    const range = depthRange(own ? undefined : cam.position.distanceTo(cam.centre));
    (camera as THREE.PerspectiveCamera).near = range.near;
    (camera as THREE.PerspectiveCamera).far = range.far;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    if (own) {
      camera.position.set(...own.position);
      camera.lookAt(new THREE.Vector3(...own.target));
    } else {
      camera.position.copy(cam.position);
      camera.lookAt(cam.centre);
    }
    camera.updateMatrixWorld();
  }, [cam, camera, job.req.camera]);

  useFrame(({ scene }) => {
    if (done.current) return;
    if (!cam) {
      done.current = true;
      job.finish(null);
      return;
    }
    frames.current += 1;
    if (frames.current < SETTLE_FRAMES) return;
    done.current = true;
    try {
      gl.render(scene, camera);
      job.finish(gl.domElement.toDataURL('image/png'));
    } catch {
      job.finish(null);
    }
  });

  if (!cam) return null;
  const { level, centre, min, max } = cam;
  const visible = activeLevelsResolved(project).filter((l) => l.elevation <= level.elevation + 1);
  return (
    <>
      <color attach="background" args={['#ece8e1']} />
      {/* Soft sky light and one warm sun, as in the 3D view (without the slow image-based fill). */}
      <hemisphereLight args={['#f6f4ef', '#e6dfd3', 1.5]} />
      <ambientLight intensity={job.req.camera ? 0.7 : 0.3} />
      <directionalLight position={[centre.x + 14, centre.y + 22, centre.z + 12]} intensity={2.2} color="#fff4e2" />
      {visible.map((L) => (
        <LevelMesh
          key={L.id}
          level={L}
          project={project}
          lightsOn={false}
          cutHeight={!job.req.camera && (L.id === level.id || L.elevation >= level.elevation - 1) ? CUTAWAY_HEIGHT : undefined}
        />
      ))}
      <SoftGround min={[min.x * MM, min.y * MM]} max={[max.x * MM, max.y * MM]} y={Math.min(...visible.map((l) => l.elevation)) * MM} />
    </>
  );
}

export function Offscreen3D() {
  const [job, setJob] = useState<Job | null>(null);
  const pending = useRef<Job | null>(null);
  const counter = useRef(0);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    const render = (req: OverviewRequest) => {
      const next = chain.current.then(
        () =>
          new Promise<string | null>((resolve) => {
            let settled = false;
            const timer = setTimeout(() => finish(null), JOB_TIMEOUT_MS);
            const finish = (url: string | null) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              pending.current = null;
              setJob(null);
              resolve(url);
            };
            const j: Job = { id: ++counter.current, req, finish };
            pending.current = j;
            setJob(j);
          }),
      );
      chain.current = next.catch(() => undefined);
      return next;
    };
    view3dBridge.renderer = render;
    return () => {
      if (view3dBridge.renderer === render) view3dBridge.renderer = null;
      pending.current?.finish(null);
    };
  }, []);

  return (
    <div
      aria-hidden
      data-testid="offscreen-3d"
      style={{ position: 'fixed', left: -100000, top: 0, width: OFFSCREEN_W, height: OFFSCREEN_H, pointerEvents: 'none' }}
    >
      <Canvas
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: 60, near: 0.1, far: 120, position: [8, 12, 14] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 0.85;
        }}
      >
        {job && <Shot key={job.id} job={job} />}
      </Canvas>
    </div>
  );
}
