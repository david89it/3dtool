import { test, expect, type Page } from '@playwright/test';

// The v2 shell: one slim top bar, three modes, Checks and Budget as overlays, the Design / Survey
// switch, finishes in the room's details, and the item panel with Buying folded away.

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

const store = (page: Page) => page.evaluate(() => {
  const s = (window as any).__flatplan.store.getState();
  return { mode: s.mode, selection: s.selection };
});

/** Go to the first floor and select its first room (from the store, so the test is about the panels). */
async function selectFirstRoom(page: Page) {
  await page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    const first = s.project.levels.find((l: any) => l.name === 'First floor') ?? s.project.levels[0];
    s.setLevel(first.id);
    const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === first.id);
    (window as any).__flatplan.store.getState().select({ kind: 'room', id: L.rooms[0].id });
  });
}

test.describe('v2 shell', () => {
  test('one slim top bar: name, floors, Ask bar, Undo, Redo, Share and a Menu; nothing duplicated', async ({ page }) => {
    await freshStart(page);
    const bar = page.locator('header.topbar');
    await expect(bar.getByTestId('search-button')).toContainText('Ask or search');
    await expect(bar.getByRole('button', { name: 'Undo' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Redo' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Share' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Menu' })).toBeVisible();
    await expect(bar.getByRole('navigation', { name: 'Floors' })).toBeVisible();
    // These now live in the Menu, not on the bar.
    for (const gone of ['Versions', 'Settings', 'Report a problem', 'Keyboard shortcuts', 'Metres and millimetres']) {
      await expect(bar.getByRole('button', { name: gone, exact: true })).toHaveCount(0);
    }
    // The Ask bar opens the command palette.
    await bar.getByTestId('search-button').click();
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Search' })).toHaveCount(0);
  });

  test('the Menu holds File, Versions, Settings, Units, Help and Report; Start again is in Settings > Advanced', async ({ page }) => {
    await freshStart(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    const menu = page.getByRole('menu', { name: 'Menu' });
    for (const name of ['Save a copy to my computer', 'Open a saved plan…', 'Versions…', 'Settings…', 'Measure on site', 'Show the tour again', 'Keyboard shortcuts', 'Report a problem…']) {
      await expect(menu.getByRole('menuitem', { name })).toBeVisible();
    }
    await expect(menu.getByRole('radio', { name: 'Metres and millimetres' })).toBeVisible();
    await expect(menu.getByRole('radio', { name: 'Feet and inches' })).toBeVisible();
    await expect(menu.getByText('Start again', { exact: false })).toHaveCount(0);
    await menu.getByRole('radio', { name: 'Feet and inches' }).click();
    expect(await page.evaluate(() => (window as any).__flatplan.store.getState().units)).toBe('imperial');
    // The menu stays open after picking a unit; Settings is one more click.
    await page.getByRole('menu', { name: 'Menu' }).getByRole('menuitem', { name: 'Settings…' }).click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog.getByRole('button', { name: /Start again from the agent's plan|Start a new empty plan/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('three modes: Plan, Furnish and finish, 3D; Trace, Openings and Advice are gone', async ({ page }) => {
    await freshStart(page);
    const modes = page.getByRole('navigation', { name: 'Modes' });
    await expect(modes.getByRole('button')).toHaveCount(3);
    for (const gone of ['Trace', 'Openings', 'Advice']) await expect(modes.getByRole('button', { name: gone })).toHaveCount(0);
    expect((await store(page)).mode).toBe('plan');
    // Plan: walls and doors and windows in one panel.
    await expect(page.getByRole('complementary', { name: 'Tools' }).getByRole('heading', { name: 'Walls' })).toBeVisible();
    await expect(page.getByTestId('palette-door')).toBeVisible();
    await modes.getByRole('button', { name: 'Furnish and finish' }).click();
    expect((await store(page)).mode).toBe('furnish');
    await expect(page.getByLabel('Search furniture')).toBeVisible();
    await modes.getByRole('button', { name: '3D' }).click();
    await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press('Tab');
    await expect.poll(async () => (await store(page)).mode).toBe('plan');
  });

  test('Design (the default) hides the survey chrome; Survey shows it and is remembered', async ({ page }) => {
    await freshStart(page);
    const design = page.getByRole('radio', { name: 'Design' });
    const survey = page.getByRole('radio', { name: 'Survey' });
    await expect(design).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('region', { name: 'Plan image' })).toHaveCount(0);
    await expect(page.getByTestId('level-panel').getByText('To measure on site')).toHaveCount(0);
    // A room on a floor that is not the loft has no sloped-ceiling controls in Design.
    await selectFirstRoom(page);
    await expect(page.getByTestId('room-panel')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sloped ceiling' })).toHaveCount(0);

    await survey.click();
    await expect(survey).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('region', { name: 'Plan image' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sloped ceiling' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('flatplan.viewmode'))).toBe('survey');
    await page.evaluate(() => (window as any).__flatplan.store.getState().select(null));
    await expect(page.getByTestId('level-panel').getByText('To measure on site')).toBeVisible();

    // Remembered per browser.
    await page.reload();
    await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
    await expect(page.getByRole('radio', { name: 'Survey' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('radio', { name: 'Design' }).click();
    await expect(page.getByRole('region', { name: 'Plan image' })).toHaveCount(0);
  });

  test('Checks is an overlay with a badge, not a mode', async ({ page }) => {
    await freshStart(page);
    await page.evaluate(() => {
      const s = (window as any).__flatplan.store.getState();
      s.setLevel(s.project.levels.find((l: any) => l.name === 'First floor').id);
    });
    const button = page.getByTestId('checks-button');
    await expect(page.getByTestId('advice-badge')).toBeVisible();
    await button.click();
    const panel = page.getByTestId('advice-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId('issue').first()).toBeVisible();
    expect((await store(page)).mode).toBe('plan');
    // It stays over the plan while she changes mode, and Esc closes it.
    await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Furnish and finish' }).click();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
  });

  test('Budget is an overlay whose headline agrees with its table and says what is priced', async ({ page }) => {
    await freshStart(page);
    await page.getByTestId('budget-button').click();
    const panel = page.getByTestId('budget-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId('budget-headline')).toHaveText(/^£0 from 0 priced items · \d+ items? without a price$/);
    await expect(panel.getByRole('tab', { name: 'Your spend' })).toBeVisible();
    await expect(panel.getByRole('tab', { name: 'What to order' })).toBeVisible();
    // No built-in prices: every price box starts empty.
    await expect(panel.getByLabel('Paint price')).toHaveValue('');
    await panel.getByLabel('Paint price').fill('18');
    await panel.getByLabel('Paint price').press('Enter');
    await expect(panel.getByTestId('budget-headline')).toHaveText(/from 1 priced item/);
    await panel.getByRole('tab', { name: 'What to order' }).click();
    await expect(panel.getByTestId('deco-row').first()).toContainText('m²');
    await expect(panel.getByTestId('deco-row').first()).toContainText('L');
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
  });

  test('finishes are in the room details in Furnish and finish', async ({ page }) => {
    await freshStart(page);
    await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Furnish and finish' }).click();
    await selectFirstRoom(page); // changing mode clears the selection
    const finishes = page.getByRole('region', { name: 'Finishes' });
    await expect(finishes).toBeVisible();
    await finishes.getByRole('radio', { name: 'Walnut' }).click();
    const floor = await page.evaluate(() => {
      const s = (window as any).__flatplan.store.getState();
      const L = s.project.levels.find((l: any) => l.id === s.levelId);
      return L.rooms.find((r: any) => r.id === s.selection.id).floorFinish;
    });
    expect(floor).toBe('floor-walnut');
    await finishes.getByRole('tab', { name: 'Walls' }).click();
    await expect(finishes.getByRole('radiogroup', { name: 'Wall colour' })).toBeVisible();
  });

  test('an item shows look and size first, with Cost, Shop, Link and Status folded under Buying', async ({ page }) => {
    await freshStart(page);
    await page.evaluate(() => {
      const s = (window as any).__flatplan.store.getState();
      const first = s.project.levels.find((l: any) => l.name === 'First floor');
      s.setLevel(first.id);
      s.editLevel('test sofa', (L: any) => {
        const room = L.rooms[0];
        const pts = room.boundary.map((id: string) => L.nodes.find((n: any) => n.id === id).pos);
        const cx = pts.reduce((t: number, p: any) => t + p.x, 0) / pts.length;
        const cy = pts.reduce((t: number, p: any) => t + p.y, 0) / pts.length;
        L.items.push({ id: 'shell-sofa', catalogueId: 'sofa-3', pos: { x: cx, y: cy }, rotationDeg: 0, dims: { w: 2000, d: 900, h: 850 } });
      });
      s.setMode('furnish');
      (window as any).__flatplan.store.getState().select({ kind: 'item', id: 'shell-sofa' });
    });
    const panel = page.getByTestId('item-panel');
    await expect(panel).toBeVisible();
    const buying = panel.getByTestId('buying-section');
    await expect(buying).toBeVisible();
    await expect(buying).not.toHaveAttribute('open', '');
    await expect(panel.getByRole('textbox', { name: 'Price in pounds' })).toBeHidden();
    await buying.locator('summary').click();
    await expect(panel.getByRole('textbox', { name: 'Price in pounds' })).toBeVisible();
    await expect(panel.getByRole('textbox', { name: 'Supplier' })).toBeVisible();
  });

  test('without a Claude key Furnish shows one button, and its dialog a quiet hint, not the key note', async ({ page }) => {
    await freshStart(page);
    await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Furnish and finish' }).click();
    await expect(page.getByTestId('add-piece')).toHaveText('＋ Add your own piece');
    await page.getByTestId('add-piece').click();
    await expect(page.getByTestId('connect-hint')).toHaveText('Connect Claude to read links and photos');
    await expect(page.getByText('Add your Claude key in Settings')).toHaveCount(0);
  });
});
