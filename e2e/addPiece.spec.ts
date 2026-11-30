import { test, expect } from '@playwright/test';
import { CHAIR, addDialog, clickPlan, enableClaude, freshStart, imageSize, items, makePng, mockApi, overrides, textReply } from './piece';

// "Add your own piece": photos (choose, drop, paste), screenshots, Pinterest and no key. Claude is always mocked.

test('choose a photo: resized to 1568 px JPEG, sent as base64 with her words, sizes estimated', async ({ page }) => {
  const seen = await mockApi(page, textReply(CHAIR));
  await freshStart(page);
  await enableClaude(page);
  const png = await makePng(page, 3200, 2000);
  await page.getByTestId('piece-file').setInputFiles({ name: 'chair.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('piece-photo')).toBeVisible();
  await expect(page.getByTestId('piece-guidance')).toHaveText('Photos don’t show sizes — add them if you know them, or we’ll use typical ones.');
  await page.getByLabel('Your piece').fill('this chair, but 80 cm wide');
  await expect(page.getByTestId('piece-guidance')).toContainText('use your sizes');
  await page.getByRole('button', { name: 'Find it' }).click();
  const card = page.getByTestId('piece-result');
  await expect(card.getByTestId('piece-source')).toContainText('Estimated from the photo · measure me');

  const blocks = seen[0].messages[0].content;
  expect(blocks[0].type).toBe('image');
  expect(blocks[0].source.type).toBe('base64');
  expect(blocks[0].source.media_type).toBe('image/jpeg');
  const size = await imageSize(page, blocks[0].source.data);
  expect(size.w).toBe(1568);
  expect(size.h).toBe(980);
  expect(size.head).toBe('ff'); // a JPEG starts FF D8
  expect(JSON.stringify(blocks[1])).toContain('this chair, but 80 cm wide');
  expect(seen[0].tools).toBeUndefined();

  await card.getByRole('button', { name: 'Place it' }).click();
  await clickPlan(page, { x: 2200, y: 4300 });
  expect((await overrides(page))[0].source).toMatchObject({ kind: 'photo' });
  expect(await items(page)).toHaveLength(1);
  await expect(page.getByTestId('item-source')).toContainText('Made from a photo');
  await expect(page.getByTestId('item-measure-note')).toContainText('Measure me');
  expect((await items(page))[0].estimated).toBe(true);
});

test('drop and paste a photo into the box (and not into "Colours from a photo")', async ({ page }) => {
  await mockApi(page, textReply(CHAIR));
  await freshStart(page);
  await enableClaude(page);
  const png = await makePng(page, 400, 300);
  const send = (kind: 'drop' | 'paste') =>
    page.evaluate(
      ([kind, b64]) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const dt = new DataTransfer();
        dt.items.add(new File([bytes], 'p.png', { type: 'image/png' }));
        const target = document.querySelector(kind === 'drop' ? '[data-testid="piece-box"]' : 'textarea')!;
        const ev = kind === 'drop' ? new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }) : new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
        target.dispatchEvent(ev);
      },
      [kind, png.toString('base64')] as const,
    );
  await send('drop');
  await expect(page.getByTestId('piece-photo')).toBeVisible();
  await page.getByRole('button', { name: 'Remove the photo' }).click();
  await expect(page.getByTestId('piece-photo')).toHaveCount(0);
  await send('paste');
  await expect(page.getByTestId('piece-photo')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Colours from a photo' })).toHaveCount(0);
});

test('screenshot of a product page: sizes read from the picture are "stated", no ≈', async ({ page }) => {
  const seen = await mockApi(page, textReply({ ...CHAIR, name: 'Kivik sofa', baseItemId: 'sofa-2seat', dims: { w: 1900, d: 950, h: 830 }, sizeConfidence: 'stated' }));
  await freshStart(page);
  await enableClaude(page);
  await page.getByTestId('piece-file').setInputFiles({ name: 'screenshot.png', mimeType: 'image/png', buffer: await makePng(page, 1200, 2400) });
  await page.getByRole('button', { name: 'Find it' }).click();
  const card = page.getByTestId('piece-result');
  await expect(card.getByTestId('piece-found')).toHaveText('Found: Kivik sofa · 190 × 95 × 83 cm');
  await expect(card.getByTestId('piece-source')).toHaveText(/Sizes read from your photo/);
  expect(JSON.stringify(seen[0].messages[0].content[1])).toContain('screenshot of its shop page');
  const size = await imageSize(page, seen[0].messages[0].content[0].source.data);
  expect(Math.max(size.w, size.h)).toBe(1568);
});

test('Pinterest: said up front, no request is made, screenshot is offered', async ({ page }) => {
  const seen = await mockApi(page, textReply(CHAIR));
  await freshStart(page);
  await enableClaude(page);
  await page.getByLabel('Your piece').fill('https://www.pinterest.com/pin/123456/');
  await expect(page.getByTestId('piece-guidance')).toHaveText('Pinterest can’t be read. Paste the original shop link, or drop a screenshot of the pin.');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.getByTestId('piece-error')).toContainText('Pinterest can’t be read');
  await expect(addDialog(page).getByRole('button', { name: 'Choose photo' })).toHaveClass(/primary/);
  expect(seen).toHaveLength(0);
});

test('no key: the same box is a plain sizes form, round pieces included', async ({ page }) => {
  const seen = await mockApi(page, textReply(CHAIR));
  await freshStart(page);
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await page.getByTestId('add-piece').click();
  await expect(page.getByTestId('connect-hint')).toHaveText('Connect Claude to read links and photos');
  await expect(page.getByTestId('piece-box')).toHaveCount(0);
  await page.getByLabel('Item name').fill('Burl table');
  await page.getByLabel('Category').selectOption('table');
  await page.getByLabel('Shape').selectOption('round');
  await expect(page.getByLabel('Depth', { exact: true })).toHaveCount(0);
  await page.getByLabel('Diameter', { exact: true }).fill('120');
  await page.getByLabel('Height', { exact: true }).fill('74');
  await page.getByRole('button', { name: 'Place it' }).click();
  const cat = (await overrides(page))[0];
  expect(cat.id).toMatch(/^custom-/);
  expect(cat.round).toBe(true);
  expect(cat.defaultDims).toEqual({ w: 1200, d: 1200, h: 740 });
  await clickPlan(page, { x: 2200, y: 4300 });
  expect((await items(page))[0].catalogueId).toBe(cat.id);
  expect(seen).toHaveLength(0);
});

test('with a key, "Enter sizes myself" opens the form and "Use a link or photo instead" goes back', async ({ page }) => {
  await mockApi(page, textReply(CHAIR));
  await freshStart(page);
  await enableClaude(page);
  await page.getByLabel('Your piece').fill('grandma trunk');
  await page.getByRole('button', { name: 'Enter sizes myself' }).click();
  await expect(page.getByLabel('Item name')).toHaveValue('grandma trunk');
  await expect(page.getByTestId('connect-hint')).toHaveCount(0);
  await page.getByRole('button', { name: 'Use a link or photo instead' }).click();
  await expect(page.getByTestId('piece-box')).toBeVisible();
});
