// The one place the AI features reach Claude. It builds the client the same way describeItem.ts does
// (the person's own key from this browser, the same model, the server-side fallback, a JSON schema
// answer read from the last text block) and nothing else in src/ai touches the SDK or the key.
// Kept as one small adapter so it can be swapped for the shared Claude status hook later.
// Loaded only when she asks, like the other advice code.

import Anthropic from '@anthropic-ai/sdk';
import { ADVICE_MODEL, FAST_MODEL } from '../advice/keyStore';
import { claudeClient, ClaudeNotConnected } from '../advice/claudeStatus';

export type ClaudeBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'; data: string } };

export interface AskArgs {
  system: string;
  content: ClaudeBlock[];
  /** JSON schema the answer must follow. */
  schema: Record<string, unknown>;
  maxTokens?: number;
  /** 'smart' (Opus) for spatial reasoning, 'fast' (Sonnet) for reading and converting. Default smart. */
  tier?: 'smart' | 'fast';
  /**
   * Long text that is the same on every call (catalogue, rules). Sent as a second system block with a
   * cache marker, so repeat calls within a few minutes read it from the cache at a tenth of the price.
   * It must be byte-identical between calls for the cache to hit.
   */
  cachedReference?: string;
}

/** The system prompt, with the stable reference block cached when there is one. */
export function systemBlocks(args: Pick<AskArgs, 'system' | 'cachedReference'>): string | { type: 'text'; text: string; cache_control?: { type: 'ephemeral' } }[] {
  if (!args.cachedReference) return args.system;
  return [
    { type: 'text', text: args.system },
    { type: 'text', text: args.cachedReference, cache_control: { type: 'ephemeral' } },
  ];
}

/** Minimal shape of the client, so tests can pass a mock. */
export interface ClaudeClient {
  beta: { messages: { create: (params: any) => Promise<{ content: any[]; stop_reason?: string | null }> } };
}

function friendly(err: unknown): unknown {
  if (err instanceof ClaudeNotConnected) return err;
  if (err instanceof Anthropic.AuthenticationError) return new Error('That API key was not accepted. Check it in Settings.');
  if (err instanceof Anthropic.PermissionDeniedError) return new Error('This API key is not allowed to use that model.');
  if (err instanceof Anthropic.RateLimitError) return new Error('Too many requests just now. Wait a minute and try again.');
  if (err instanceof Anthropic.APIConnectionError) return new Error('Could not reach Claude. Check your internet connection.');
  if (err instanceof Anthropic.BadRequestError) return new Error('Claude could not use that request. Try different words or a smaller photo.');
  if (err instanceof Anthropic.APIError) return new Error(`Claude returned an error (${err.status}). Try again in a moment.`);
  return err;
}

/** The text of the LAST text block, with any code fence removed. */
export function lastJsonText(content: { type: string; text?: string }[]): string {
  const texts = content.filter((b) => b.type === 'text');
  return (texts[texts.length - 1]?.text ?? '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
}

/** Ask for a JSON answer. Throws an Error with a plain message when there is no key, the network fails or the answer is unreadable. */
export async function askClaudeJson(args: AskArgs, client?: ClaudeClient): Promise<unknown> {
  let api = client;
  if (!api) {
    api = (await claudeClient()) as unknown as ClaudeClient;
  }
  try {
    const response = await api.beta.messages.create({
      model: args.tier === 'fast' ? FAST_MODEL : ADVICE_MODEL,
      max_tokens: args.maxTokens ?? 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: args.schema } },
      system: systemBlocks(args),
      messages: [{ role: 'user', content: args.content }],
    });
    if (response.stop_reason === 'refusal') throw new Error('Claude declined that one. Try rephrasing it.');
    const text = lastJsonText(response.content);
    if (!text) throw new Error('Claude returned an empty answer. Try again.');
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Claude sent back something this tool could not read. Try again.');
    }
  } catch (err) {
    throw friendly(err);
  }
}
