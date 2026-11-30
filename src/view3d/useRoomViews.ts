// The Views for one room: which room (the one chosen, else the biggest), its
// three stills, small pictures of them, and "Take photos of this room".

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Level, Project } from '../model/types';
import { detectRooms, type DetectedRoom } from '../geometry/rooms';
import { pickRoom, roomStills, stillCamera, type Still } from './cameraViews';
import { levelObstacles } from './walkPhysics';
import { downloadBlob, PHOTO_WIDTH, photoBridge, takePhoto } from './Photo';
import { miniRooms } from './WalkMiniPlan';
import type { Quality } from './quality';

const slug = (s: string) => s.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'room';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface RoomViews {
  /** Every open room of the floor, and the one the views are for. */
  detected: DetectedRoom[];
  room: DetectedRoom | undefined;
  roomName: string;
  /** Furniture outlines to keep clear of (plan mm). */
  blockers: { x: number; y: number }[][];
  stills: Still[];
  /** Small pictures of the stills, once the scene can draw them (null until then). */
  thumbs: (string | null)[];
  /** Saves one PNG per still; `goTo` moves the camera there first. Resolves to how many were saved. */
  takePhotos: (goTo: (i: number) => void, quality: Quality) => Promise<number>;
}

export function useRoomViews(level: Level, project: Project, roomId: string | null, fullScene: boolean): RoomViews {
  const detected = useMemo(() => detectRooms(level), [level]);
  const stored = level.rooms.find((r) => r.id === roomId);
  const room = useMemo(() => pickRoom(detected, stored), [detected, stored]);
  const roomName = useMemo(() => (room ? (miniRooms(level, [room])[0]?.name ?? 'Room') : ''), [level, room]);
  const blockers = useMemo(() => levelObstacles(level, project).polygons, [level, project]);
  const stills = useMemo(() => (room ? roomStills(level, room, blockers) : []), [level, room, blockers]);

  // Small pictures can only be drawn when the walls are full height (not the overview's cut-away),
  // so they are made while walking or in a still, and kept for the overview.
  const [thumbs, setThumbs] = useState<{ key: string; urls: (string | null)[] }>({ key: '', urls: [] });
  useEffect(() => {
    if (!fullScene || stills.length === 0 || !room) return;
    const t = setTimeout(() => {
      const urls = stills.map((s) => {
        const c = stillCamera(s, level.elevation, 16 / 10);
        return photoBridge.thumb?.(c, 320, 200) ?? null;
      });
      setThumbs({ key: room.key, urls });
    }, 900);
    return () => clearTimeout(t);
  }, [fullScene, stills, room, level.elevation]);

  const takePhotos = useCallback(
    async (goTo: (i: number) => void, quality: Quality) => {
      let saved = 0;
      for (let i = 0; i < stills.length; i++) {
        goTo(i);
        await sleep(800); // let the camera move and the walls fill in before drawing
        const blob = await takePhoto(PHOTO_WIDTH[quality], quality === 'beautiful' ? 4 : 0);
        if (blob) {
          downloadBlob(blob, `${slug(roomName)}-${i + 1}-${slug(stills[i].label)}.png`);
          saved++;
          await sleep(250); // browsers ask before several downloads in a row; keep them apart
        }
      }
      return saved;
    },
    [stills, roomName],
  );

  return { detected, room, roomName, blockers, stills, thumbs: room && thumbs.key === room.key ? thumbs.urls : [], takePhotos };
}
