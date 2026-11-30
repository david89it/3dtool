import { lazy, Suspense, useEffect } from 'react';
import { useStore } from '../model/store';
import { useAiUi } from './aiUi';
import { claudeConnected, openConnectClaude } from './connect';
import { FurnishBar } from './FurnishBar';
import { MoodBar } from './MoodBar';
import { pictureFrom, preparePicture } from './moodImage';
import './ai.css';

const MoodDialog = lazy(() => import('./MoodDialog').then((m) => ({ default: m.MoodDialog })));

function isTyping(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}

/** In Furnish & finish, a photo dropped or pasted anywhere opens "Colours from a photo" with it ready. */
function usePhotoDrop(): void {
  useEffect(() => {
    const offer = async (file: File) => {
      if (!claudeConnected()) {
        openConnectClaude();
        return;
      }
      try {
        useAiUi.getState().setMoodPicture(await preparePicture(file));
        useAiUi.getState().setMoodOpen(true);
      } catch (e) {
        useStore.getState().toast((e as Error).message, 'warn');
      }
    };
    const active = () => useStore.getState().mode === 'furnish' && !useAiUi.getState().moodOpen;
    const over = (e: DragEvent) => {
      if (active() && [...(e.dataTransfer?.items ?? [])].some((i) => i.kind === 'file' && i.type.startsWith('image/'))) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      const f = active() ? pictureFrom(e.dataTransfer) : undefined;
      if (f) {
        e.preventDefault();
        void offer(f);
      }
    };
    const paste = (e: ClipboardEvent) => {
      if (!active() || isTyping(e.target)) return;
      const f = pictureFrom(e.clipboardData);
      if (f) {
        e.preventDefault();
        void offer(f);
      }
    };
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, []);
}

/** The AI features' pieces that float over the app: the furnishing preview, the colour trial and the photo window. */
export function AiLayer() {
  usePhotoDrop();
  const moodOpen = useAiUi((s) => s.moodOpen);
  return (
    <>
      <FurnishBar />
      <MoodBar />
      {moodOpen && (
        <Suspense fallback={null}>
          <MoodDialog />
        </Suspense>
      )}
    </>
  );
}
