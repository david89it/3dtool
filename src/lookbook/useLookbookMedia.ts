// The pictures for the look-book: for each room a plan crop (2D, with the furniture) and up to
// three stills from the same smart camera the Views panel uses, drawn by the print pack's
// offscreen 3D renderer. One picture at a time so the page stays responsive; a picture that
// cannot be made is null and the page shows a short note instead.

import { useEffect, useState } from 'react';
import type { Project } from '../model/types';
import { canvasApi } from '../editor2d/canvasApi';
import { renderOverview3D } from '../view3d/captureBridge';
import { roomStills, stillCamera } from '../view3d/cameraViews';
import { levelObstacles } from '../view3d/walkPhysics';
import { OFFSCREEN_H, OFFSCREEN_W } from '../view3d/Offscreen3D';
import { activeLevelsResolved } from '../model/schemes';
import type { LookRoom } from './data';

export const PLAN_W = 1000;
export const PLAN_H = 680;
export const STILLS_PER_ROOM = 3;

export interface RoomMedia {
  plan: string | null | undefined;
  /** One per still; undefined while waiting, null when it could not be drawn. */
  stills: (string | null | undefined)[];
  labels: string[];
}

export interface LookbookProgress {
  media: Record<string, RoomMedia>;
  done: number;
  total: number;
  finished: boolean;
}

export function useLookbookMedia(project: Project, rooms: LookRoom[]): LookbookProgress {
  const [media, setMedia] = useState<Record<string, RoomMedia>>({});
  const [done, setDone] = useState(0);
  const total = rooms.length * (1 + STILLS_PER_ROOM);

  useEffect(() => {
    let cancelled = false;
    const patch = (key: string, fn: (m: RoomMedia) => RoomMedia) =>
      setMedia((prev) => ({ ...prev, [key]: fn(prev[key] ?? { plan: undefined, stills: Array(STILLS_PER_ROOM).fill(undefined), labels: [] }) }));
    const tick = () => setDone((n) => n + 1);

    (async () => {
      const levels = activeLevelsResolved(project);
      for (const r of rooms) {
        const level = levels.find((l) => l.id === r.levelId);
        if (!level) continue;
        const plan = await canvasApi
          .renderLevelImage(r.levelId, { width: PLAN_W, height: PLAN_H, pixelRatio: 1.5, focus: r.detected.inner, furniture: true, clean: true })
          .catch(() => null);
        if (cancelled) return;
        patch(r.key, (m) => ({ ...m, plan }));
        tick();
        const stills = roomStills(level, r.detected, levelObstacles(level, project).polygons).slice(0, STILLS_PER_ROOM);
        patch(r.key, (m) => ({ ...m, labels: stills.map((s) => s.label) }));
        for (let i = 0; i < STILLS_PER_ROOM; i++) {
          const still = stills[i];
          const url = still ? await renderOverview3D({ project, levelId: r.levelId, camera: stillCamera(still, level.elevation, OFFSCREEN_W / OFFSCREEN_H) }) : null;
          if (cancelled) return;
          patch(r.key, (m) => ({ ...m, stills: m.stills.map((x, k) => (k === i ? url : x)) }));
          tick();
        }
      }
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [project, rooms]);

  return { media, done, total, finished: done >= total };
}
