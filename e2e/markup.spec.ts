import { test, expect, type Page } from '@playwright/test';
import { goToFloor, shareItem } from './shell';

// Markup: draw and comment on the plan, keep it across a reload, undo, and Send to Claude.

type Vec2 = { x: number; y: number };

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

const screen = (page: Page, p: Vec2) => page.evaluate((w) => (window as any).__flatplan.canvas.worldToScreen(w), p) as Promise<Vec2>;

const markup = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    const L = s.project.levels.find((l: any) => l.id === s.levelId);
    return { strokes: L.markup?.strokes.length ?? 0, notes: (L.markup?.notes ?? []).map((n: any) => ({ n: n.n, text: n.text })) };
  });

test('markup: draw, comment, reload, undo, and send to Claude', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await freshStart(page);
  await goToFloor(page, 'Second floor');

  await page.getByTestId('markup-button').click();
  await expect(page.getByTestId('markup-toolbar')).toBeVisible();

  // A freehand stroke with the mouse.
  const a = await screen(page, { x: 1500, y: 4500 });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(a.x + i * 12, a.y + Math.sin(i / 2) * 20);
  await page.mouse.up();
  expect((await markup(page)).strokes).toBe(1);

  // A comment: tap, type, Enter.
  await page.getByTestId('markup-tool-comment').click();
  const b = await screen(page, { x: 2500, y: 5200 });
  await page.mouse.click(b.x, b.y);
  await page.getByRole('textbox', { name: 'Comment' }).fill('Move the sofa to the window?');
  await page.keyboard.press('Enter');
  expect((await markup(page)).notes).toEqual([{ n: 1, text: 'Move the sofa to the window?' }]);

  // Undo takes the comment away (the stroke stays); redo brings it back.
  await page.keyboard.press('Control+z');
  expect(await markup(page)).toEqual({ strokes: 1, notes: [] });
  await page.keyboard.press('Control+Shift+z');
  expect((await markup(page)).notes).toHaveLength(1);

  // Outside markup mode she cannot select or move anything by accident, and the marks stay visible.
  await page.getByTestId('markup-exit').click();
  await expect(page.getByTestId('markup-surface')).toHaveCount(0);

  // Both persist across a reload.
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await goToFloor(page, 'Second floor');
  const after = await markup(page);
  expect(after.strokes).toBe(1);
  expect(after.notes).toHaveLength(1);

  // M comes back into the mode; Esc leaves it.
  await page.keyboard.press('m');
  await expect(page.getByTestId('markup-toolbar')).toBeVisible();
  // Esc leaves the mode.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('markup-toolbar')).toHaveCount(0);

  // Send to Claude on desktop: a dialog with the picture, copy buttons and the message.
  await shareItem(page, /Send markup to Claude/);
  const dlg = page.getByTestId('send-dialog');
  await expect(dlg).toBeVisible();
  await expect(page.getByTestId('send-picture')).toBeVisible();
  if (process.env.MARKUP_SHOT) await page.screenshot({ path: process.env.MARKUP_SHOT });
  await expect(page.getByTestId('send-share')).toHaveCount(0);
  await expect(page.getByTestId('send-copy-picture')).toBeVisible();
  await expect(page.getByTestId('send-download')).toBeVisible();
  const text = await page.getByTestId('send-text').inputValue();
  expect(text).toContain('1. Move the sofa to the window?');
  expect(text).toContain('Layout A');
  expect(text).toContain('1 freehand mark');
  await page.getByTestId('send-copy-text').click();
  await expect(dlg.getByRole('status')).toContainText('Text copied');
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('markup: pin menu (done, delete), eraser, and clear with a confirm', async ({ page }) => {
  await freshStart(page);
  await goToFloor(page, 'Second floor');
  await page.keyboard.press('m');
  await page.getByTestId('markup-tool-comment').click();
  const p1 = await screen(page, { x: 2500, y: 5200 });
  await page.mouse.click(p1.x, p1.y);
  await page.getByRole('textbox', { name: 'Comment' }).fill('First');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  // A tap on a pin opens its menu.
  await page.mouse.click(p1.x, p1.y);
  await page.getByTestId('markup-pin-menu').getByRole('button', { name: 'Mark done' }).click();
  const done = await page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels.find((l: any) => l.id === s.levelId).markup.notes[0].done;
  });
  expect(done).toBe(true);
  await page.mouse.click(p1.x, p1.y);
  await page.getByTestId('markup-pin-menu').getByRole('button', { name: 'Delete' }).click();
  expect((await markup(page)).notes).toEqual([]);

  // Draw, then erase it with a tap.
  await page.getByTestId('markup-tool-pen').click();
  const a = await screen(page, { x: 1500, y: 4500 });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(a.x + i * 10, a.y);
  await page.mouse.up();
  expect((await markup(page)).strokes).toBe(1);
  await page.getByTestId('markup-tool-eraser').click();
  await page.mouse.click(a.x + 50, a.y);
  expect((await markup(page)).strokes).toBe(0);

  // Clear asks first.
  await page.getByTestId('markup-tool-pen').click();
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(a.x + i * 10, a.y + 30);
  await page.mouse.up();
  await page.getByTestId('markup-clear').click();
  await page.getByRole('button', { name: 'Keep' }).click();
  expect((await markup(page)).strokes).toBe(1);
  await page.getByTestId('markup-clear').click();
  await page.getByTestId('markup-clear-yes').click();
  expect((await markup(page)).strokes).toBe(0);
});
