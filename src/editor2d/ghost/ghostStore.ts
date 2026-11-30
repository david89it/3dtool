// A "ghost preview": a list of draft pieces shown faintly on the plan with Keep and Cancel.
// Generic on purpose. The room starters use it, and so can anything else that wants to
// propose furniture ("Furnish this room" from Claude): call `showGhost({ title, items })`
// and the layer and bar (GhostLayer, GhostBar) draw it. Keeping adds all the pieces in one
// undo step; Cancel (or Esc, or changing floor) throws them away.

import { create } from 'zustand';
import type { Id, PlacedItem } from '../../model/types';
import { useStore } from '../../model/store';

export interface GhostRequest {
  /** Heading on the bar, e.g. "Living room: sofa, armchair and TV". */
  title: string;
  /** The drafts, in plan millimetres, with their own ids. */
  items: PlacedItem[];
  /** The floor they belong to (the one showing now when missing). */
  levelId?: Id;
  /** Button words. */
  keepLabel?: string;
  cancelLabel?: string;
  /** The undo entry's name ("Start this room"). */
  undoLabel?: string;
  /** A short note under the title, e.g. "Two pieces are a little tight." */
  note?: string;
  /** Called after the pieces were added / thrown away. */
  onKeep?: (items: PlacedItem[]) => void;
  onCancel?: () => void;
}

interface GhostState {
  req: (GhostRequest & { levelId: Id }) | null;
  show: (req: GhostRequest) => void;
  keep: () => void;
  cancel: () => void;
}

export const useGhostDrafts = create<GhostState>()((set, get) => ({
  req: null,
  show: (req) => {
    const levelId = req.levelId ?? useStore.getState().levelId;
    set({ req: { ...req, levelId } });
  },
  keep: () => {
    const req = get().req;
    if (!req) return;
    set({ req: null });
    const s = useStore.getState();
    const ids = req.items.map((i) => i.id);
    s.commit(req.undoLabel ?? 'Add furniture', (draft) => {
      const level = draft.levels.find((l) => l.id === req.levelId);
      if (level) level.items.push(...req.items.map((i) => ({ ...i, pos: { ...i.pos }, dims: { ...i.dims } })));
    });
    s.select(ids.length === 1 ? { kind: 'item', id: ids[0] } : { kind: 'items', ids });
    req.onKeep?.(req.items);
  },
  cancel: () => {
    const req = get().req;
    if (!req) return;
    set({ req: null });
    req.onCancel?.();
  },
}));

/** Show a ghost preview. */
export const showGhost = (req: GhostRequest): void => useGhostDrafts.getState().show(req);
