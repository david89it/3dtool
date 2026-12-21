// Markup mode state that is not part of the plan: whether the mode is on, the pen she picked, the
// stroke being drawn and the comment box that is open. Not saved, not undoable (the marks themselves are).

import { create } from 'zustand';
import type { Id, Vec2 } from '../../model/types';
import { DEFAULT_MARKUP_COLOR } from '../../model/markup';

export type MarkupTool = 'pen' | 'comment' | 'eraser';

/** A comment being typed (a new one has no id) or an existing pin she tapped. */
export interface NoteEdit {
  id?: Id;
  at: Vec2;
  text: string;
}

interface MarkupUi {
  active: boolean;
  tool: MarkupTool;
  color: string;
  thick: boolean;
  /** Whether marks show when markup mode is off (a per-browser setting). */
  show: boolean;
  /** The stroke being drawn, in plan mm. */
  draft: { points: Vec2[]; color: string; width: number } | null;
  noteEdit: NoteEdit | null;
  /** The pin she tapped and is looking at (edit, done, delete). */
  pinMenu: Id | null;
  sendOpen: boolean;
  setActive: (v: boolean) => void;
  setTool: (t: MarkupTool) => void;
  setColor: (c: string) => void;
  setThick: (v: boolean) => void;
  setShow: (v: boolean) => void;
  setDraft: (d: MarkupUi['draft']) => void;
  setNoteEdit: (n: NoteEdit | null) => void;
  setPinMenu: (id: Id | null) => void;
  setSendOpen: (v: boolean) => void;
}

const SHOW_KEY = 'flatplanner.showMarkup';

function loadShow(): boolean {
  try {
    return localStorage.getItem(SHOW_KEY) !== '0';
  } catch {
    return true;
  }
}

export const useMarkup = create<MarkupUi>((set) => ({
  active: false,
  tool: 'pen',
  color: DEFAULT_MARKUP_COLOR,
  thick: false,
  show: loadShow(),
  draft: null,
  noteEdit: null,
  pinMenu: null,
  sendOpen: false,
  setActive: (active) => set({ active, draft: null, noteEdit: null, pinMenu: null }),
  setTool: (tool) => set({ tool, draft: null, noteEdit: null, pinMenu: null }),
  setColor: (color) => set({ color }),
  setThick: (thick) => set({ thick }),
  setShow: (show) => {
    try {
      localStorage.setItem(SHOW_KEY, show ? '1' : '0');
    } catch {
      // not remembered; fine
    }
    set({ show });
  },
  setDraft: (draft) => set({ draft }),
  setNoteEdit: (noteEdit) => set({ noteEdit, pinMenu: null }),
  setPinMenu: (pinMenu) => set({ pinMenu, noteEdit: null }),
  setSendOpen: (sendOpen) => set({ sendOpen }),
}));
