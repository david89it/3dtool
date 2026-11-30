// Is Claude connected? Kept apart from claudeClient.ts so it loads with the app (the SDK does not).
// Replace with the shared Claude status hook when that lands.

import { useStore } from '../model/store';
import { CONNECT_CLAUDE } from '../advice/claudeStatus';

/** A key is saved (the shared status in advice/claudeStatus.ts). */
export function claudeConnected(): boolean {
  const s = useStore.getState();
  return s.adviceKeySaved;
}

/** React hook version, for buttons that change with the connection. */
export function useClaudeConnected(): boolean {
  return useStore((s) => s.adviceKeySaved);
}

/** Open Settings so she can connect Claude. */
export function openConnectClaude(): void {
  useStore.getState().setSettingsOpen(true);
}

export const CONNECT_HINT = CONNECT_CLAUDE;
