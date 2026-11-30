// Get an inspiration photo ready: a JPEG of at most 1024 px for Claude, and a small thumbnail that
// is kept in the plan. Browser only (canvas).

import type { MoodPicture } from './aiUi';

const SEND_PX = 1024;
const THUMB_PX = 160;

function draw(bmp: ImageBitmap, maxSide: number): HTMLCanvasElement {
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('This browser could not read the picture.');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

/** Accepts a dropped, pasted or chosen picture. Throws a plain message when it is not one Claude can read. */
export async function preparePicture(file: Blob): Promise<MoodPicture> {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('That is not a picture this tool can read. Use a JPEG, PNG or WebP photo.');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('That picture could not be opened. Try a different file.');
  }
  try {
    const big = draw(bmp, SEND_PX).toDataURL('image/jpeg', 0.82);
    const thumb = draw(bmp, THUMB_PX).toDataURL('image/jpeg', 0.6);
    return { b64: big.slice(big.indexOf(',') + 1), mime: 'image/jpeg', thumb };
  } finally {
    bmp.close();
  }
}

/** The first picture on a clipboard or a drop, if there is one. */
export function pictureFrom(data: DataTransfer | null | undefined): File | undefined {
  const files = [...(data?.files ?? [])];
  return files.find((f) => f.type.startsWith('image/'));
}
