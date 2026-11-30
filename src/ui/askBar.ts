// The "Ask or search…" bar is the command palette plus whatever features plug into it.
// A feature (natural-language commands, "Furnish this room"…) calls registerAskExtension() once
// at start-up. It can add commands to the palette, and offer to handle the free text she typed
// (shown as an extra row under the search results, e.g. "Ask Claude: cosier living room").

import type { PaletteCommand } from './paletteCommands';

export interface FreeTextOffer {
  /** The row she sees, e.g. `Ask Claude: “${query}”`. */
  label: string;
  /** A quieter second line, e.g. "Connect Claude to use this". */
  detail?: string;
  run: () => void | Promise<void>;
}

export interface AskExtension {
  id: string;
  /** More palette actions, found by name like the built-in ones. */
  commands?: () => PaletteCommand[];
  /** Offer to handle the typed words. Return null to stay out of it. Called on every keystroke, so keep it cheap. */
  freeText?: (query: string) => FreeTextOffer | null;
}

const extensions = new Map<string, AskExtension>();

/** Add (or replace, by id) an extension. Returns a function that removes it. */
export function registerAskExtension(ext: AskExtension): () => void {
  extensions.set(ext.id, ext);
  return () => {
    if (extensions.get(ext.id) === ext) extensions.delete(ext.id);
  };
}

export function askExtensionCommands(): PaletteCommand[] {
  return [...extensions.values()].flatMap((e) => e.commands?.() ?? []);
}

export function askFreeTextOffers(query: string): FreeTextOffer[] {
  const q = query.trim();
  if (!q) return [];
  return [...extensions.values()].flatMap((e) => {
    const o = e.freeText?.(q);
    return o ? [o] : [];
  });
}
