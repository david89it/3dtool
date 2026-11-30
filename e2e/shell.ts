import type { Page } from '@playwright/test';

// Helpers for the v2 shell: one Menu (the dots) holds File, Versions, Settings, Units, Help and
// Report; Share holds the print pack; Checks and Budget are buttons on the mode strip.

export const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu', exact: true });

/** Open the Menu and pick one of its items by name. */
export async function menuItem(page: Page, name: string | RegExp) {
  await menuButton(page).click();
  await page.getByRole('menu', { name: 'Menu' }).getByRole('menuitem', { name }).click();
}

export const openSettings = (page: Page) => menuItem(page, 'Settings…');
export const openVersions = (page: Page) => menuItem(page, 'Versions…');
export const openReport = (page: Page) => menuItem(page, 'Report a problem…');
export const openShortcuts = (page: Page) => menuItem(page, 'Keyboard shortcuts');

/** Pick a Share item, e.g. "Print or save as PDF…". */
export async function shareItem(page: Page, name: string | RegExp) {
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await page.getByRole('menu', { name: 'Share' }).getByRole('menuitem', { name }).click();
}

export const openBudget = (page: Page) => page.getByTestId('budget-button').click();
export const openChecks = (page: Page) => page.getByTestId('checks-button').click();

/** Switch the units from the Menu. */
export async function setUnits(page: Page, name: 'Metres and millimetres' | 'Feet and inches') {
  await menuButton(page).click();
  await page.getByRole('menu', { name: 'Menu' }).getByRole('radio', { name }).click();
  await page.keyboard.press('Escape');
}

/** Show the survey detail (plan image controls, ≈ marks, pins); tests that trace over an image need it. */
export async function surveyView(page: Page) {
  await page.getByRole('radio', { name: 'Survey' }).click();
}

/** Open an item's folded "Buying" section (cost, shop, link, status) if it is closed. */
export async function openBuying(page: Page) {
  const buying = page.getByTestId('buying-section');
  if ((await buying.getAttribute('open')) === null) await buying.locator('summary').click();
}

/** Go to a floor by name: its tab, or under "More floors" when the tabs do not all fit. */
export async function goToFloor(page: Page, name: string) {
  const tab = page.getByRole('navigation', { name: 'Floors' }).getByRole('button', { name: new RegExp('^' + name) });
  if ((await tab.count()) === 0) {
    await page.getByTestId('floor-more').click();
    await page.getByRole('menu', { name: 'More floors' }).getByRole('menuitem', { name: new RegExp('^' + name) }).click();
    return;
  }
  await tab.click();
}
