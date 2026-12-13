import { test, expect, devices, type Page } from '@playwright/test';

// The phone viewer: 3D fills the screen, a floor picker and room chips at hand, a bottom
// sheet for views and photos, and none of the editing tools.

const iphone = devices['iPhone 13'];
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: iphone.userAgent });

async function openPhone(page: Page) {
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await expect(page.getByTestId('phone-app')).toBeVisible();
  await expect(page.getByTestId('view3d')).toBeAttached({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 30_000 });
  await page.waitForTimeout(600);
}

/** Visible elements that stick out sideways (ignoring the contents of scrolling rows). */
const overflowing = (page: Page) =>
  page.evaluate(() => {
    const w = innerWidth;
    const out: string[] = [];
    const scrolls = (el: Element | null) => {
      for (let p = el?.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX === 'auto') return true;
      return false;
    };
    for (const el of document.querySelectorAll('.phone-app *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || el.closest('canvas, svg')) continue;
      if (getComputedStyle(el).visibility === 'hidden' || scrolls(el)) continue;
      if (r.right > w + 1 || r.left < -1) out.push(`${el.tagName}.${(el as HTMLElement).className} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return { out, scrollW: document.documentElement.scrollWidth, w };
  });

const smallTargets = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll('.phone-app button, .phone-app [role=radio], .phone-app [role=menuitemradio]')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < 43.5 || r.height < 43.5) out.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim()} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return out;
  });

test('phone viewer: full-screen 3D, no editing, nothing overflows', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openPhone(page);

  const box = await page.locator('.view3d-stage canvas').boundingBox();
  expect(box!.width).toBeGreaterThan(385);
  expect(box!.height).toBeGreaterThan(800);

  // Editing UI is not on the page.
  for (const name of ['Undo', 'Redo', 'Checks', 'Budget', 'Plan', 'Furnish']) expect(await page.getByRole('button', { name, exact: true }).count()).toBe(0);
  await expect(page.locator('.topbar, .modebar, .askbar, .view3d-panel, [data-testid=inspector]')).toHaveCount(0);
  await expect(page.getByText('Advanced')).toHaveCount(0);

  const o = await overflowing(page);
  expect(o.out).toEqual([]);
  expect(o.scrollW).toBeLessThanOrEqual(o.w);
  expect(await smallTargets(page)).toEqual([]);

  // The hint is one line.
  const hint = page.locator('.phone-hint');
  await expect(hint).toHaveText('Drag to look around · pinch to zoom');
  expect((await hint.boundingBox())!.height).toBeLessThan(40);
  await page.screenshot({ path: 'docs/phone/portrait-3d.png' });

  // Fast quality by default.
  expect(await page.evaluate(() => localStorage.getItem('flatplan.quality3d'))).toBeNull();
  expect(errors).toEqual([]);
});

test('floor picker changes floor; room chips jump to a room view; sheet opens and closes', async ({ page }) => {
  await openPhone(page);

  // Floor picker: one dropdown.
  const picker = page.getByTestId('phone-floor');
  const before = await page.evaluate(() => (window as any).__flatplan.store.getState().levelId);
  await picker.click();
  const items = page.getByRole('menu', { name: 'Floors' }).getByRole('menuitemradio');
  expect(await items.count()).toBeGreaterThan(1);
  expect(await smallTargets(page)).toEqual([]);
  await page.screenshot({ path: 'docs/phone/floor-picker.png' });
  const other = items.filter({ hasNot: page.locator('[aria-checked=true]') }).first();
  await other.click();
  const after = await page.evaluate(() => (window as any).__flatplan.store.getState().levelId);
  expect(after).not.toBe(before);
  await expect(page.getByRole('menu', { name: 'Floors' })).toHaveCount(0);
  await picker.click();
  await items.filter({ hasText: 'First floor' }).click();
  await page.waitForTimeout(500);

  // Room chips: tap one, the camera moves into a room view.
  const chips = page.getByTestId('phone-chips').getByRole('button');
  expect(await chips.count()).toBeGreaterThan(1);
  const camBefore = await page.evaluate(() => JSON.stringify((window as any).__flatplan3d.camera));
  await chips.nth(1).click();
  await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.phone-hint')).toContainText('From the doorway');
  expect(await page.evaluate(() => JSON.stringify((window as any).__flatplan3d.camera))).not.toBe(camBefore);

  // Sheet: closed by default, opens, shows the three views and the edit note, closes by its handle.
  await expect(page.getByTestId('phone-sheet')).toHaveCount(0);
  await page.getByTestId('phone-views-btn').click();
  const sheet = page.getByTestId('phone-sheet');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('view-thumb-2')).toBeVisible();
  await expect(sheet).toContainText('To edit, open this on an iPad or laptop.');
  await expect(page.getByTestId('phone-save-photo')).toBeVisible();
  expect((await sheet.boundingBox())!.y).toBeGreaterThan(300);
  expect(await smallTargets(page)).toEqual([]);
  expect((await overflowing(page)).out).toEqual([]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/phone/sheet-open.png' });
  await page.getByTestId('view-thumb-1').click();
  await expect(page.locator('.phone-hint')).toContainText('Corner view');
  await page.getByTestId('phone-handle').click();
  await expect(sheet).toHaveCount(0);

  // Walk and back.
  await page.getByRole('radio', { name: 'Walk' }).click();
  await expect(page.locator('.joystick')).toBeVisible();
  await page.screenshot({ path: 'docs/phone/walk.png' });
  await page.getByRole('radio', { name: 'Overview' }).click();
  await expect(page.locator('.joystick')).toHaveCount(0);
});

for (const [w, h] of [
  [360, 740],
  [430, 932],
]) {
  test(`no overlap or sideways scroll at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openPhone(page);
    expect((await overflowing(page)).out).toEqual([]);
    expect(await smallTargets(page)).toEqual([]);
    await page.getByTestId('phone-views-btn').click();
    expect((await overflowing(page)).out).toEqual([]);
    // Top pills never overlap each other.
    const rects = await page.locator('.phone-top > *').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    expect(rects[0].right).toBeLessThanOrEqual(rects[1].left + 0.5);
  });
}

test('landscape: one row at the bottom, nothing overlaps', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openPhone(page);
  expect((await overflowing(page)).out).toEqual([]);
  expect(await smallTargets(page)).toEqual([]);
  const dock = await page.getByTestId('phone-dock').boundingBox();
  expect(dock!.height).toBeLessThan(80);
  await page.screenshot({ path: 'docs/phone/landscape.png' });
  await page.getByTestId('phone-views-btn').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'docs/phone/landscape-sheet.png' });
  expect((await overflowing(page)).out).toEqual([]);
});
