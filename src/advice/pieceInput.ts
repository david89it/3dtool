// "Add your own piece": what did she give us? One smart box takes a shop
// link, a picture link, a photo or a few words. This is the pure half
// (no network, no browser): detecting the kind, the one line of guidance
// under the box, and the plain-words messages. Used by the dialog and tested
// on its own.

import { classifyLink, cleanUrl, splitUrl } from './describeModel';

export type PieceKind = 'empty' | 'description' | 'page' | 'image' | 'photo' | 'pinterest';

export interface PieceInput {
  kind: PieceKind;
  /** Her words with any link taken out. */
  text: string;
  /** The link, when there is one Claude can use (a shop page or a picture). */
  url?: string;
}

export const DEFAULT_GUIDANCE = 'Best results: the shop’s product page link — we read the exact sizes.';
export const NO_SIZES_GUIDANCE = 'Photos don’t show sizes — add them if you know them, or we’ll use typical ones.';
export const PINTEREST_MESSAGE = 'Pinterest can’t be read. Paste the original shop link, or drop a screenshot of the pin.';
export const FETCH_FAILED = 'That shop doesn’t let us read its page. Drop a screenshot of the product page instead — it works just as well.';
export const NOTHING_TO_READ = 'Paste a shop link, drop a photo, or describe the piece, for example “tan leather lounge chair”.';

const PINTEREST = /(?:^|\.)(?:pinterest\.[a-z.]+|pin\.it)$/i;

/** A bare "www.shop.com/chair" is a link too: give it https://. */
function withScheme(raw: string): string {
  const t = raw.trim();
  return /^(?:www\.)?[\w-]+(?:\.[\w-]+)+\/\S*$/i.test(t) ? `https://${t}` : t;
}

/** Work out what the box holds. `hasPhoto`: a picture was dropped, pasted or chosen. */
export function detectInput(raw: string, hasPhoto: boolean): PieceInput {
  const { text, url: found } = splitUrl(withScheme(raw));
  const url = cleanUrl(found);
  if (hasPhoto) {
    // A shop page link next to a photo is kept: she gave both. Pinterest pages are not.
    const keep = url && classifyLink(url) === 'page' && !PINTEREST.test(new URL(url).hostname);
    return { kind: 'photo', text, ...(keep ? { url } : {}) };
  }
  if (url) {
    if (PINTEREST.test(new URL(url).hostname)) return { kind: 'pinterest', text, url };
    return { kind: classifyLink(url) === 'image' ? 'image' : 'page', text, url };
  }
  return { kind: text ? 'description' : 'empty', text };
}

/** Does the text already hold a size, like "80 cm", "80x40" or "1.2 m"? */
export function mentionsSize(text: string): boolean {
  return /\d\s*(?:cm|mm|m\b|"|″|in\b|inch)|\d\s*[x×]\s*\d/i.test(text);
}

/** The one line under the box, adapting to what she has given so far. */
export function guidance(input: PieceInput): string {
  if (input.kind === 'pinterest') return PINTEREST_MESSAGE;
  if (input.kind === 'page') return 'Good. We’ll read the exact sizes from that page.';
  if (mentionsSize(input.text)) return 'Good. We’ll use your sizes and fill in the rest.';
  if (input.kind === 'photo' || input.kind === 'image') return NO_SIZES_GUIDANCE;
  if (input.kind === 'description') return 'Add sizes if you know them, like 80 × 40 cm, or we’ll use typical ones.';
  return DEFAULT_GUIDANCE;
}

/** The first progress line, by what is being read. */
export function stageLabel(kind: PieceKind): string {
  return kind === 'page' ? 'Reading the page…' : kind === 'photo' || kind === 'image' ? 'Looking at the photo…' : 'Working it out…';
}

/** What is kept on the item about where it came from (shown in the item panel). */
export function storedSource(kind: PieceKind, text: string, url?: string): { text?: string; url?: string; kind?: 'image' | 'link' | 'photo' } {
  const k = kind === 'page' || (kind === 'photo' && url) ? 'link' : kind === 'photo' ? 'photo' : kind === 'image' ? 'image' : undefined;
  return { ...(text ? { text } : {}), ...(url ? { url } : {}), ...(k ? { kind: k } : {}) };
}

/** Where the sizes came from, in plain words, for the result card. */
export function sourceNote(confidence: string, kind: PieceKind): string {
  if (confidence === 'stated') return kind === 'page' ? 'Sizes from the shop page' : kind === 'photo' ? 'Sizes read from your photo' : 'Sizes as you gave them';
  if (confidence === 'typical') return 'Typical size for this kind of piece';
  return kind === 'photo' || kind === 'image' ? 'Estimated from the photo' : 'A rough guess';
}
