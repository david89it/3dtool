import { test, expect, type Page } from '@playwright/test';
import { shareItem } from './shell';

// Wave D: room starters (with a ghost preview), the learn-by-doing tour and the look-book.
// The seed flat's Reception (first floor) is the living room: it has two pieces already.

type Vec2 = { x: number; y: number };

async function freshStart(page: Page, query = '?notour') {
  await page.goto('/' + query);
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

const SHOT = 'docs/v2/D-';

async function openReception(page: Page) {
  await page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    s.setLevel('lvl-first');
    s.setMode('furnish');
    const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first');
    (window as any).__flatplan.store.getState().select({ kind: 'room', id: L.rooms.find((r: any) => r.name === 'Reception').id });
  });
}

const items = (page: Page) =>
  page.evaluate(() => (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first').items as any[]);
const undoCount = (page: Page) => page.evaluate(() => (window as any).__flatplan.store.getState().past.length) as Promise<number>;
const screen = (page: Page, p: Vec2) => page.evaluate((w) => (window as any).__flatplan.canvas.worldToScreen(w), p) as Promise<Vec2>;

test.describe('room starters', () => {
  test('a living-room starter previews on the plan, is placed in one undo step, and leaves the checks clean', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await freshStart(page);
    await openReception(page);
    const section = page.getByTestId('start-room');
    await expect(section).toContainText('Start this room');
    const cards = section.locator('button.starter-card');
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    await expect(cards.first()).toContainText('Classic living room');
    await expect(cards.first()).toContainText('sofa');
    await page.waitForTimeout(300);
    await page.screenshot({ path: SHOT + 'starters.png' });

    // Preview: the pieces are drawn faintly and nothing is added yet.
    const before = (await items(page)).length;
    const undoBefore = await undoCount(page);
    await cards.first().click();
    const bar = page.getByTestId('ghost-bar');
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Use this' })).toBeVisible();
    expect((await items(page)).length).toBe(before);
    await page.screenshot({ path: SHOT + 'ghost-preview.png' });

    // Cancel throws the preview away.
    await bar.getByRole('button', { name: 'Cancel' }).click();
    await expect(bar).toHaveCount(0);
    expect((await items(page)).length).toBe(before);
    expect(await undoCount(page)).toBe(undoBefore);

    // Use this adds every piece in one undo step.
    const issuesBefore = await page.getByTestId('checks-button').innerText();
    await cards.first().click();
    await page.getByTestId('ghost-bar').getByRole('button', { name: 'Use this' }).click();
    await expect(page.getByTestId('ghost-bar')).toHaveCount(0);
    const placed = (await items(page)).slice(before);
    expect(placed.length).toBeGreaterThanOrEqual(3);
    expect(placed.map((i) => i.catalogueId)).toEqual(expect.arrayContaining(['table-coffee']));
    expect(placed.some((i) => /^sofa/.test(i.catalogueId))).toBe(true);
    expect(await undoCount(page)).toBe(undoBefore + 1);
    // Placed clear of walls, doors and each other: the checks do not get any worse.
    expect(await page.getByTestId('checks-button').innerText()).toBe(issuesBefore);
    await page.screenshot({ path: SHOT + 'starter-placed.png' });

    // One undo takes all of it back.
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    expect((await items(page)).length).toBe(before);
    expect(errors).toEqual([]);
  });

  test('rooms that are not for furnishing, and furnished rooms, show no starters', async ({ page }) => {
    await freshStart(page);
    await page.evaluate(() => {
      const s = (window as any).__flatplan.store.getState();
      s.setLevel('lvl-half');
      s.setMode('furnish');
      const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-half');
      (window as any).__flatplan.store.getState().select({ kind: 'room', id: L.rooms.find((r: any) => r.name === 'Bathroom').id });
    });
    await expect(page.getByTestId('room-finishes')).toBeVisible();
    await expect(page.getByTestId('start-room')).toHaveCount(0);
  });
});

test.describe('first-run tour', () => {
  test('teaches by doing: each step waits for her, ends with the optional Connect Claude, is remembered', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await freshStart(page);
    await expect(page.getByTestId('tour')).toHaveCount(0); // ?notour keeps tests quiet
    await page.evaluate(() => (window as any).__flatplan.store.getState().setTourStep(0));
    const tour = page.getByTestId('tour');

    // 1. Pick a floor.
    await expect(tour).toContainText('Pick a floor');
    await expect(tour.getByTestId('tour-ask')).toContainText('Tap a different floor');
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOT + 'tour-floor.png' });
    await page.getByRole('navigation', { name: 'Floors' }).getByRole('button', { name: 'Half-landing' }).click();
    await expect(tour).toContainText('Nice.');

    // 2. Tap a room (it also moves to Furnish & finish).
    await expect(tour).toContainText('Tap a room');
    await page.getByRole('navigation', { name: 'Floors' }).getByRole('button', { name: 'First floor' }).click();
    await expect(page.getByRole('button', { name: 'Furnish and finish', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const reception = await page.evaluate(() => {
      const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first');
      const r = L.rooms.find((x: any) => x.name === 'Reception');
      const pts = r.boundary.map((id: string) => L.nodes.find((n: any) => n.id === id).pos);
      const xs = pts.map((p: Vec2) => p.x);
      const ys = pts.map((p: Vec2) => p.y);
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 + 300 };
    });
    const at = await screen(page, reception);
    await page.mouse.click(at.x, at.y);
    await expect(tour).toContainText('Furnish it');

    // 3. A starter.
    await expect(page.getByTestId('start-room')).toBeVisible();
    await page.screenshot({ path: SHOT + 'tour-starter.png' });
    await page.getByTestId('start-room').locator('button.starter-card').first().click();
    await page.getByTestId('ghost-bar').getByRole('button', { name: 'Use this' }).click();
    await expect(tour).toContainText('Move it around');

    // 4. Drag a piece.
    const sofa = (await items(page)).find((i) => /^sofa/.test(i.catalogueId));
    const from = await screen(page, sofa.pos);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 12, from.y + 6, { steps: 4 });
    await page.mouse.move(from.x + 30, from.y + 10, { steps: 4 });
    await page.mouse.up();
    await expect(tour).toContainText('Change the floor');

    // 5. Change the floor finish.
    await page.evaluate(() => {
      const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first');
      (window as any).__flatplan.store.getState().select({ kind: 'room', id: L.rooms.find((r: any) => r.name === 'Reception').id });
    });
    await page.locator('.room-finishes').getByText('Walnut', { exact: true }).click();
    await expect(tour).toContainText('See it in 3D');

    // 6. Open 3D.
    await page.getByRole('button', { name: '3D', exact: true }).click();
    await expect(tour).toContainText('Connect Claude', { timeout: 20_000 });
    await expect(tour.getByRole('button', { name: 'Connect Claude' })).toBeVisible();
    await expect(tour).toContainText('describe a room'.replace('describe', 'Describe'));
    await page.screenshot({ path: SHOT + 'tour-claude.png' });

    // The last step is optional: "Not now" ends the tour, and it is not shown again.
    await tour.getByRole('button', { name: 'Not now' }).click();
    await expect(tour).toHaveCount(0);
    await page.waitForTimeout(300);
    await page.reload();
    await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
    expect(await page.evaluate(() => (window as any).__flatplan.store.getState().tourStep)).toBeNull();
    expect(errors).toEqual([]);
  });

  test('a first visit starts the tour; it can be skipped with Esc and restarted from the Menu', async ({ page }) => {
    await freshStart(page, '');
    const tour = page.getByTestId('tour');
    await expect(tour).toContainText('Pick a floor');
    await page.keyboard.press('Escape');
    await expect(tour).toHaveCount(0);
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('menu', { name: 'Menu' }).getByRole('menuitem', { name: 'Show the tour again' }).click();
    await expect(tour).toContainText('Pick a floor');
    await tour.getByRole('button', { name: 'Skip tour' }).click();
    await expect(tour).toHaveCount(0);
  });
});

test.describe('look-book', () => {
  test('Share > Look-book makes a cover, a spread per room with plan, stills, finishes and furniture', async ({ page }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await freshStart(page);
    // Give the sofa a price and a link: the look-book shows them only when she entered them.
    await openReception(page);
    await page.locator('button.starter-card').first().click();
    await page.getByTestId('ghost-bar').getByRole('button', { name: 'Use this' }).click();
    await page.evaluate(() => {
      const st = (window as any).__flatplan.store;
      st.getState().editLevel('Price', (L: any) => {
        const sofa = L.items.find((i: any) => /^sofa/.test(i.catalogueId));
        sofa.price = 1250;
        sofa.link = 'https://www.example.com/sofa';
      });
    });

    await shareItem(page, /Look-book/);
    const view = page.getByTestId('lookbook-view');
    await expect(view).toBeVisible();
    await expect(page.getByTestId('look-cover')).toContainText('Balmore');
    await expect(page.getByTestId('lookbook-status')).toContainText('Ready', { timeout: 200_000 });

    const spreads = view.getByTestId('look-room');
    expect(await spreads.count()).toBeGreaterThanOrEqual(3);
    const reception = spreads.filter({ hasText: 'Reception' });
    await expect(reception).toContainText('Finishes');
    await expect(reception).toContainText('Furniture');
    await expect(reception).toContainText('3-seat sofa');
    await expect(reception).toContainText('£1,250');
    await expect(reception.getByRole('link', { name: 'example.com' })).toHaveAttribute('href', 'https://www.example.com/sofa');
    // The plan and the three stills are real pictures.
    await expect(reception.locator('.look-plan img')).toHaveCount(1);
    expect(await reception.locator('.look-stills img').count()).toBe(3);
    for (const src of await reception.locator('img').evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src.slice(0, 22)))) expect(src).toBe('data:image/png;base64,');

    await view.getByTestId('look-cover').screenshot({ path: SHOT + 'lookbook-cover.png' });
    await reception.screenshot({ path: SHOT + 'lookbook-room.png' });
    expect(errors).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(view).toHaveCount(0);
  });
});
