import { test, expect, type Page } from '@playwright/test';
import { goToFloor } from './shell';

// A corner sofa can have its chaise on either side: "Swap chaise side" mirrors it, and undo puts it back.

type Vec2 = { x: number; y: number };

async function freshStart(page: Page) {
  await page.goto('/?notour');
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('keyval-store');
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
}

const items = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels.find((l: any) => l.id === s.levelId).items as any[];
  });

async function clickPlan(page: Page, p: Vec2) {
  const s = (await page.evaluate((w) => (window as any).__flatplan.canvas.worldToScreen(w), p)) as Vec2;
  await page.mouse.move(s.x - 4, s.y);
  await page.mouse.move(s.x, s.y);
  await page.mouse.click(s.x, s.y);
}

test('corner sofa: swap the chaise side', async ({ page }) => {
  await freshStart(page);
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await goToFloor(page, 'First floor');
  const before = (await items(page)).length;
  await page.getByLabel('Search furniture').fill('corner sofa');
  await page.getByTestId('catalogue-sofa-corner').click();
  await clickPlan(page, { x: 2200, y: 5200 });
  let all = await items(page);
  expect(all.length).toBe(before + 1);
  const sofa = () => items(page).then((a) => a.find((i) => i.catalogueId === 'sofa-corner'));
  expect((await sofa()).params?.mirror).toBeFalsy();
  await page.getByTestId('item-mirror').click();
  expect((await sofa()).params?.mirror).toBe(1);
  await page.screenshot({ path: 'test-results/corner-sofa-mirrored.png' });
  await page.getByTestId('item-mirror').click();
  expect((await sofa()).params?.mirror).toBeFalsy();
});
