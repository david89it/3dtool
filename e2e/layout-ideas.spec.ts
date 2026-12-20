import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { menuItem } from './shell';
import { CONCEPTS } from './layout-ideas-concepts';

// "Add Claude's layout ideas": every floor gets ready-made alternative layouts, built from its
// main layout, without touching what is there. Running it twice adds nothing; undo takes them all
// away in one step. This spec also saves a plan picture and a 3D picture of every idea to
// docs/variants/, with an index.json that lists them.

const FLOORS: Record<string, string> = { 'lvl-first': 'first', 'lvl-half': 'half', 'lvl-second': 'second', 'lvl-loft': 'loft' };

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

const levelCount = (page: Page) => page.evaluate(() => (window as any).__flatplan.store.getState().project.levels.length as number);
const toastText = (page: Page) => page.locator('.toast').last();
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface IdeaInfo {
  floor: string;
  levelId: string;
  name: string;
  summary: string;
  notes: string[];
}

/** Every idea layout in the plan, in floor and project order, with its summary and notes read off its pins. */
const readIdeas = (page: Page) =>
  page.evaluate((floors) => {
    const p = (window as any).__flatplan.store.getState().project;
    const out: any[] = [];
    for (const l of p.levels) {
      const name: string | undefined = l.scheme?.name;
      if (!name?.startsWith('Idea · ')) continue;
      const main = p.levels.find((m: any) => m.id === l.scheme.group);
      const old = new Set((main.markers ?? []).map((m: any) => m.text));
      const fresh = (l.markers ?? []).filter((m: any) => !old.has(m.text)).map((m: any) => m.text as string);
      const idea = fresh.find((t: string) => t.startsWith('IDEA: ')) ?? fresh[0] ?? '';
      out.push({
        floor: floors[l.scheme.group] ?? l.scheme.group,
        levelId: l.id,
        name: name.replace('Idea · ', ''),
        summary: idea.replace(/^IDEA: /, ''),
        notes: fresh.filter((t: string) => t !== idea),
      });
    }
    return out as IdeaInfo[];
  }, FLOORS);

test('layout ideas: added from the menu, once, with one undo, and nothing of hers changed', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await freshStart(page);
  expect(await levelCount(page)).toBe(5);
  const before = await page.evaluate(() => JSON.stringify((window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first')));

  await menuItem(page, "Add Claude's layout ideas");
  await expect(toastText(page)).toContainText(/Added \d+ layout ideas\. Flip through them with the layout pill\./);
  const n = (await levelCount(page)) - 5;
  expect(n).toBeGreaterThanOrEqual(12);
  expect((await readIdeas(page)).length).toBe(n);

  // The main layout of a floor is untouched (apart from being named Layout A).
  const after = await page.evaluate(() => JSON.stringify((window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first')));
  const strip = (s: string) => { const o = JSON.parse(s); delete o.scheme; return o; };
  expect(strip(after)).toEqual(strip(before));

  // The layout pill lists them and can add them too; a second run adds nothing.
  await page.getByTestId('option-switcher').click();
  await expect(page.getByRole('menuitemradio', { name: /Idea · Open plan with steel beam/ }).or(page.getByRole('menuitemradio', { name: /Idea ·/ }).first())).toBeVisible();
  await page.getByTestId('add-ideas').click();
  await expect(toastText(page)).toContainText('already in your plan');
  expect(await levelCount(page)).toBe(5 + n);

  // One undo takes them all away; redo brings them back.
  await page.locator('.undo-group').getByRole('button', { name: /Undo/ }).first().click();
  expect(await levelCount(page)).toBe(5);
  await page.keyboard.press('Control+Shift+z');
  expect(await levelCount(page)).toBe(5 + n);

  expect(errors).toEqual([]);
});

test('layout ideas: a picture of every idea: plan, eye level inside the room, overview of that floor', async ({ page }) => {
  test.setTimeout(1_800_000); // 3D is drawn in software here
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await freshStart(page);
  await menuItem(page, "Add Claude's layout ideas");
  const ideas = await readIdeas(page);
  expect(ideas.length).toBeGreaterThanOrEqual(12);
  mkdirSync('docs/variants', { recursive: true });

  const counters: Record<string, number> = {};
  const index: Record<string, unknown>[] = [];
  for (const idea of ideas) {
    counters[idea.floor] = (counters[idea.floor] ?? 0) + 1;
    const base = `${idea.floor}-${counters[idea.floor]}-${slug(idea.name)}`;
    const key = Object.keys(CONCEPTS).filter((k) => k.startsWith(idea.floor + '/'))[counters[idea.floor] - 1];
    const c = CONCEPTS[key];
    expect(c, `concept for ${idea.floor} ${idea.name}`).toBeTruthy();
    index.push({ floor: idea.floor, name: idea.name, summary: idea.summary, ...c, notes: idea.notes, plan: `${base}-plan.png`, eyeLevel: `${base}-eye.png`, overview: `${base}-floor.png` });
  }

  // Plan pictures.
  for (let i = 0; i < ideas.length; i++) {
    await page.evaluate((id) => (window as any).__flatplan.store.getState().setLevel(id), ideas[i].levelId);
    await page.evaluate(() => (window as any).__flatplan.canvas.fit());
    await page.waitForTimeout(400);
    await page.locator('canvas').first().screenshot({ path: `docs/variants/${index[i].plan}` });
  }

  // 3D: from inside the key room at eye level, then an overview that shows only that floor.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 60_000 });
  await page.getByRole('radio', { name: 'Overview' }).click();
  for (let i = 0; i < ideas.length; i++) {
    const c = index[i] as unknown as { eye: [number, number, number, number] };
    // The other floors show their main layout, so the picture is about this idea only.
    await page.evaluate(
      ([group, id]) => {
        const st = (window as any).__flatplan.store.getState();
        for (const g of ['lvl-first', 'lvl-half', 'lvl-second', 'lvl-loft']) if (g !== group) st.setLevel(g);
        st.setLevel(id);
      },
      [Object.keys(FLOORS).find((k) => FLOORS[k] === ideas[i].floor)!, ideas[i].levelId],
    );
    await page.waitForTimeout(2500);
    const elev: number = await page.evaluate((id) => (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === id).elevation / 1000, ideas[i].levelId);
    const [sx, sy, lx, ly] = c.eye;
    const eye = elev + 1.55;
    await page.evaluate(([a, b]) => (window as any).__flatplan3d.place(a, b), [[sx / 1000, eye, sy / 1000], [lx / 1000, elev + 1.1, ly / 1000]] as any);
    await page.waitForTimeout(3500);
    await page.locator('.view3d-stage').screenshot({ path: `docs/variants/${index[i].eyeLevel}` });
    const half = ideas[i].floor === 'half';
    const cx = half ? 3.4 : 2.3;
    const cz = half ? -1.9 : 3.4;
    await page.evaluate(([a, b]) => (window as any).__flatplan3d.place(a, b), [[cx + 1.2, elev + (half ? 4.8 : 9.5), cz + (half ? 4.8 : 8)], [cx, elev, cz]] as any);
    await page.waitForTimeout(3500);
    await page.locator('.view3d-stage').screenshot({ path: `docs/variants/${index[i].overview}` });
  }
  writeFileSync('docs/variants/index.json', JSON.stringify(index, null, 2) + '\n');
  expect(errors).toEqual([]);
});
