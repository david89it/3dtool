// Screenshots of the v2 shell for docs/v2/A-*.png. Usage: PW_PORT=5701 node scripts/shots-v2a.mjs [outDir]
import { chromium } from '@playwright/test';

const port = process.env.PW_PORT ?? '5701';
const out = process.argv[2] ?? 'docs/v2';
const base = `http://localhost:${port}/?notour`;

const browser = await chromium.launch();
for (const [w, h] of [
  [1440, 900],
  [1180, 820],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(base);
  await page.evaluate(async () => {
    localStorage.clear();
    await new Promise((r) => {
      const q = indexedDB.deleteDatabase('keyval-store');
      q.onsuccess = q.onerror = q.onblocked = () => r();
    });
  });
  await page.reload();
  await page.waitForFunction(() => window.__flatplan?.store.getState().ready);
  const shot = (name) => page.screenshot({ path: `${out}/A-${name}-${w}.png` });
  const st = (fn) => page.evaluate(fn);
  await page.waitForTimeout(600);
  await shot('plan-design');
  await page.getByRole('radio', { name: 'Survey' }).click();
  await page.waitForTimeout(450);
  await shot('plan-survey');
  await page.getByRole('radio', { name: 'Design' }).click();
  await st(() => {
    const s = window.__flatplan.store.getState();
    s.setMode('furnish');
    const L = s.project.levels.find((l) => l.id === s.levelId);
    s.select({ kind: 'room', id: L.rooms[0].id });
  });
  await page.waitForTimeout(500);
  await shot('furnish-room-finishes');
  await page.getByTestId('checks-button').click();
  await page.waitForTimeout(450);
  await shot('checks');
  await page.getByTestId('checks-button').click();
  await page.getByTestId('budget-button').click();
  await page.waitForTimeout(450);
  await shot('budget');
  await page.keyboard.press('Escape');
  await page.getByTestId('app-menu').click();
  await page.waitForTimeout(450);
  await shot('menu');
  await page.keyboard.press('Escape');
  await page.getByTestId('search-button').click();
  await page.waitForTimeout(450);
  await shot('ask');
  await page.keyboard.press('Escape');
  await st(() => window.__flatplan.store.getState().setMode('3d'));
  await page.waitForTimeout(2500);
  await shot('3d');
  await page.close();
}
await browser.close();
