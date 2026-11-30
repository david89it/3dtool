import { test, expect } from '@playwright/test';
import { CHAIR, addDialog, clickPlan, enableClaude, freshStart, items, mockApi, overrides, textReply } from './piece';

// "Add your own piece": a picture link, words and a shop link. Claude is always mocked.

const PAGE_URL = 'https://www.ikea.com/gb/en/p/strandmon-wing-chair-12345/';

test('picture link: stages, result card, edit a size, Place it, find it under Your items, undo', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const seen = await mockApi(page, textReply(CHAIR), 700);
  await freshStart(page);

  // No key yet: one quiet hint, and the same dialog is a plain sizes form.
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await expect(page.getByTestId('add-piece')).toHaveText('＋ Add your own piece');
  await page.getByTestId('add-piece').click();
  await expect(addDialog(page).getByRole('heading', { name: 'Add your own piece' })).toBeVisible();
  await expect(page.getByTestId('connect-hint')).toHaveText('Connect Claude to read links and photos');
  await expect(page.getByTestId('piece-manual')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await enableClaude(page);

  // Guidance: one line, adapting.
  await expect(page.getByTestId('piece-guidance')).toHaveText('Best results: the shop’s product page link — we read the exact sizes.');
  await page.getByLabel('Your piece').fill('tan leather lounge chair https://example.com/chair.jpg');
  await expect(page.getByTestId('piece-guidance')).toContainText('Photos don’t show sizes');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.getByTestId('piece-stage')).toContainText('Looking at the photo');
  const card = page.getByTestId('piece-result');
  await expect(card).toBeVisible();
  await expect(card.getByTestId('piece-found')).toContainText('Found: Tan leather lounge chair · ≈ 84 × 86 × 78 cm');
  await expect(card.getByTestId('piece-source')).toContainText('Estimated from the photo · measure me');

  // What was sent: the picture as a URL block, our words, the schema, the model and fallback.
  expect(seen).toHaveLength(1);
  const body = seen[0];
  expect(body.model).toBe('claude-sonnet-5-5');
  expect(body.fallbacks).toBe('default');
  expect(body.output_config.effort).toBe('low');
  expect(body.output_config.format.type).toBe('json_schema');
  expect(body.messages[0].content[0]).toEqual({ type: 'image', source: { type: 'url', url: 'https://example.com/chair.jpg' } });
  expect(JSON.stringify(body.messages[0].content[1])).toContain('tan leather lounge chair');
  expect(JSON.stringify(body.messages[0].content[1])).not.toContain('example.com');
  expect(body.tools).toBeUndefined();

  // Nothing is added until she says so. Edit the width first.
  expect(await overrides(page)).toHaveLength(0);
  await card.getByRole('button', { name: /New item width/ }).click();
  await card.getByRole('textbox', { name: 'New item width' }).fill('90 cm');
  await card.getByRole('textbox', { name: 'New item width' }).press('Enter');
  await expect(card.getByTestId('piece-found')).toContainText('90 × 86 × 78 cm');
  await card.getByRole('button', { name: 'Place it' }).click();
  await expect(addDialog(page)).toHaveCount(0);

  const added = await overrides(page);
  expect(added).toHaveLength(1);
  expect(added[0].id).toMatch(/^ai-/);
  expect(added[0].defaultDims).toEqual({ w: 900, d: 860, h: 780 });
  expect(added[0].tint).toBe('#b5793f');
  expect(added[0].source).toMatchObject({ kind: 'image', url: 'https://example.com/chair.jpg' });

  // It is armed: one click on the plan places it.
  await clickPlan(page, { x: 2200, y: 4300 });
  const placed = await items(page);
  expect(placed).toHaveLength(1);
  expect(placed[0].catalogueId).toBe(added[0].id);
  expect(placed[0].dims).toEqual({ w: 900, d: 860, h: 780 });
  await expect(page.getByTestId('item-panel')).toContainText('Tan leather lounge chair');
  await expect(page.getByTestId('item-source')).toContainText('Made from an image link');
  await expect(page.getByTestId('item-measure-note')).toHaveCount(0); // she typed the width, so it is no longer an estimate

  // Still in Your items.
  await page.getByLabel('Search furniture').fill('tan leather');
  await expect(page.getByTestId('catalogue-list')).toContainText('Your items');
  await expect(page.getByTestId(`catalogue-${added[0].id}`)).toContainText('Tan leather lounge chair');

  await page.getByRole('button', { name: 'Undo' }).first().click();
  await page.getByRole('button', { name: 'Undo' }).first().click();
  expect(await overrides(page)).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('words: an empty request is refused, an odd answer is repaired, "Save to Your items" keeps it unplaced', async ({ page }) => {
  const seen = await mockApi(page, textReply({ ...CHAIR, baseItemId: 'hover-sofa', dims: { w: 99999, d: 700, h: 700 }, colorHex: 'tan' }));
  await freshStart(page);
  await enableClaude(page);

  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.getByRole('alert')).toContainText('Paste a shop link, drop a photo, or describe the piece');
  expect(seen).toHaveLength(0);

  await page.getByLabel('Your piece').fill('a very odd sofa');
  await page.getByLabel('Your piece').press('Enter');
  const card = page.getByTestId('piece-result');
  await expect(card.getByTestId('piece-found')).toContainText('400 × 70 × 70 cm'); // clamped from 99999 mm
  expect(JSON.stringify(seen[0].messages[0].content)).toContain('a very odd sofa');
  await card.getByRole('button', { name: 'Save to Your items' }).click();
  await expect(addDialog(page)).toHaveCount(0);
  expect((await overrides(page))[0].tint).toBeUndefined(); // the bad colour was dropped
  expect(await items(page)).toHaveLength(0);
});

test('product link: real sizes, colour and price from the page; link and price kept when placed', async ({ page }) => {
  const seen = await mockApi(page, () => ({
    content: [
      { type: 'text', text: 'Fetching the page.' },
      { type: 'web_fetch_tool_result', tool_use_id: 'srvtoolu_1', content: { type: 'web_fetch_result', url: PAGE_URL, content: { type: 'document', source: { type: 'text', media_type: 'text/plain', data: 'x' } } } },
      { type: 'text', text: JSON.stringify({ ...CHAIR, name: 'Strandmon wing chair', dims: { w: 820, d: 960, h: 1010 }, sizeConfidence: 'stated', price: 275 }) },
    ],
    stop_reason: 'end_turn',
  }), 700);
  await freshStart(page);
  await enableClaude(page);

  await page.getByLabel('Your piece').fill(PAGE_URL);
  await expect(page.getByTestId('piece-guidance')).toContainText('read the exact sizes from that page');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.getByTestId('piece-stage')).toHaveText('Reading the page…');
  const card = page.getByTestId('piece-result');
  await expect(card.getByTestId('piece-found')).toHaveText('Found: Strandmon wing chair · 82 × 96 × 101 cm');
  await expect(card.getByTestId('piece-source')).toContainText('Sizes from the shop page');
  await expect(card.getByTestId('piece-source')).not.toContainText('measure me');
  await expect(card.getByTestId('describe-price')).toContainText('£275');

  expect(seen).toHaveLength(1);
  expect(seen[0].tools).toEqual([{ type: 'web_fetch_20260209', name: 'web_fetch', max_uses: 3 }]);
  expect(JSON.stringify(seen[0].messages)).toContain(PAGE_URL);
  expect(JSON.stringify(seen[0].messages)).not.toContain('"type":"image"'); // a page link alone sends no picture

  await card.getByRole('button', { name: 'Place it' }).click();
  await clickPlan(page, { x: 2200, y: 4300 });
  const added = await overrides(page);
  expect(added[0].source).toEqual({ kind: 'link', url: PAGE_URL, sizeConfidence: 'stated' });
  expect(added[0].measureNote).toBeUndefined();
  const placed = await items(page);
  expect(placed[0].link).toBe(PAGE_URL);
  expect(placed[0].price).toBe(275);
  expect(placed[0].estimated).toBeUndefined();
  await expect(page.getByTestId('item-source')).toContainText('Made from a shop link');
});

test('blocked page: plain words, and the Choose photo button right there', async ({ page }) => {
  await mockApi(page, () => ({
    content: [
      { type: 'web_fetch_tool_result', tool_use_id: 'srvtoolu_1', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } },
      { type: 'text', text: 'I could not open the page.' },
    ],
    stop_reason: 'end_turn',
  }));
  await freshStart(page);
  await enableClaude(page);
  await page.getByLabel('Your piece').fill(PAGE_URL);
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.getByRole('alert')).toHaveText('That shop doesn’t let us read its page. Drop a screenshot of the product page instead — it works just as well.');
  const choose = addDialog(page).getByRole('button', { name: 'Choose photo' });
  await expect(choose).toBeVisible();
  await expect(choose).toHaveClass(/primary/);
});
