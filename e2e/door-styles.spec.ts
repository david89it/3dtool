import { test, expect, type Page } from '@playwright/test';

// Door styles and glass walls on the first floor: a 2.4 m glazed sliding door, a pocket door, a
// glass-brick wall and a glazed screen. Checks the data edits (and undo) and saves pictures of the
// plan and of 3D to docs/render/door-styles-*.png.

const OUT = 'docs/render';

async function start(page: Page) {
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await page.evaluate(() => (window as any).__flatplan.store.getState().setLevel('lvl-first'));
}

/** Edit the first floor through the store (so it is one undo step each). */
async function edit(page: Page, recipe: string) {
  await page.evaluate((src) => {
    // Walls are found by where they run (the seed's ids change on every load): W(ax, ay, bx, by).
    const prelude = `const W = (ax, ay, bx, by) => { const at = (id) => L.nodes.find((n) => n.id === id).pos; return L.walls.find((w) => { const a = at(w.a), b = at(w.b); return Math.abs(a.x - ax) < 2 && Math.abs(a.y - ay) < 2 && Math.abs(b.x - bx) < 2 && Math.abs(b.y - by) < 2; }); };`;
    const fn = new Function('L', prelude + src) as (L: any) => void;
    (window as any).__flatplan.store.getState().editLevel('Test edit', fn);
  }, recipe);
}

/** The first floor wall that runs between two points (the seed's ids change on every load). */
const wallAt = (page: Page, a: [number, number], b: [number, number]) =>
  page.evaluate(
    ([p, q]) => {
      const L = (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first');
      const at = (id: string) => L.nodes.find((n: any) => n.id === id).pos;
      return L.walls.find((w: any) => {
        const x = at(w.a);
        const y = at(w.b);
        return Math.hypot(x.x - p[0], x.y - p[1]) < 2 && Math.hypot(y.x - q[0], y.y - q[1]) < 2;
      });
    },
    [a, b],
  );

const SLIDING = `
  const w = W(-115, 3370, 2860, 3370);
  w.openings.push({ id: 'o_slide', type: 'door', offset: 300, width: 2400, height: 2200, sill: 0, style: 'sliding', glazed: true, swing: { hinge: 'start', side: 'left', angle: 90 } });
`;
const POCKET = `
  const o = W(2860, -165, 2860, 3370).openings[0];
  o.style = 'pocket';
`;
const BRICKS = `W(3500, 3790, 4635, 3790).infill = 'glassBlock'; W(3500, 3790, 4635, 3790).openings[0].glazed = true;`;
const SCREEN = `W(-115, 3370, 2860, 3370).infill = 'glazedScreen';`;

async function plan(page: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) {
  await page.waitForTimeout(400);
  await page.getByTestId('plan-canvas').screenshot({ path: `${OUT}/door-styles-${name}.png` }).catch(async () => {
    await page.screenshot({ path: `${OUT}/door-styles-${name}.png`, clip });
  });
}

async function look(page: Page, name: string, cam: [number, number, number], at: [number, number, number]) {
  await page.evaluate(([c, t]) => window.__flatplan3d!.place(c as [number, number, number], t as [number, number, number]), [cam, at]);
  await page.waitForTimeout(900);
  await page.locator('.view3d-stage').screenshot({ path: `${OUT}/door-styles-${name}.png` });
}

test('door styles and glass walls: edits, undo, and pictures', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1400, height: 900 });
  await start(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // --- The panel: pick a door, change how it opens, make it glass, then undo. ---
  await edit(page, SLIDING);
  await page.evaluate(() => (window as any).__flatplan.store.getState().select({ kind: 'opening', id: 'o_slide' }));
  const panel = page.getByTestId('opening-panel');
  await expect(panel.getByRole('radiogroup', { name: 'How the door opens' }).getByRole('radio', { name: 'Sliding' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByLabel('Glass door')).toBeChecked();
  await expect(panel.getByRole('button', { name: 'Hinge on the other side' })).toHaveCount(0); // no swing for a sliding door
  await panel.getByRole('radio', { name: 'Pocket' }).click();
  expect((await wallAt(page, [-115, 3370], [2860, 3370])).openings[0].style).toBe('pocket');
  await panel.getByRole('radio', { name: 'Hinged' }).click();
  await expect(panel.getByRole('button', { name: 'Hinge on the other side' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(panel.getByRole('radiogroup', { name: 'How the door opens' }).getByRole('radio', { name: 'Sliding' })).toHaveAttribute('aria-checked', 'true');

  // --- Wall type in the wall panel. ---
  const brickWall = await wallAt(page, [3500, 3790], [4635, 3790]);
  await page.evaluate((id) => (window as any).__flatplan.store.getState().select({ kind: 'wall', id }), brickWall.id);
  const wp = page.getByTestId('wall-panel');
  await wp.getByRole('radiogroup', { name: 'Wall type' }).getByRole('radio', { name: 'Glass bricks' }).click();
  expect((await wallAt(page, [3500, 3790], [4635, 3790])).infill).toBe('glassBlock');
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await wallAt(page, [3500, 3790], [4635, 3790])).infill).toBeUndefined();
  await page.evaluate(() => (window as any).__flatplan.store.getState().select(null));

  // --- Plan pictures: zoomed in on each, with the 2D symbols ---
  const fit = (pts: [number, number][]) => page.evaluate((p) => (window as any).__flatplan.canvas.fitPoints(p.map(([x, y]) => ({ x, y })), 300), pts);
  await edit(page, POCKET);
  await edit(page, BRICKS);
  await plan(page, 'plan-all');
  await fit([[-115, 2300], [3000, 4600]]);
  await plan(page, 'plan-sliding');
  await fit([[1900, 2000], [3500, 3600]]);
  await plan(page, 'plan-pocket');
  await edit(page, `W(2860, -165, 2860, 3370).openings[0].style = 'bifold';`);
  await plan(page, 'plan-bifold');
  await edit(page, `W(2860, -165, 2860, 3370).openings[0].style = 'pocket';`);
  await fit([[3300, 3200], [4800, 4600]]);
  await plan(page, 'plan-bricks');
  await edit(page, SCREEN);
  await fit([[-115, 2300], [3000, 4600]]);
  await plan(page, 'plan-screen');
  await edit(page, `W(-115, 3370, 2860, 3370).infill = undefined;`);

  // --- 3D pictures: full-height walls. ---
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 60_000 });
  await page.getByTestId('advanced-3d').locator('summary').click();
  await page.getByTestId('cutaway').uncheck();
  const elev: number = await page.evaluate(() => (window as any).__flatplan.store.getState().project.levels.find((l: any) => l.id === 'lvl-first').elevation / 1000);
  const eye = elev + 1.5;
  // One thing at a time: take the sliding door out for the pocket, folding and brick pictures.
  const REMOVE_SLIDE = `const w = W(-115, 3370, 2860, 3370); w.openings = w.openings.filter(o => o.id !== 'o_slide');`;
  await edit(page, REMOVE_SLIDE);
  await look(page, '3d-pocket', [0.45, eye + 0.2, 3.05], [2.86, elev + 1.0, 2.92]);
  await edit(page, `W(2860, -165, 2860, 3370).openings[0].style = 'bifold';`);
  await look(page, '3d-bifold', [0.45, eye + 0.2, 3.05], [2.86, elev + 1.0, 2.92]);
  await look(page, '3d-bricks', [3.6, eye - 0.1, 6.4], [4.07, elev + 1.2, 3.79]);
  await edit(page, SLIDING);
  await look(page, '3d-sliding', [0.4, eye + 0.2, 6.9], [1.5, elev + 1.1, 3.37]);
  await edit(page, SCREEN);
  await look(page, '3d-screen', [0.4, eye + 0.2, 6.9], [1.5, elev + 1.1, 3.37]);
  await look(page, '3d-screen-side', [0.6, eye + 0.3, 6.6], [2.4, elev + 1.0, 3.37]);
  expect(errors).toEqual([]);
});
