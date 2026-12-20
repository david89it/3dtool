import { test, expect, type Page } from '@playwright/test';
import { freshStart, items } from './piece';
import { goToFloor } from './shell';

// Copy and paste furniture between layouts: copy on Layout A, switch to Layout B with the pill, paste,
// and the count goes up by one; one undo takes it away again.

async function putSofa(page: Page) {
  return page.evaluate(() => {
    const st = (window as any).__flatplan.store.getState();
    let id = '';
    st.editLevel('Add sofa', (L: any) => {
      id = 'sofa-test';
      L.items.push({ id, catalogueId: 'sofa-2', pos: { x: 2250, y: 5000 }, rotationDeg: 90, dims: { w: 1900, d: 950, h: 850 }, finish: '#336699' });
    });
    st.select({ kind: 'item', id });
    return id;
  });
}

const pill = (page: Page) => page.getByTestId('option-switcher');

test('copy on one layout, paste on another, undo removes it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await freshStart(page);
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await goToFloor(page, 'Second floor');
  await putSofa(page);
  const start = (await items(page)).length;

  await page.keyboard.press('Control+c');
  await expect(page.getByText('Copied 1 piece')).toBeVisible();

  await pill(page).click();
  await page.getByRole('menuitem', { name: '＋ Try an alternative' }).click();
  await expect(pill(page)).toContainText('Layout B');
  expect((await items(page)).length).toBe(start);

  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await items(page)).length).toBe(start + 1);
  await expect(page.getByText(/Pasted 1 piece from Layout A/)).toBeVisible();
  // Same spot, same finish, a new id, and it is selected.
  const selId = await page.evaluate(() => (window as any).__flatplan.store.getState().selection?.id);
  const pasted = (await items(page)).find((i) => i.id === selId);
  expect(pasted).toMatchObject({ catalogueId: 'sofa-2', finish: '#336699', pos: { x: 2250, y: 5000 } });
  expect(selId).not.toBe('sofa-test');

  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await items(page)).length).toBe(start);

  // The touch way: the Paste button on the plan.
  await page.getByTestId('paste-chip').click();
  await expect.poll(async () => (await items(page)).length).toBe(start + 1);
  expect(errors).toEqual([]);
});

test('Copy in the selection bar, Paste in the empty-space menu', async ({ page }) => {
  await freshStart(page);
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await goToFloor(page, 'Second floor');
  await putSofa(page);
  const start = (await items(page)).length;
  await expect(page.getByTestId('sel-dup')).toHaveText('Duplicate');
  await page.getByTestId('sel-copy').click();
  await expect(page.getByText('Copied 1 piece')).toBeVisible();
  // Right-click empty space: the menu offers Paste.
  const box = (await page.getByTestId('plan-canvas').boundingBox())!;
  await page.mouse.click(box.x + 40, box.y + 80, { button: 'right' });
  await page.getByRole('menuitem', { name: 'Paste' }).click();
  await expect.poll(async () => (await items(page)).length).toBe(start + 1);
});
