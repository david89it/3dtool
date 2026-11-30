// Whether the Checks panel (the layout rules for this floor) is open. An overlay, not a mode, so
// it never changes what she is doing underneath. Not saved with the plan.

import { create } from 'zustand';

interface ChecksState {
  open: boolean;
  setOpen: (v: boolean) => void;
  toggle: () => void;
}

export const useChecksUi = create<ChecksState>((set, get) => ({
  open: false,
  setOpen: (open) => set({ open }),
  toggle: () => set({ open: !get().open }),
}));
