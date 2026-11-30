import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, unknown>();
vi.mock('idb-keyval', () => ({
  get: async (k: string) => store.get(k),
  set: async (k: string, v: unknown) => void store.set(k, v),
  del: async (k: string) => void store.delete(k),
}));

import { ADVICE_MODEL, saveApiKey } from './keyStore';
import { claudeClient, ClaudeNotConnected, CONNECT_CLAUDE } from './claudeStatus';

describe('claude status', () => {
  beforeEach(() => store.clear());

  it('has no client without a saved key, and says what to do', async () => {
    await expect(claudeClient()).rejects.toBeInstanceOf(ClaudeNotConnected);
    await expect(claudeClient()).rejects.toThrow(/Connect Claude/);
    expect(CONNECT_CLAUDE).toMatch(/Connect Claude/);
  });

  it('builds a client from the key saved in Settings', async () => {
    await saveApiKey('  sk-ant-test  ');
    const client = await claudeClient();
    expect(client.apiKey).toBe('sk-ant-test');
    expect(typeof client.beta.messages.create).toBe('function');
  });

  it('uses the same model as the other Claude features', () => {
    expect(ADVICE_MODEL).toBe('claude-opus-5-5');
  });
});
