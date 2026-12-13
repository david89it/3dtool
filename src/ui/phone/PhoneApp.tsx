// The app on a phone: a viewer. 3D fills the screen; the top has the flat's name and a floor
// picker, the bottom has the view controls (see view3d/phone). No editing tools are mounted.

import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { useStore } from '../../model/store';
import { ErrorBoundary } from '../ErrorBoundary';
import { Toasts } from '../Toasts';
import { SettingsDialog } from '../SettingsDialog';
import { EmptyStart, UnlockDialog } from '../UnlockDialog';
import { TabOverlay } from '../TabOverlay';
import { useTabRole } from '../../model/tabLock';
import { PhoneTopBar } from './PhoneTopBar';
import './phone.css';

const View3D = lazy(() => import('../../view3d/View3D').then((m) => ({ default: m.View3D })));

/** Let the picture run under the notch and home bar; only while the phone viewer is showing. */
function useEdgeToEdge(): void {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const before = meta?.content;
    if (meta && !meta.content.includes('viewport-fit')) meta.content = `${meta.content}, viewport-fit=cover`;
    document.documentElement.classList.add('phone-viewer');
    return () => {
      if (meta && before !== undefined) meta.content = before;
      document.documentElement.classList.remove('phone-viewer');
    };
  }, []);
}

export function PhoneApp({ extras }: { extras?: ReactNode }) {
  const mode = useStore((s) => s.mode);
  const role = useTabRole((s) => s.role);
  useEdgeToEdge();
  // The viewer only shows 3D.
  useEffect(() => {
    if (mode !== '3d') useStore.getState().setMode('3d');
  }, [mode]);
  return (
    <>
      <div className="phone-app" data-testid="phone-app" inert={role === 'viewer' || role === 'claiming'}>
        <main className="phone-stage">
          <ErrorBoundary scope="view">
            <Suspense fallback={<div className="loading">Building the 3D view…</div>}>
              <View3D phone />
            </Suspense>
          </ErrorBoundary>
        </main>
        <PhoneTopBar />
        <Toasts />
        <SettingsDialog />
        <EmptyStart />
        <UnlockDialog />
        {extras}
      </div>
      <TabOverlay />
    </>
  );
}
