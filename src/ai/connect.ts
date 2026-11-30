// Is Claude connected? Kept apart from claudeClient.ts so it loads with the app (the SDK does not).
// Replace with the shared Claude status hook when that lands.

import { useStore } from '../model/store';

/** A key is saved and "Ask Claude" is switched on in Settings. */
export function claudeConnected(): boolean {
  const s = useStore.getState();
  return s.adviceEnabled && s.adviceKeySaved;
}

/** React hook version, for buttons that change with the connection. */
export function useClaudeConnected(): boolean {
  return useStore((s) => s.adviceEnabled && s.adviceKeySaved);
}

/** Open Settings so she can connect Claude. */
export function openConnectClaude(): void {
  useStore.getState().setSettingsOpen(true);
}

export const CONNECT_HINT = 'Connect Claude to use this';
