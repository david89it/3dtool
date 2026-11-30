// A message with an Undo button for the AI change just made. Undo only acts while that change is the latest step.

import { useStore } from '../model/store';
import type { HistoryEntry } from '../model/history';

export function lastEntry(): HistoryEntry | undefined {
  return useStore.getState().past.at(-1);
}

export function undoToast(text: string, entry: HistoryEntry | undefined, tone: 'info' | 'warn' = 'info'): void {
  useStore.getState().toast(text, tone, {
    label: 'Undo',
    run: () => {
      if (entry && lastEntry() === entry) useStore.getState().undo();
      else useStore.getState().toast('You have made other changes since. Use the Undo list (the arrow beside Undo) to go back further.');
    },
  });
}
