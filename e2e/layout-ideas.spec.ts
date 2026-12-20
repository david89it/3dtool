import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { menuItem } from './shell';
import { CONCEPTS, type InteriorView } from './layout-ideas-concepts';

// "Add Claude's layout ideas": every floor gets ready-made alternative layouts, built from its
// main layout, without touching what is there. Running it twice adds nothing; undo takes them all
// away in one step. This spec also saves a plan picture and a 3D picture of every idea to
// docs/variants/, with an index.json that lists them.

const FLOORS: Record<string, string> = { 'lvl-first': 'first', 'lvl-half': 'half', 'lvl-second': 'second', 'lvl-loft': 'loft' };
// The curated set: three furnished schemes and the lighter fallback on the first floor, one on the half-landing, two on the second floor and one on the loft.
const IDEA_COUNT = 8;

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
  await expect(toastText(page)).toContainText(/Added 8 layout ideas\. Flip through them with the layout pill\./);
  const n = (await levelCount(page)) - 5;
  expect(n).toBe(IDEA_COUNT);
  expect((await readIdeas(page)).length).toBe(n);

  // The main layout of a floor is untouched (apart from being named Layout A).
  const after = await page.evaluate(() => JSON.stringify((window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first')));
  const strip = (s: string) => { const o = JSON.parse(s); delete o.scheme; return o; };
  expect(strip(after)).toEqual(strip(before));

  // The layout pill lists them and can add them too; a second run adds nothing.
  await page.getByTestId('option-switcher').click();
  await expect(page.getByRole('menuitemradio', { name: /Idea · Interior · Japandi minimal/ })).toBeVisible();
  await page.getByTestId('add-ideas').click();
  await expect(toastText(page)).toContainText('Replaced 8 older ideas with 8 layout ideas');
  expect(await levelCount(page)).toBe(5 + n);

  // One undo takes them all away; redo brings them back.
  // Running it again was a step of its own (it replaced the ideas): undo it, then the first run.
  await page.locator('.undo-group').getByRole('button', { name: /Undo/ }).first().click();
  expect(await levelCount(page)).toBe(5 + n);
  await page.locator('.undo-group').getByRole('button', { name: /Undo/ }).first().click();
  expect(await levelCount(page)).toBe(5);
  await page.keyboard.press('Control+Shift+z');
  await page.keyboard.press('Control+Shift+z');
  expect(await levelCount(page)).toBe(5 + n);

  expect(errors).toEqual([]);
});

test('layout ideas: a picture of every idea: plan, two or three eye-level views, overview of that floor', async ({ page }) => {
  test.setTimeout(1_800_000); // 3D is drawn in software here
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await freshStart(page);
  await page.evaluate(() => localStorage.setItem('flatplan.quality3d', 'beautiful')); // the High tier
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await menuItem(page, "Add Claude's layout ideas");
  const everyIdea = await readIdeas(page);
  expect(everyIdea.length).toBe(IDEA_COUNT);
  // IDEAS_FLOOR=loft takes the pictures of one floor only (and leaves index.json alone, so the other floors' pictures stay as they are).
  const onlyFloor = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.IDEAS_FLOOR;
  const ideas = onlyFloor ? everyIdea.filter((i) => i.floor === onlyFloor) : everyIdea;
  expect(ideas.length).toBeGreaterThan(0);
  mkdirSync('docs/variants', { recursive: true });

  const counters: Record<string, number> = {};
  const index: Record<string, any>[] = [];
  const specs: InteriorView[][] = [];
  for (const idea of ideas) {
    counters[idea.floor] = (counters[idea.floor] ?? 0) + 1;
    const base = `${idea.floor}-${counters[idea.floor]}-${slug(idea.name)}`;
    const c = CONCEPTS[idea.name];
    expect(c, `concept for ${idea.floor} ${idea.name}`).toBeTruthy();
    const { views: _views, floor: _floor, ...text } = c;
    specs.push(c.views);
    index.push({ floor: idea.floor, name: idea.name, summary: idea.summary, ...text, notes: idea.notes, plan: `${base}-plan.png`, views: c.views.map((v, k) => ({ file: `${base}-view${k + 1}.png`, caption: v.caption })), overview: `${base}-floor.png` });
  }

  // Plan pictures (without the toast that says the ideas were added).
  await page.locator('.toast button').last().click({ timeout: 2000 }).catch(() => {});
  for (let i = 0; i < ideas.length; i++) {
    await page.evaluate((id) => (window as any).__flatplan.store.getState().setLevel(id), ideas[i].levelId);
    await page.evaluate(() => (window as any).__flatplan.canvas.fit());
    await page.waitForTimeout(400);
    await page.locator('canvas').first().screenshot({ path: `docs/variants/${index[i].plan}` });
  }

  // 3D: two interior pictures per idea (full-height walls and ceilings at eye level, like the app's room
  // Views), then an overview that shows only that floor. Only the 3D canvas is captured, without the hint bar.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 60_000 });
  await page.addStyleTag({ content: '.view3d-hud{display:none!important}' });
  const groupOf = (floor: string) => Object.keys(FLOORS).find((k) => FLOORS[k] === floor)!;
  const only = async (i: number) => {
    // The other floors show their main layout, so the picture is about this idea only.
    await page.evaluate(
      ([group, id]) => {
        const st = (window as any).__flatplan.store.getState();
        for (const g of ['lvl-first', 'lvl-half', 'lvl-second', 'lvl-loft']) if (g !== group) st.setLevel(g);
        st.setLevel(id);
      },
      [groupOf(ideas[i].floor), ideas[i].levelId],
    );
    await page.waitForTimeout(2500);
  };
  const murphy = (deploy: boolean) =>
    page.evaluate((dep) => {
      const st = (window as any).__flatplan.store;
      st.getState().commit('Wall bed', (d: any) => {
        const l = d.levels.find((x: any) => x.id === st.getState().levelId);
        for (const it of l.items) if (/murphy/.test(it.catalogueId)) it.state = dep ? 'deployed' : 'folded';
      });
    }, deploy);
  for (let i = 0; i < ideas.length; i++) {
    await only(i);
    for (let v = 0; v < specs[i].length; v++) {
      const view = specs[i][v];
      await murphy(!!view.deploy);
      await page.evaluate(([e, l, f]) => (window as any).__flatplanStill({ x: e[0], y: e[1], h: e[2] }, { x: l[0], y: l[1], h: l[2] }, f), [view.eye, view.look, view.fov] as any);
      await page.waitForTimeout(4000);
      await page.locator('.view3d-stage').screenshot({ path: `docs/variants/${index[i].views[v].file}` });
    }
    await murphy(false);
  }
  await page.getByRole('radio', { name: 'Overview' }).click();
  for (let i = 0; i < ideas.length; i++) {
    await only(i);
    const elev: number = await page.evaluate((id) => (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === id).elevation / 1000, ideas[i].levelId);
    const half = ideas[i].floor === 'half';
    const loft = ideas[i].floor === 'loft';
    const cx = half ? 3.4 : 2.3;
    const cz = half ? -1.9 : loft ? 3.1 : 3.4;
    const up = half ? 4.8 : loft ? 6.5 : 9.5;
    const back = half ? 4.8 : loft ? 5.5 : 8;
    await page.evaluate(([a, b]) => (window as any).__flatplan3d.place(a, b), [[cx + 1.2, elev + up, cz + back], [cx, elev, cz]] as any);
    await page.waitForTimeout(3500);
    await page.locator('.view3d-stage').screenshot({ path: `docs/variants/${index[i].overview}` });
  }
  // The Overview click hides nothing else; the hint bar is hidden by CSS above.
  if (!onlyFloor) writeFileSync('docs/variants/index.json', JSON.stringify(index, null, 2) + '\n');
  expect(errors).toEqual([]);
});
