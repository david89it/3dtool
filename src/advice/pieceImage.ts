// A photo for Claude: a JPEG of at most 1568 px on the long edge (the size
// Claude reads at full detail), plus a small thumbnail for the dialog.
// `fitSize` is pure and tested; the canvas part runs in the browser only.

export const MAX_EDGE = 1568;
const THUMB_EDGE = 120;

/** The size an image shrinks to so its long edge is at most `max`. Never enlarges. */
export function fitSize(w: number, h: number, max = MAX_EDGE): { w: number; h: number } {
  const k = Math.min(1, max / Math.max(w, h, 1));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** The first picture on a clipboard or a drop, if there is one. */
export function imageFrom(data: DataTransfer | null | undefined): File | undefined {
  return [...(data?.files ?? [])].find((f) => f.type.startsWith('image/'));
}

export interface PiecePhoto {
  /** Base64 JPEG, no data: prefix. */
  b64: string;
  mime: 'image/jpeg';
  thumb: string;
}

function draw(bmp: ImageBitmap, max: number, quality: number): string {
  const { w, h } = fitSize(bmp.width, bmp.height, max);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('This browser could not read the picture.');
  ctx.fillStyle = '#fff'; // PNG screenshots with transparency
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}

/** Resize a dropped, pasted or chosen picture. Throws a plain message when it cannot be opened. */
export async function preparePhoto(file: Blob): Promise<PiecePhoto> {
  if (!file.type.startsWith('image/')) throw new Error('That is not a picture. Use a photo or a screenshot.');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('That picture could not be opened. Try a different photo.');
  }
  try {
    const big = draw(bmp, MAX_EDGE, 0.85);
    return { b64: big.slice(big.indexOf(',') + 1), mime: 'image/jpeg', thumb: draw(bmp, THUMB_EDGE, 0.6) };
  } finally {
    bmp.close();
  }
}
