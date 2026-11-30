// The first-run tour: short steps that wait for her to do the thing. Each step looks at a
// small snapshot of the app (taken from the store), so "did she do it?" is a pure function
// and easy to test. The card itself is src/ui/Tour.tsx.

import type { Mode, Selection } from '../model/store';
import type { Project } from '../model/types';

/** What the tour needs to know about the app at one moment. */
export interface TourSnap {
  mode: Mode;
  levelId: string;
  levelCount: number;
  selection: Selection;
  rooms: number;
  /** Furniture pieces across all floors. */
  items: number;
  /** Ids of the pieces, and where they stand and face: moving or turning one changes `layout` only. */
  itemIds: string;
  layout: string;
  /** Room and wall finishes across all floors. */
  finishes: string;
  connected: boolean;
}

export function snapOf(
  s: { mode: Mode; levelId: string; selection: Selection; project: Project },
  connected: boolean,
): TourSnap {
  const levels = s.project.levels;
  const items = levels.flatMap((l) => l.items);
  return {
    mode: s.mode,
    levelId: s.levelId,
    levelCount: levels.length,
    selection: s.selection,
    rooms: levels.reduce((n, l) => n + l.rooms.length, 0),
    items: items.length,
    itemIds: items.map((i) => i.id).join(','),
    layout: items.map((i) => `${Math.round(i.pos.x)},${Math.round(i.pos.y)},${i.rotationDeg},${i.dims.w},${i.dims.d}`).join(';'),
    finishes: JSON.stringify(
      levels.map((l) => [l.rooms.map((r) => [r.floorFinish, r.wallFinish, r.ceilingFinish, r.woodworkColor, r.floorPattern, r.floorAngle]), l.walls.map((w) => w.faces)]),
    ),
    connected,
  };
}

export interface TourStep {
  id: 'floor' | 'draw' | 'room' | 'starter' | 'move' | 'finish' | '3d' | 'claude';
  title: string;
  body: string;
  /** What she is asked to do, as a short line under the text. */
  ask: string;
  /** CSS selectors of the control the card points at: the first one on the page wins. */
  target: string[];
  /** Keep the card in the bottom corner (the target opens menus the card would cover). */
  corner?: boolean;
  /** Switch to this mode when the step starts. */
  mode?: Mode;
  /** Already true when the step arrives (e.g. only one floor): it is skipped. */
  skip?: (s: TourSnap) => boolean;
  /** Has she done it? `from` is the snapshot when the step began. */
  done: (s: TourSnap, from: TourSnap) => boolean;
  /** The last step is a choice, not a task. */
  optional?: boolean;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'floor',
    title: 'Pick a floor',
    body: 'Each floor has its own plan. The tabs at the top move between them.',
    ask: 'Tap a different floor.',
    target: ['nav[aria-label="Floors"]'],
    corner: true,
    mode: 'plan',
    skip: (s) => s.levelCount < 2,
    done: (s, from) => s.levelId !== from.levelId,
  },
  {
    id: 'draw',
    title: 'Draw your first room',
    body: 'Choose “Draw walls” and click four corners, then click the first one again to close the room. Lines snap straight.',
    ask: 'Close a room.',
    target: ['[data-tour="draw-walls"]'],
    mode: 'plan',
    skip: (s) => s.rooms > 0,
    done: (s) => s.rooms > 0,
  },
  {
    id: 'room',
    title: 'Tap a room',
    body: 'Furnish & finish is for furniture and finishes. Tap inside a room to see what you can do with it.',
    ask: 'Tap a room on the plan.',
    target: ['[data-testid="plan-canvas"]'],
    mode: 'furnish',
    done: (s) => s.selection?.kind === 'room',
  },
  {
    id: 'starter',
    title: 'Furnish it',
    body: 'Try a “Start this room” layout in the panel, or search for a sofa and drop it on the plan. Nothing is final: you can undo it.',
    ask: 'Use a starter, or add a piece of furniture.',
    target: ['[data-tour="start-room"]', '[data-tour="furnish-search"]'],
    done: (s, from) => s.items > from.items,
  },
  {
    id: 'move',
    title: 'Move it around',
    body: 'Drag a piece to move it. Its corner handle turns it, and the arrow keys nudge it.',
    ask: 'Drag or rotate a piece.',
    target: ['[data-testid="plan-canvas"]'],
    done: (s, from) => s.itemIds === from.itemIds && s.layout !== from.layout,
  },
  {
    id: 'finish',
    title: 'Change the floor',
    body: 'Select a room, then pick a new floor under Finishes. The wall colours are there too.',
    ask: 'Pick a different floor finish.',
    target: ['.room-finishes', '[data-testid="plan-canvas"]'],
    done: (s, from) => s.finishes !== from.finishes,
  },
  {
    id: '3d',
    title: 'See it in 3D',
    body: 'Open 3D, then try Walk to stand in a room, or Views for three good stills. “Take photos of this room” saves them.',
    ask: 'Open 3D.',
    target: ['[data-tour="mode-3d"]'],
    done: (s) => s.mode === '3d',
  },
  {
    id: 'claude',
    title: 'Connect Claude (optional)',
    body: 'Describe a room and Claude furnishes it for you to preview. It needs your own Claude key, kept only in this browser.',
    ask: '',
    target: ['[data-testid="app-menu"]'],
    optional: true,
    done: (s) => s.connected,
  },
];

/** The step to show after `index`, skipping steps that are already true; null when the tour is over. */
export function nextStep(index: number, snap: TourSnap): number | null {
  for (let i = index + 1; i < TOUR_STEPS.length; i++) {
    const skip = TOUR_STEPS[i].skip;
    if (!skip || !skip(snap)) return i;
  }
  return null;
}

/** The first step to show when the tour starts. */
export const firstStep = (snap: TourSnap): number | null => nextStep(-1, snap);
