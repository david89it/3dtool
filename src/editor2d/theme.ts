import type { WallKind } from '../model/types';

export const COLORS = {
  paper: '#f5f4f1',
  wall: { external: '#3a3d44', party: '#50545c', internal: '#767b84' } satisfies Record<WallKind, string>,
  wallSelected: '#3457d5',
  wallHover: '#6a86e6',
  solid: '#50545c',
  gap: '#f5f4f1',
  glass: '#7fb4d9',
  door: '#60646c',
  glassLeaf: '#5aa8d8',
  glassBlock: '#cfdfe8',
  glassBlockLine: '#7fa2b8',
  screenLine: '#1d1f22',
  roomFills: ['#ecefe9', '#e9edf2', '#f2eee8', '#eeebef', '#e8eeec', '#f0eee4', '#ecebf2'],
  roomSelected: '#dde5fb',
  label: '#1b1c1f',
  labelMuted: '#6b6e75',
  accent: '#3457d5',
  amber: '#c27a14',
  amberBg: '#fff4dc',
  snap: '#e11d48',
  stair: '#8a8f97',
};

export function roomFill(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS.roomFills[h % COLORS.roomFills.length];
}

export const FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
