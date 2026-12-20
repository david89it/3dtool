import { create } from 'zustand';
import type { FurnitureClipboard } from './clipboard';
import { applyPatches, enablePatches, produceWithPatches, type Draft, type Patch } from 'immer';
import type { Id, Level, OpeningType, Project, Vec2, WallKind } from './types';
import type { UnitSystem } from './units';
import { pushEntry, type HistoryEntry } from './history';
import { syncRooms } from '../geometry/rooms';
import { clampOpenings } from '../geometry/wallGraph';
import { activeLevels, withActive } from './schemes';
import { autoSnapshot, noteChange, setVersionWarn } from './versionJobs';
import { pruneGroups } from './groups';
import { followMountedItems } from './mounted';

enablePatches();

/** Plan (walls, doors, rooms), Furnish and finish, and 3D. Checks and Budget are overlays, not modes. */
export type Mode = 'plan' | 'furnish' | '3d';
export type Tool =
  | 'select'
  | 'draw'
  | 'calibrate'
  | 'moveImage'
  | 'placeOpening'
  | 'placeItem'
  // Notes on the plan (a text note, a measured line, an arrow).
  | 'placeNote'
  | 'placeMeasure'
  | 'placeArrow';
export type Selection =
  | { kind: 'wall'; id: Id }
  | { kind: 'room'; id: Id }
  | { kind: 'marker'; id: Id }
  | { kind: 'note'; id: Id }
  | { kind: 'node'; id: Id }
  | { kind: 'opening'; id: Id }
  | { kind: 'item'; id: Id }
  // EXTENSION (multi-select): several pieces of furniture at once (Shift-click,
  // a selection box, or a whole group). Always 2 or more ids; one piece is
  // `{ kind: 'item' }`. See src/model/groups.ts.
  | { kind: 'items'; ids: Id[] }
  | null;

/** Preview of a furniture item being placed. */
export interface ItemGhost {
  catalogueId: string;
  pos: Vec2;
  rotationDeg: number;
  mountedTo?: { wallId: Id; offset: number };
  /** Size and parameters when the piece fits itself to something (a surround to an opening). */
  dims?: { w: number; d: number; h: number };
  params?: Record<string, number>;
  ok: boolean;
  reason?: string;
}

/** Preview of an opening being placed: where it would land, or why it can't. */
export type OpeningGhost =
  | { ok: true; type: OpeningType; wallId: Id; offset: number; width: number }
  | { ok: false; type: OpeningType; at: Vec2; reason: string };

/** Items and walls an advice issue is about, outlined on the plan. */
export interface Highlight {
  itemIds: Id[];
  wallIds: Id[];
  issueId?: string;
}

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'warn';
  /** A button on the message, e.g. "Undo" after a delete. */
  action?: { label: string; run: () => void };
}

interface Gesture {
  base: Project;
  patches: Patch[];
  inverse: Patch[];
  recipe?: (level: Draft<Level>) => void;
}

export interface AppState {
  ready: boolean;
  project: Project;
  levelId: Id;
  mode: Mode;
  tool: Tool;
  selection: Selection;
  units: UnitSystem;
  showMarkers: boolean;
  drawKind: WallKind;
  placeType: OpeningType;
  ghost: OpeningGhost | null;
  placeItemId: string;
  itemGhost: ItemGhost | null;
  showAllClearances: boolean;
  highlight: Highlight | null;
  settingsOpen: boolean;
  /** First-run tour: the step showing, or null when closed. */
  tourStep: number | null;
  shortcutsOpen: boolean;
  /** "Ask Claude for advice" switched on in Settings (kept in this browser). */
  adviceEnabled: boolean;
  /** An API key is saved in this browser (the key itself is never kept in the store). */
  adviceKeySaved: boolean;
  past: HistoryEntry[];
  future: HistoryEntry[];
  gesture: Gesture | null;
  toasts: Toast[];
  /** Furniture copied with Copy, waiting for Paste. App-level: not saved, not part of undo. */
  clipboard: FurnitureClipboard | null;
  /** Counts deliberate loads (open a file, restore a version, start again), so autosave knows she chose to replace the plan. */
  loadSeq: number;

  loadProject: (p: Project, opts?: { keepLevel?: boolean }) => void;
  commit: (label: string, recipe: (draft: Draft<Project>) => void) => void;
  editLevel: (label: string, recipe: (level: Draft<Level>) => void) => void;
  beginGesture: () => void;
  updateGesture: (recipe: (level: Draft<Level>) => void) => void;
  /** `finish` runs once more on top of the last update, e.g. to join a dropped corner. */
  endGesture: (label: string, finish?: (level: Draft<Level>) => void) => void;
  cancelGesture: () => void;
  undo: () => void;
  redo: () => void;
  setLevel: (id: Id) => void;
  setMode: (m: Mode) => void;
  setTool: (t: Tool) => void;
  select: (s: Selection) => void;
  setUnits: (u: UnitSystem) => void;
  setShowMarkers: (v: boolean) => void;
  setDrawKind: (k: WallKind) => void;
  armPlacement: (t: OpeningType) => void;
  setGhost: (g: OpeningGhost | null) => void;
  armItem: (catalogueId: string) => void;
  setItemGhost: (g: ItemGhost | null) => void;
  setShowAllClearances: (v: boolean) => void;
  setHighlight: (h: Highlight | null) => void;
  setSettingsOpen: (v: boolean) => void;
  setTourStep: (n: number | null) => void;
  setShortcutsOpen: (v: boolean) => void;
  setAdviceState: (v: { enabled?: boolean; keySaved?: boolean }) => void;
  /**
   * Save the plan as it is now, as an automatic version, before a big change
   * ("deleting a wall"). Runs in the background and never blocks the edit.
   */
  snapshotBefore: (reason: string) => void;
  toast: (text: string, tone?: Toast['tone'], action?: Toast['action']) => void;
  dismissToast: (id: number) => void;
  setClipboard: (c: FurnitureClipboard | null) => void;
}

const emptyProject: Project = { version: 1, name: 'Untitled', levels: [], catalogueOverrides: [] };

function levelIndex(p: Project, id: Id): number {
  return p.levels.findIndex((l) => l.id === id);
}

/** Geometry edits always end by tidying openings and re-finding rooms. */
function tidy(level: Draft<Level>): void {
  clampOpenings(level as Level);
  syncRooms(level as Level);
  pruneGroups(level as Level);
}

function selectionStillValid(p: Project, levelId: Id, s: Selection): Selection {
  if (!s) return null;
  const L = p.levels.find((l) => l.id === levelId);
  if (!L) return null;
  if (s.kind === 'items') {
    const ids = s.ids.filter((id) => L.items.some((i) => i.id === id));
    if (ids.length === s.ids.length) return s;
    return ids.length === 0 ? null : ids.length === 1 ? { kind: 'item', id: ids[0] } : { kind: 'items', ids };
  }
  const ok =
    (s.kind === 'wall' && L.walls.some((w) => w.id === s.id)) ||
    (s.kind === 'room' && L.rooms.some((r) => r.id === s.id)) ||
    (s.kind === 'marker' && (L.markers ?? []).some((m) => m.id === s.id)) ||
    (s.kind === 'note' && (L.notes ?? []).some((m) => m.id === s.id)) ||
    (s.kind === 'node' && L.nodes.some((n) => n.id === s.id)) ||
    (s.kind === 'opening' && L.walls.some((w) => w.openings.some((o) => o.id === s.id))) ||
    (s.kind === 'item' && L.items.some((i) => i.id === s.id));
  return ok ? s : null;
}

let toastSeq = 0;

/** "Remove x" and "Delete x" steps are announced as "Removed x" / "Deleted x" with an Undo button. */
export function deletedWording(label: string): string | null {
  const m = /^(Remove|Delete) (.+)$/.exec(label);
  return m ? `${m[1]}d ${m[2]}` : null;
}

/** A floor id that exists in `p`: the preferred one, else the one she is on, else the first floor showing. */
function validLevelId(p: Project, preferred: Id, current: Id): Id {
  if (p.levels.some((l) => l.id === preferred)) return preferred;
  if (p.levels.some((l) => l.id === current)) return current;
  return activeLevels(p)[0]?.id ?? p.levels[0]?.id ?? '';
}

/** Apply patches, or return undefined if they no longer fit the plan (never throws). */
function tryApply(project: Project, patches: Patch[]): Project | undefined {
  try {
    return applyPatches(project, patches);
  } catch {
    return undefined;
  }
}

/** History that cannot be applied is dropped rather than crashing; the plan itself is untouched. */
function dropHistory(set: (p: Partial<AppState>) => void, get: () => AppState): void {
  set({ past: [], future: [] });
  get().toast('That step could not be undone, so the undo list was cleared. Your plan is unchanged.', 'warn');
}

export const useStore = create<AppState>()((set, get) => ({
  ready: false,
  project: emptyProject,
  levelId: '',
  mode: 'plan',
  tool: 'select',
  selection: null,
  units: 'metric',
  showMarkers: true,
  drawKind: 'internal',
  placeType: 'door',
  ghost: null,
  placeItemId: '',
  itemGhost: null,
  showAllClearances: false,
  highlight: null,
  settingsOpen: false,
  tourStep: null,
  shortcutsOpen: false,
  adviceEnabled: false,
  adviceKeySaved: false,
  past: [],
  future: [],
  gesture: null,
  toasts: [],
  clipboard: null,
  loadSeq: 0,

  loadProject: (p, opts) => {
    const keep = opts?.keepLevel && p.levels.some((l) => l.id === get().levelId);
    // Open on the main living floor if there is one, otherwise the busiest floor.
    const shown = activeLevels(p);
    const first =
      shown.find((l) => /first floor/i.test(l.name)) ??
      [...shown].sort((a, b) => b.rooms.length - a.rooms.length || b.walls.length - a.walls.length)[0];
    set({
      ready: true,
      project: p,
      levelId: keep ? get().levelId : (first?.id ?? ''),
      selection: null,
      past: [],
      future: [],
      gesture: null,
      loadSeq: get().loadSeq + 1,
    });
  },

  commit: (label, recipe) => {
    const { project, levelId, past } = get();
    const [next, patches, inverse] = produceWithPatches(project, recipe);
    if (patches.length === 0) return;
    noteChange(project);
    const entry: HistoryEntry = { label, levelId, patches, inverse };
    set({
      project: next,
      past: pushEntry(past, entry),
      future: [],
      selection: selectionStillValid(next, levelId, get().selection),
    });
    const said = deletedWording(label);
    if (said) {
      // "Removed 3-seat sofa · Undo". Undo only acts while that delete is still the latest step.
      get().toast(said, 'info', {
        label: 'Undo',
        run: () => {
          const last = get().past[get().past.length - 1];
          if (last === entry) get().undo();
          else get().toast('You have made other changes since. Use the Undo list (the arrow beside Undo) to go back further.');
        },
      });
    }
  },

  editLevel: (label, recipe) => {
    const { levelId } = get();
    const base = get().project.levels.find((l) => l.id === levelId);
    get().commit(label, (draft) => {
      const i = levelIndex(draft as Project, levelId);
      if (i < 0) return;
      recipe(draft.levels[i]);
      if (base) followMountedItems(base, draft.levels[i] as Level);
      tidy(draft.levels[i]);
    });
  },

  beginGesture: () => {
    set({ gesture: { base: get().project, patches: [], inverse: [] } });
  },

  updateGesture: (recipe) => {
    const g = get().gesture;
    if (!g) return;
    const { levelId } = get();
    const [next, patches, inverse] = produceWithPatches(g.base, (draft) => {
      const i = levelIndex(draft as Project, levelId);
      if (i < 0) return;
      recipe(draft.levels[i]);
      const base = g.base.levels[i];
      if (base) followMountedItems(base, draft.levels[i] as Level);
      tidy(draft.levels[i]);
    });
    set({ project: next, gesture: { ...g, patches, inverse, recipe } });
  },

  endGesture: (label, finish) => {
    const before = get().gesture;
    if (before && finish) {
      const last = before.recipe;
      try {
        get().updateGesture((L) => {
          last?.(L);
          finish(L);
        });
      } catch {
        // The finishing touch (joining a dropped corner) failed: keep the drag as it last was.
      }
    }
    const g = get().gesture;
    if (!g) return;
    if (g.patches.length === 0) {
      set({ gesture: null });
      return;
    }
    noteChange(g.base);
    set({
      gesture: null,
      past: pushEntry(get().past, { label, levelId: get().levelId, patches: g.patches, inverse: g.inverse }),
      future: [],
    });
  },

  cancelGesture: () => {
    const g = get().gesture;
    if (!g) return;
    set({ project: g.base, gesture: null });
  },

  undo: () => {
    const { past, future, project, gesture } = get();
    if (gesture || past.length === 0) return;
    const entry = past[past.length - 1];
    const next = tryApply(project, entry.inverse);
    if (!next) return dropHistory(set, get);
    const levelId = validLevelId(next, entry.levelId, get().levelId);
    set({
      project: withActive(next, levelId),
      levelId,
      past: past.slice(0, -1),
      future: [...future, entry],
      selection: selectionStillValid(next, levelId, get().selection),
    });
  },

  redo: () => {
    const { past, future, project, gesture } = get();
    if (gesture || future.length === 0) return;
    const entry = future[future.length - 1];
    const next = tryApply(project, entry.patches);
    if (!next) return dropHistory(set, get);
    const levelId = validLevelId(next, entry.levelId, get().levelId);
    set({
      project: withActive(next, levelId),
      levelId,
      past: [...past, entry],
      future: future.slice(0, -1),
      selection: selectionStillValid(next, levelId, get().selection),
    });
  },

  setLevel: (id) => set({ levelId: id, selection: null, highlight: null, project: withActive(get().project, id) }),
  setMode: (m) => set({ mode: m, tool: 'select', selection: null, ghost: null, itemGhost: null, highlight: null }),
  setTool: (t) => set({ tool: t, ghost: null, itemGhost: null }),
  select: (s) => set(s ? { selection: s } : { selection: null, highlight: null }),
  setUnits: (u) => set({ units: u }),
  setShowMarkers: (v) => set({ showMarkers: v }),
  setDrawKind: (k) => set({ drawKind: k }),
  armPlacement: (t) => set({ placeType: t, tool: 'placeOpening', selection: null }),
  setGhost: (g) => set({ ghost: g }),
  armItem: (id) => set({ placeItemId: id, tool: 'placeItem', selection: null, itemGhost: null }),
  setItemGhost: (g) => set({ itemGhost: g }),
  setShowAllClearances: (v) => set({ showAllClearances: v }),
  setHighlight: (h) => set({ highlight: h }),
  setSettingsOpen: (v) => set({ settingsOpen: v }),
  setTourStep: (n) => set({ tourStep: n }),
  setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
  setAdviceState: (v) =>
    set({
      ...(v.enabled !== undefined ? { adviceEnabled: v.enabled } : {}),
      ...(v.keySaved !== undefined ? { adviceKeySaved: v.keySaved } : {}),
    }),
  snapshotBefore: (reason) => autoSnapshot(get().project, reason),
  toast: (text, tone = 'info', action) => {
    const id = ++toastSeq;
    set({ toasts: [...get().toasts, { id, text, tone, action }] });
    setTimeout(() => get().dismissToast(id), action ? 8000 : 5000);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setClipboard: (clipboard) => set({ clipboard }),
}));

export function useLevel(): Level | undefined {
  return useStore((s) => s.project.levels.find((l) => l.id === s.levelId));
}

export function currentLevel(): Level | undefined {
  const s = useStore.getState();
  return s.project.levels.find((l) => l.id === s.levelId);
}

setVersionWarn((text) => useStore.getState().toast(text, 'warn'));
