import { test, expect, type Page } from '@playwright/test';

// 3D delight: Walk starts inside a room at eye height, the mini-plan jumps between
// rooms, the three Views per room work, and "Take photos of this room" saves three PNGs.

async function open3D(page: Page) {
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 30_000 });
}

/** Is the camera (metres) inside any room of the active floor (plan mm polygons)? */
const insideSomeRoom = (page: Page) =>
  page.evaluate(() => {
    const cam = (window as any).__flatplan3d.camera;
    const s = (window as any).__flatplan.store.getState();
    const L = s.project.levels.find((l: any) => l.id === s.levelId);
    const px = cam.x * 1000;
    const py = cam.z * 1000;
    return L.rooms.some((r: any) => {
      const pts = r.boundary.map((id: string) => L.nodes.find((n: any) => n.id === id).pos);
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i];
        const b = pts[j];
        if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) c = !c;
      }
      return c;
    });
  });

test('walk starts inside a room at eye height; the mini-plan jumps between rooms', async ({ page }) => {
  test.setTimeout(240_000); // software-rendered 3D draws about one frame a second
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open3D(page);
  await page.getByRole('radio', { name: 'Walk' }).click();
  await expect(page.getByTestId('mini-plan')).toBeVisible();
  await page.waitForTimeout(500);
  const a = await page.evaluate(() => (window as any).__flatplan3d.camera);
  expect(a.y).toBeCloseTo((2950 + 1600) / 1000, 2);
  expect(await insideSomeRoom(page)).toBe(true);

  // Jump to another room: the camera moves and is still inside a room.
  const rooms = page.getByTestId(/^mini-room-/);
  const n = await rooms.count();
  expect(n).toBeGreaterThan(1);
  const spots: { x: number; z: number }[] = [];
  for (let i = 0; i < Math.min(n, 2); i++) {
    await page.getByTestId(`mini-room-${i}`).click();
    await page.waitForTimeout(1500);
    expect(await insideSomeRoom(page)).toBe(true);
    spots.push(await page.evaluate(() => (window as any).__flatplan3d.camera));
  }
  // Different rooms put you in different places.
  expect(Math.hypot(spots[0].x - spots[1].x, spots[0].z - spots[1].z)).toBeGreaterThan(0.3);
  expect(errors).toEqual([]);
});

test('Views: three stills per room work, and photos are saved', async ({ page }) => {
  test.setTimeout(300_000); // three full-size pictures, drawn in software in CI
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await open3D(page);

  // The panel is simple: no Fast/Beautiful in the main panel, Daylight folded.
  await expect(page.getByTestId('daylight')).not.toHaveAttribute('open', '');
  await expect(page.getByTestId('advanced-3d')).not.toHaveAttribute('open', '');
  await expect(page.getByTestId('photo-button')).toBeVisible();

  for (let i = 0; i < 3; i++) {
    await page.getByTestId(`view-thumb-${i}`).click();
    await page.waitForFunction(() => (window as any).__flatplan3d?.view === 'still', null, { timeout: 20_000 });
    await expect(page.getByTestId(`view-thumb-${i}`)).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(400);
    const cam = await page.evaluate(() => (window as any).__flatplan3d.camera);
    expect(cam.y).toBeGreaterThan(2.95 + 1.4); // eye height or higher on the first floor
    expect(await insideSomeRoom(page)).toBe(true);
  }
  // A still can turn into a walk from the same spot.
  await page.getByRole('button', { name: 'Look around from here' }).click();
  await page.waitForFunction(() => (window as any).__flatplan3d?.view === 'walk');
  await page.getByRole('button', { name: 'Back to overview' }).click();

  // Take photos of this room: three PNG downloads.
  const names: string[] = [];
  page.on('download', (d) => names.push(d.suggestedFilename()));
  await page.getByTestId('room-photos').click();
  await expect(page.getByTestId('views-note')).toContainText('Saved 3 photos', { timeout: 240_000 });
  expect(names).toHaveLength(3);
  for (const n of names) expect(n).toMatch(/\.png$/);
  expect(errors).toEqual([]);
});
