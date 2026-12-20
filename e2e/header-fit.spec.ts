import { test, expect, devices, type Page } from '@playwright/test';

// The top bar must never overlap itself, however long a layout name is and however narrow the window.
// The floor tab for a floor with a long layout name ("First floor · Idea · Open plan with steel beam")
// shortens with an ellipsis and keeps its full name in a tooltip.

const LONG = 'Idea · Open plan with steel beam and a long extra name';

const WIDTHS: [string, number, number][] = [
  ['desktop 1440', 1440, 900],
  ['laptop 1280', 1280, 800],
  ['small laptop 1024', 1024, 768],
  ['iPad upright 820', 820, 1180],
  ['iPad landscape 1180', 1180, 820],
];

async function freshStart(page: Page) {
  await page.goto('/?notour');
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      localStorage.clear();
      const req = indexedDB.deleteDatabase('keyval-store');
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
}

async function giveFirstFloorALongLayoutName(page: Page) {
  await page.evaluate((name) => {
    const st = (window as any).__flatplan.store;
    const first = st.getState().project.levels.find((l: any) => l.name === 'First floor');
    st.getState().commit('Name a layout', (d: any) => {
      const l = d.levels.find((x: any) => x.id === first.id);
      l.scheme = { group: l.id, name };
    });
    st.getState().setLevel(first.id);
  }, LONG);
}

/** Every visible piece of the bar, as a rectangle. */
async function barPieces(page: Page) {
  return page.evaluate(() => {
    const bar = document.querySelector('header.topbar')!;
    const out: { name: string; x: number; y: number; w: number; h: number }[] = [];
    const add = (name: string, el: Element) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') out.push({ name, x: r.left, y: r.top, w: r.width, h: r.height });
    };
    add('plan name', bar.querySelector('.brand')!);
    bar.querySelectorAll('.levels > *').forEach((el, i) => add(`floor tab ${i + 1} (${(el.textContent ?? '').trim().slice(0, 30)})`, el));
    add('ask bar', bar.querySelector('[data-testid="search-button"]')!);
    bar.querySelectorAll('.topbar-right > *').forEach((el, i) => add(`right group ${i + 1}`, el));
    return { out, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
  });
}

const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

for (const [label, width, height] of WIDTHS) {
  test(`header does not overlap at ${label}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await freshStart(page);
    await giveFirstFloorALongLayoutName(page);
    await page.waitForTimeout(300);
    const { out, scrollW, innerW } = await barPieces(page);
    expect(out.length).toBeGreaterThan(5);
    for (let i = 0; i < out.length; i++) {
      expect(out[i].x, `${out[i].name} starts inside the window`).toBeGreaterThanOrEqual(-0.5);
      expect(out[i].x + out[i].w, `${out[i].name} ends inside the window`).toBeLessThanOrEqual(innerW + 0.5);
      for (let j = i + 1; j < out.length; j++) expect(overlap(out[i], out[j]), `${out[i].name} overlaps ${out[j].name}`).toBe(false);
    }
    expect(scrollW).toBeLessThanOrEqual(innerW);
    await page.screenshot({ path: `/tmp/claude-0/s/502567128318/scratchpad/header-${width}.png`, clip: { x: 0, y: 0, width, height: 110 } });
  });
}

test('a long layout name shows an ellipsis and keeps its full name in a tooltip', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await freshStart(page);
  await giveFirstFloorALongLayoutName(page);
  const tab = page.locator('header.topbar .level-tab.on');
  await expect(tab).toHaveAttribute('title', new RegExp(`First floor.*${LONG.slice(0, 20)}`));
  const clipped = await tab.locator('.tab-option').evaluate((el) => el.scrollWidth > el.clientWidth);
  expect(clipped).toBe(true);
  expect(await tab.locator('.tab-option').evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
});

// The phone has its own, simpler header (name and one floor picker). Same promise.
test.describe('phone header', () => {
  const iphone = devices['iPhone 13'];
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: iphone.userAgent });

  test('the name and the floor picker do not overlap, and the long layout name is shortened', async ({ page }) => {
    await freshStart(page);
    await expect(page.getByTestId('phone-app')).toBeVisible();
    await giveFirstFloorALongLayoutName(page);
    await page.waitForTimeout(300);
    const pieces = await page.evaluate(() =>
      [...document.querySelectorAll('.phone-top > *')].map((el) => {
        const r = el.getBoundingClientRect();
        return { name: el.className, x: r.left, y: r.top, w: r.width, h: r.height };
      }),
    );
    expect(pieces.length).toBe(2);
    expect(overlap(pieces[0], pieces[1])).toBe(false);
    for (const p of pieces) expect(p.x + p.w).toBeLessThanOrEqual(390.5);
    const btn = page.getByTestId('phone-floor');
    await expect(btn).toHaveAttribute('title', new RegExp(LONG.slice(0, 20)));
    expect(await btn.locator('.phone-floor-name').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await page.screenshot({ path: '/tmp/claude-0/s/502567128318/scratchpad/header-390.png', clip: { x: 0, y: 0, width: 390, height: 110 } });
  });
});
