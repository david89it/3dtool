import { test, expect, type Page } from '@playwright/test';

// Arched openings: the "Top shape" choice in the opening panel, the dashed head in the plan, and
// pictures of the arch from both sides at eye level in docs/render/arch-*.png.

const OUT = 'docs/render';

async function start(page: Page) {
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await page.evaluate(() => (window as any).__flatplan.store.getState().setLevel('lvl-first'));
}

async function edit(page: Page, recipe: string) {
  await page.evaluate((src) => {
    const prelude = `const W = (ax, ay, bx, by) => { const at = (id) => L.nodes.find((n) => n.id === id).pos; return L.walls.find((w) => { const a = at(w.a), b = at(w.b); return Math.abs(a.x - ax) < 2 && Math.abs(a.y - ay) < 2 && Math.abs(b.x - bx) < 2 && Math.abs(b.y - by) < 2; }); };`;
    const fn = new Function('L', prelude + src) as (L: any) => void;
    (window as any).__flatplan.store.getState().editLevel('Test edit', fn);
  }, recipe);
}

const headOf = (page: Page) =>
  page.evaluate(() => {
    const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first');
    return L.walls.flatMap((w: any) => w.openings).find((o: any) => o.id === 'o_arch')?.head;
  });

async function look(page: Page, name: string, cam: [number, number, number], at: [number, number, number]) {
  await page.evaluate(([c, t]) => window.__flatplan3d!.place(c as [number, number, number], t as [number, number, number]), [cam, at]);
  await page.waitForTimeout(900);
  await page.locator('.view3d-stage').screenshot({ path: `${OUT}/arch-${name}.png` });
}

test('arched openings: top shape choice, undo, and pictures from both sides', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1400, height: 900 });
  await start(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // A 1.7 m cased opening in the kitchen / reception wall.
  await edit(page, `W(-115, 3370, 2860, 3370).openings.push({ id: 'o_arch', type: 'opening', offset: 450, width: 1700, height: 2350, sill: 0 });`);
  await page.evaluate(() => (window as any).__flatplan.store.getState().select({ kind: 'opening', id: 'o_arch' }));
  const panel = page.getByTestId('opening-panel');
  const shape = panel.getByRole('radiogroup', { name: 'Top shape of the opening' });
  await expect(shape.getByRole('radio', { name: 'Square' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByTestId('head-hint')).toHaveCount(0);

  await shape.getByRole('radio', { name: 'Arch', exact: true }).click();
  expect(await headOf(page)).toBe('arch');
  await expect(panel.getByTestId('head-hint')).toContainText('starts');
  await shape.getByRole('radio', { name: 'Shallow arch' }).click();
  expect(await headOf(page)).toBe('segmental');
  await shape.getByRole('radio', { name: 'Square' }).click();
  expect(await headOf(page)).toBeUndefined();
  await page.getByRole('button', { name: 'Undo' }).click();
  expect(await headOf(page)).toBe('segmental');
  await shape.getByRole('radio', { name: 'Arch', exact: true }).click();

  // Plan picture.
  await page.evaluate(() => (window as any).__flatplan.canvas.fitPoints([{ x: -115, y: 2300 }, { x: 3000, y: 4600 }].map((p) => ({ x: p.x, y: p.y })), 300));
  await page.evaluate(() => (window as any).__flatplan.store.getState().select(null));
  await page.waitForTimeout(400);
  await page.getByTestId('plan-canvas').screenshot({ path: `${OUT}/arch-plan.png` });

  // 3D from both sides at eye level.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 60_000 });
  await page.getByTestId('advanced-3d').locator('summary').click();
  await page.getByTestId('cutaway').uncheck();
  const elev: number = await page.evaluate(() => (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first').elevation / 1000);
  const eye = elev + 1.55;
  await look(page, '3d-from-reception', [1.3, eye, 6.3], [1.3, elev + 1.5, 3.37]);
  await look(page, '3d-from-kitchen', [1.3, eye, 0.6], [1.3, elev + 1.5, 3.37]);
  await look(page, '3d-oblique', [2.2, eye, 5.0], [0.9, elev + 1.6, 3.37]);

  // A shallow arch, an arched door and an arched window in the same wall.
  await edit(page, `const w = W(-115, 3370, 2860, 3370); w.openings[0].head = 'segmental'; w.openings[0].offset = 100; w.openings[0].width = 1200;
    w.openings.push({ id: 'o_door', type: 'door', offset: 1500, width: 800, height: 2100, sill: 0, head: 'arch', swing: { hinge: 'start', side: 'left', angle: 90 } });`);
  await look(page, '3d-door-and-shallow', [1.3, eye, 6.3], [1.3, elev + 1.5, 3.37]);
  expect(errors).toEqual([]);
});
