// Design or Survey. Design is the calm default: it hides the measuring chrome (≈ marks, "?" pins,
// the plan image and its controls, the sloped-ceiling controls outside a loft). Survey shows it all.
// Kept per browser; never part of the plan, never undone.

import { create } from 'zustand';

export type ViewMode = 'design' | 'survey';
const KEY = 'flatplan.viewmode';

function load(): ViewMode {
  try {
    return localStorage.getItem(KEY) === 'survey' ? 'survey' : 'design';
  } catch {
    return 'design';
  }
}

interface ViewState {
  view: ViewMode;
  setView: (v: ViewMode) => void;
}

export const useView = create<ViewState>((set) => ({
  view: load(),
  setView: (view) => {
    set({ view });
    try {
      localStorage.setItem(KEY, view);
    } catch {
      /* private window: the choice lasts for this visit */
    }
  },
}));

/** True while Survey is showing. */
export const useSurvey = (): boolean => useView((s) => s.view === 'survey');
export const isSurvey = (): boolean => useView.getState().view === 'survey';
