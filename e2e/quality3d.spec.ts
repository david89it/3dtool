import { test, expect } from '@playwright/test';

// 3D picture quality is automatic; the override lives under "Advanced", and the photo button is in the main panel.
test('3D quality is automatic with an override under Advanced', async ({ page }) => {
  test.setTimeout(150_000); // Beautiful is slow to draw in software
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('photo-button')).toBeVisible();
  // Not in the main panel until Advanced is opened.
  await expect(page.getByRole('radiogroup', { name: 'Picture quality' })).toBeHidden();
  await page.getByTestId('advanced-3d').locator('summary').click();
  const group = page.getByRole('radiogroup', { name: 'Picture quality' });
  await expect(group.getByRole('radio', { name: 'Auto' })).toHaveAttribute('aria-checked', 'true');
  // Under test automation Auto picks Fast.
  await expect(page.getByTestId('quality-summary')).toContainText('using Fast');
  await group.getByRole('radio', { name: 'Beautiful' }).click();
  await expect(group.getByRole('radio', { name: 'Beautiful' })).toHaveAttribute('aria-checked', 'true');
  await page.waitForTimeout(1500);
  await group.getByRole('radio', { name: 'Auto' }).click();
  await expect(page.getByTestId('view3d')).toBeVisible();
  expect(errors).toEqual([]);
});
