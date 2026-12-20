// First-person walking: keys or a touch joystick move you at walking pace,
// the mouse (pointer lock) or a finger drag looks around. Walls and
// furniture stop you; stairs carry you between floors.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Level, Project, Vec2 } from '../model/types';
import { add, mul } from '../geometry/vec';
import { eyeHeightFor, floorHeightAt, headroomAllows, levelObstacles, levelUnderFeet, resolveCollision, stairRamps, WALK_SPEED, type Obstacles } from './walkPhysics';
import { slopeZones, zoneHeightAt, type SlopeZone } from '../geometry/roof';
import { biggestRoom, MM } from './sceneBuild';
import { DEFAULT_FOV } from './OrbitRig';

const scratch = new THREE.Vector3();

/** Shared with the touch joystick overlay. */
export const touchInput = {
  move: { x: 0, y: 0 }, // x = right, y = forward, each -1..1
  look: { dx: 0, dy: 0 }, // accumulated finger drag in pixels
};

export const walkState = {
  pos: { x: 0, y: 0 } as Vec2,
  feet: 0,
  levelId: '',
  /** Which way you face (radians; forward at yaw t is (-sin t, -cos t) on the plan), for the mini-plan. */
  yaw: 0,
};

const KEYS: Record<string, [number, number]> = {
  KeyW: [1, 0],
  ArrowUp: [1, 0],
  KeyS: [-1, 0],
  ArrowDown: [-1, 0],
  KeyA: [0, -1],
  ArrowLeft: [0, -1],
  KeyD: [0, 1],
  ArrowRight: [0, 1],
};

interface Props {
  levels: Level[];
  project: Project;
  startLevel: Level;
  touch: boolean;
  onLevelChange: (levelId: string) => void;
  /** Stand here, facing there (plan mm), instead of in the biggest room. A new `n` moves the walker again. */
  spawn?: { stand: Vec2; face: Vec2; n: number } | null;
}

/** Vertical field of view (degrees) that shows about 90 degrees across at this aspect ratio, kept between 60 and 80. */
export function walkFov(aspect: number): number {
  const v = (2 * Math.atan(Math.tan(Math.PI / 4) / aspect) * 180) / Math.PI;
  return Math.min(80, Math.max(60, v));
}

export function WalkRig({ levels, project, startLevel, touch, onLevelChange, spawn }: Props) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  // A natural, roomy lens for walking: about 90 degrees across, whatever the window shape (vertical 60 to 80 degrees).
  useEffect(() => {
    const lens = camera as THREE.PerspectiveCamera;
    lens.fov = walkFov(size.width / Math.max(1, size.height));
    lens.updateProjectionMatrix();
    return () => {
      lens.fov = DEFAULT_FOV;
      lens.updateProjectionMatrix();
    };
  }, [camera, size.width, size.height]);
  const keys = useRef(new Set<string>());
  const look = useRef({ yaw: 0, pitch: 0 });

  const ramps = useMemo(() => stairRamps(levels), [levels]);
  const obstacles = useMemo(() => {
    const m = new Map<string, Obstacles>();
    for (const L of levels) m.set(L.id, levelObstacles(L, project));
    return m;
  }, [levels, project]);

  // Sloped ceilings (a loft): your eyes may not go through the roof, and you cannot walk where it is too low to stand.
  const zones = useMemo(() => {
    const m = new Map<string, SlopeZone[]>();
    for (const L of levels) m.set(L.id, slopeZones(L));
    return m;
  }, [levels]);
  const headroomAt = (p: Vec2, feet: number): number | undefined => {
    const L = levelUnderFeet(feet, levels);
    const h = L ? zoneHeightAt(zones.get(L.id) ?? [], p) : undefined;
    return h === undefined || !L ? undefined : L.elevation + h - feet;
  };

  // Start in the middle of the current floor's biggest room, looking along it.
  useEffect(() => {
    const room = biggestRoom(startLevel);
    walkState.pos = spawn ? { ...spawn.stand } : room ? { ...room.label } : { x: 0, y: 0 };
    walkState.feet = startLevel.elevation;
    walkState.levelId = startLevel.id;
    const lens = camera as THREE.PerspectiveCamera;
    lens.fov = walkFov(size.width / Math.max(1, size.height));
    lens.updateProjectionMatrix();
    camera.rotation.order = 'YXZ';
    // Forward at yaw t is (-sin t, -cos t) on the plan.
    const yaw = spawn ? Math.atan2(-(spawn.face.x - spawn.stand.x), -(spawn.face.y - spawn.stand.y)) : 0;
    camera.rotation.set(0, yaw, 0);
    look.current = { yaw, pitch: 0 };
    walkState.yaw = yaw;
    camera.position.set(walkState.pos.x * MM, (walkState.feet + eyeHeightFor(headroomAt(walkState.pos, walkState.feet))) * MM, walkState.pos.y * MM);
    // On entering Walk, and again when "Walk in here" sends a new place to stand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawn?.n]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (KEYS[e.code]) {
        keys.current.add(e.code);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    if (touch && (touchInput.look.dx || touchInput.look.dy)) {
      look.current.yaw -= touchInput.look.dx * 0.005;
      look.current.pitch = Math.max(-1.3, Math.min(1.3, look.current.pitch - touchInput.look.dy * 0.005));
      touchInput.look.dx = 0;
      touchInput.look.dy = 0;
      camera.rotation.set(look.current.pitch, look.current.yaw, 0, 'YXZ');
    }
    let fwd = touchInput.move.y;
    let right = touchInput.move.x;
    for (const k of keys.current) {
      const v = KEYS[k];
      if (v) {
        fwd += v[0];
        right += v[1];
      }
    }
    if (fwd !== 0 || right !== 0) {
      const dir = camera.getWorldDirection(scratch);
      const fl = Math.hypot(dir.x, dir.z) || 1;
      const f = { x: dir.x / fl, y: dir.z / fl };
      const r = { x: -f.y, y: f.x };
      let mv = add(mul(f, fwd), mul(r, right));
      const ml = Math.hypot(mv.x, mv.y);
      if (ml > 1) mv = mul(mv, 1 / ml);
      const here = levelUnderFeet(walkState.feet, levels);
      const obs = here ? obstacles.get(here.id) : undefined;
      const target = add(walkState.pos, mul(mv, WALK_SPEED * dt));
      const next = obs ? resolveCollision(target, obs) : target;
      if (headroomAllows(headroomAt(walkState.pos, walkState.feet), headroomAt(next, walkState.feet))) walkState.pos = next;
    }
    walkState.feet = floorHeightAt(walkState.pos, walkState.feet, levels, ramps);
    camera.position.set(walkState.pos.x * MM, (walkState.feet + eyeHeightFor(headroomAt(walkState.pos, walkState.feet))) * MM, walkState.pos.y * MM);
    walkState.yaw = camera.rotation.y;
    const now = levelUnderFeet(walkState.feet, levels);
    if (now && now.id !== walkState.levelId) {
      walkState.levelId = now.id;
      onLevelChange(now.id);
    }
  });

  return touch ? null : <PointerLockControls selector=".view3d-stage canvas" />;
}
