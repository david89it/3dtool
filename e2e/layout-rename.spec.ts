import { test, expect } from '@playwright/test';
import { freshStart } from './piece';

// Renaming a layout is easy to find: in the pill menu even with a single layout, and by double-clicking the name.

const pill = (page: import('@playwright/test').Page) => page.getByTestId('option-switcher');
const input = (page: import('@playwright/test').Page) => page.getByRole('textbox', { name: 'Layout name' });

test('rename a single layout from the menu, on Enter, trimmed', async ({ page }) => {
  await freshStart(page);
  await pill(page).click();
  await page.getByRole('menuitem', { name: /^Rename/ }).click();
  await input(page).fill('   Cosy plan  ');
  await page.keyboard.press('Enter');
  await expect(pill(page)).toContainText('Cosy plan');
  expect(await pill(page).innerText()).not.toContain('  ');
});

test('double-click the name to rename; blur saves; an empty name keeps the old one', async ({ page }) => {
  await freshStart(page);
  await pill(page).dblclick();
  await expect(input(page)).toBeFocused();
  await input(page).fill('Open kitchen');
  // Tap elsewhere (what the iPad does when the keyboard is dismissed): the name is saved.
  await page.getByText(/^Layouts of/).click();
  await expect(pill(page)).toContainText('Open kitchen');

  await pill(page).dblclick();
  await input(page).fill('   ');
  await page.keyboard.press('Enter');
  await expect(pill(page)).toContainText('Open kitchen');
});

test('a long layout name still shortens in the floor tab', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await freshStart(page);
  await pill(page).dblclick();
  await input(page).fill('Idea · Open plan with steel beam and a long extra name');
  await page.keyboard.press('Enter');
  const tab = page.locator('header.topbar .level-tab.on');
  expect(await tab.locator('.tab-option').evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
  expect(await tab.locator('.tab-option').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});
