// Whether the look-book view is open. Not part of the plan: never saved, never undone.

import { create } from 'zustand';

interface LookbookState {
  open: boolean;
  setOpen: (v: boolean) => void;
}

export const useLookbook = create<LookbookState>()((set) => ({
  open: false,
  setOpen: (v) => set({ open: v }),
}));
