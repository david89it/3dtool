// What the AI features are showing right now: a furnishing preview on the plan, the moodboard
// window, and a counter that asks the room panel's "Furnish this room" box to take focus.
// Nothing here is saved with the plan.

import { create } from 'zustand';
import type { HistoryEntry } from '../model/history';
import type { CheckedLayout } from './furnishModel';
import type { MoodResult } from './moodModel';

export interface FurnishPreview {
  levelId: string;
  roomId: string;
  roomName: string;
  /** 'starter': a built-in room starter (one option per layout; no Claude, so no Try another). */
  kind?: 'starter' | 'claude';
  prompt: string;
  summary: string;
  options: CheckedLayout[];
  index: number;
  /** Asking for another set of layouts. */
  loading: boolean;
  error?: string;
}

export interface MoodPicture {
  /** The photo sent to Claude: JPEG, longest side at most 1024 px. */
  b64: string;
  mime: 'image/jpeg';
  /** A small JPEG data URL kept in the plan. */
  thumb: string;
}

/** A moodboard colour scheme applied to the plan as a preview (it is one real undo step). */
export interface MoodPreview {
  levelId: string;
  /** The rooms the scheme covers. */
  roomIds: string[];
  entry: HistoryEntry;
  result: MoodResult;
  scopeLabel: string;
  showing: 'after' | 'before';
  thumb: string;
}

interface AiUi {
  furnish: FurnishPreview | null;
  setFurnish: (f: FurnishPreview | null) => void;
  patchFurnish: (p: Partial<FurnishPreview>) => void;
  /** A furnish request is on its way (the room panel shows "Asking Claude…"). */
  furnishBusy: boolean;
  setFurnishBusy: (v: boolean) => void;
  focusTick: number;
  askFurnishFocus: () => void;
  moodOpen: boolean;
  setMoodOpen: (v: boolean) => void;
  /** A photo already chosen (dropped or pasted on the plan) when the window opens. */
  moodPicture: MoodPicture | null;
  setMoodPicture: (p: MoodPicture | null) => void;
  mood: MoodPreview | null;
  setMood: (m: MoodPreview | null) => void;
  patchMood: (p: Partial<MoodPreview>) => void;
}

export const useAiUi = create<AiUi>()((set, get) => ({
  furnish: null,
  setFurnish: (furnish) => set({ furnish }),
  patchFurnish: (p) => get().furnish && set({ furnish: { ...get().furnish!, ...p } }),
  furnishBusy: false,
  setFurnishBusy: (furnishBusy) => set({ furnishBusy }),
  focusTick: 0,
  askFurnishFocus: () => set({ focusTick: get().focusTick + 1 }),
  moodOpen: false,
  setMoodOpen: (moodOpen) => set({ moodOpen }),
  moodPicture: null,
  setMoodPicture: (moodPicture) => set({ moodPicture }),
  mood: null,
  setMood: (mood) => set({ mood }),
  patchMood: (p) => get().mood && set({ mood: { ...get().mood!, ...p } }),
}));
