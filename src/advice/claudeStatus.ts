// One entry point for every Claude feature: is Claude connected, which model,
// and a ready client. It reads the key from the same place the existing
// describeItem / advice code does (the browser, saved from Settings), so a new
// AI feature never goes looking for the key itself.
//
//   const claude = useClaude();
//   if (!claude.connected) return <button>{CONNECT_CLAUDE}</button>;
//   const client = await claude.client();   // an Anthropic SDK client
//   await client.beta.messages.create({ model: claude.model, ... });
//
// The Anthropic SDK is loaded only when `client()` is called, like the other
// advice files, so the app opens without it.

import type Anthropic from '@anthropic-ai/sdk';
import { useStore } from '../model/store';
import { ADVICE_MODEL, loadApiKey } from './keyStore';

/** What to show beside an AI button while there is no key. */
export const CONNECT_CLAUDE = 'Connect Claude to use this';

/** The same, beside the "Add your own piece" box. */
export const CONNECT_CLAUDE_READ = 'Connect Claude to read links and photos';

/** Thrown by `client()` when no key is saved. The message is plain words for a toast. */
export class ClaudeNotConnected extends Error {
  constructor() {
    super('Connect Claude to use this. Add your Anthropic key in Settings.');
    this.name = 'ClaudeNotConnected';
  }
}

export interface ClaudeStatus {
  /** An API key is saved in this browser. */
  connected: boolean;
  /** The model every Claude feature uses. */
  model: string;
  /** An SDK client using the saved key. Rejects with `ClaudeNotConnected` when there is none. */
  client: () => Promise<Anthropic>;
}

/** A client for the saved key, outside React. Rejects with `ClaudeNotConnected` when there is none. */
export async function claudeClient(): Promise<Anthropic> {
  const key = await loadApiKey();
  if (!key) throw new ClaudeNotConnected();
  const { default: Sdk } = await import('@anthropic-ai/sdk');
  return new Sdk({ apiKey: key, dangerouslyAllowBrowser: true });
}

/** Claude's status for any component: re-renders when a key is saved or forgotten in Settings. */
export function useClaude(): ClaudeStatus {
  const connected = useStore((s) => s.adviceKeySaved);
  return { connected, model: ADVICE_MODEL, client: claudeClient };
}
