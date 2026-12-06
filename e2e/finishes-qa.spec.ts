import { test, expect, type Page } from '@playwright/test';

// Finishes QA: "Use this floor in every room" copies finish, pattern and direction (and can be
// undone), saved colour schemes can be renamed and deleted, a sofa's fabric colour can be set and
// cleared, finishes survive a reload and stay with their own layout, and a room whose walls stop
// short of closing gets a gentle hint.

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

/** Go to a floor in Furnish and finish and select its room by name, from the store. */
async function selectRoom(page: Page, floor: string, room: string) {
  await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Furnish and finish' }).click();
  await page.evaluate(
    ([f, r]) => {
      const st = (window as any).__flatplan.store;
      // Stay on the floor she is on (it may be Layout B); otherwise go to the first floor of that name.
      const cur = st.getState().project.levels.find((l: any) => l.id === st.getState().levelId);
      const lv = cur?.name === f ? cur : st.getState().project.levels.find((l: any) => l.name === f);
      st.getState().setLevel(lv.id);
      const id = st.getState().project.levels.find((l: any) => l.id === lv.id).rooms.find((x: any) => x.name === r).id;
      st.getState().select({ kind: 'room', id });
    },
    [floor, room],
  );
}

/** [floor, room, finish, pattern, angle] for every room, as stored. */
const floors = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels
      .flatMap((l: any) => l.rooms.map((r: any) => [l.name, r.name, r.floorFinish ?? null, r.floorPattern ?? null, r.floorAngle ?? null]));
  });

const flush = (page: Page) => page.waitForTimeout(1500);

test('use this floor in every room: copies finish, pattern and direction, and undoes', async ({ page }) => {
  await freshStart(page);
  await selectRoom(page, 'First floor', 'Reception');
  const finishes = page.getByRole('region', { name: 'Finishes' });
  await finishes.getByRole('radio', { name: 'Walnut' }).click();
  await finishes.getByRole('radiogroup', { name: 'Floor pattern' }).getByRole('radio', { name: 'Herringbone' }).click();
  await finishes.getByRole('radiogroup', { name: 'Floor direction' }).getByRole('radio', { name: 'Diagonal' }).click();

  // The wording says what it does.
  await expect(finishes.getByRole('button', { name: 'Use this floor in every room on this floor' })).toBeVisible();
  await expect(finishes.getByRole('button', { name: 'Use this floor in the whole flat' })).toBeVisible();

  const before = await floors(page);
  await finishes.getByRole('button', { name: 'Use this floor in every room on this floor' }).click();
  const after = await floors(page);
  const first = after.filter((r: any[]) => r[0] === 'First floor');
  expect(first.length).toBeGreaterThan(1);
  for (const r of first) expect(r.slice(2)).toEqual(['floor-walnut', 'herringbone', 45]);
  // Other floors are untouched by the "this floor" button.
  expect(after.filter((r: any[]) => r[0] !== 'First floor')).toEqual(before.filter((r: any[]) => r[0] !== 'First floor'));
  await expect(page.locator('.toast')).toContainText('is now the floor in');

  // The toast's own Undo puts every room back.
  await page.locator('.toast-action').first().click();
  expect(await floors(page)).toEqual(before);

  // Redo, then the whole flat.
  await page.locator('button.icon-btn[aria-label="Redo"]').click();
  await finishes.getByRole('button', { name: 'Use this floor in the whole flat' }).click();
  const all = await floors(page);
  for (const r of all) expect(r.slice(2)).toEqual(['floor-walnut', 'herringbone', 45]);

  // One undo step for the whole flat; it survives a reload.
  await page.locator('button.icon-btn[aria-label="Undo"]').click();
  expect((await floors(page)).filter((r: any[]) => r[0] !== 'First floor')).toEqual(before.filter((r: any[]) => r[0] !== 'First floor'));
  await page.locator('button.icon-btn[aria-label="Redo"]').click();
  await flush(page);
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  for (const r of await floors(page)) expect(r.slice(2)).toEqual(['floor-walnut', 'herringbone', 45]);
});

test('layouts keep their own floors, and saved colour schemes can be renamed and deleted', async ({ page }) => {
  await freshStart(page);
  await selectRoom(page, 'First floor', 'Reception');
  const finishes = page.getByRole('region', { name: 'Finishes' });
  await finishes.getByRole('radio', { name: 'Walnut' }).click();

  // Save a scheme, then rename it, then delete it.
  await finishes.getByRole('textbox', { name: 'Colour scheme name' }).fill('Dark floors');
  await finishes.getByRole('button', { name: 'Save these finishes as a colour scheme' }).click();
  await expect(finishes.getByTestId('scheme-row')).toHaveCount(1);
  await finishes.getByRole('button', { name: 'Rename colour scheme Dark floors' }).click();
  await finishes.getByRole('textbox', { name: 'New name for Dark floors' }).fill('Dark and calm');
  await page.keyboard.press('Enter');
  await expect(finishes.getByTestId('scheme-row')).toContainText('Dark and calm');
  expect(await page.evaluate(() => (window as any).__flatplan.store.getState().project.schemes[0].name)).toBe('Dark and calm');
  await page.locator('button.icon-btn[aria-label="Undo"]').click();
  await expect(finishes.getByTestId('scheme-row')).toContainText('Dark floors');

  // A second layout starts as a copy, and changing it leaves Layout A alone.
  await page.getByTestId('option-switcher').click();
  await page.getByRole('menuitem', { name: '＋ Try an alternative' }).click();
  await expect(page.getByTestId('option-switcher')).toContainText('Layout B');
  await selectRoom(page, 'First floor', 'Reception');
  await finishes.getByRole('radio', { name: 'Grey carpet' }).click();
  await finishes.getByRole('button', { name: 'Use this floor in every room on this floor' }).click();
  const receptionFloor = (layout: string) =>
    page.evaluate((name) => {
      const s = (window as any).__flatplan.store.getState();
      const L = s.project.levels.find((l: any) => l.name === 'First floor' && l.scheme?.name === name);
      return L.rooms.map((r: any) => r.floorFinish ?? null);
    }, layout);
  expect((await receptionFloor('Layout B')).every((f: string | null) => f === 'floor-carpet-grey')).toBe(true);
  await page.getByTestId('option-switcher').click();
  await page.getByRole('menuitemradio', { name: /Layout A/ }).click();
  const a = await receptionFloor('Layout A');
  expect(a).toContain('floor-walnut');
  expect(a).not.toContain('floor-carpet-grey');

  // Both layouts survive a reload with their own floors.
  await flush(page);
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  const saved = await page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels.filter((l: any) => l.name === 'First floor').map((l: any) => l.rooms.map((r: any) => r.floorFinish ?? null));
  });
  expect(saved).toHaveLength(2);
  expect(saved.some((rooms: any[]) => rooms.every((f) => f === 'floor-carpet-grey'))).toBe(true);
  expect(saved.some((rooms: any[]) => rooms.includes('floor-walnut'))).toBe(true);

  // Delete the scheme.
  await selectRoom(page, 'First floor', 'Reception');
  await page.getByRole('button', { name: 'Delete colour scheme Dark floors' }).click();
  await expect(page.getByTestId('scheme-row')).toHaveCount(0);
});

test('a sofa has a fabric colour that can be set and cleared, saved as its tint', async ({ page }) => {
  await freshStart(page);
  await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Furnish and finish' }).click();
  await page.evaluate(() => {
    const st = (window as any).__flatplan.store;
    const lv = st.getState().project.levels.find((l: any) => l.name === 'First floor');
    st.getState().setLevel(lv.id);
    st.getState().editLevel('test sofa', (L: any) => {
      L.items.push({ id: 'qa-sofa', catalogueId: 'sofa-2', pos: { x: 3000, y: 3000 }, rotationDeg: 0, dims: { w: 1800, d: 900, h: 850 } });
    });
    st.getState().select({ kind: 'item', id: 'qa-sofa' });
  });
  const tint = () => page.evaluate(() => (window as any).__flatplan.store.getState().project.levels.flatMap((l: any) => l.items).find((i: any) => i.id === 'qa-sofa')?.tint ?? null);
  const panel = page.getByTestId('item-panel');
  const group = panel.getByRole('radiogroup', { name: /colour/i }).last();
  await group.getByRole('radio', { name: 'Aubergine' }).click();
  expect(await tint()).toBe('#5a2a3a');
  await page.locator('button.icon-btn[aria-label="Undo"]').click();
  expect(await tint()).toBeNull();
  await group.getByRole('radio', { name: 'Aubergine' }).click();
  await group.getByRole('radio', { name: 'As made' }).click();
  expect(await tint()).toBeNull();
});

test('walls that almost close a room get a gentle hint, and closing them takes it away', async ({ page }) => {
  await freshStart(page);
  await page.evaluate(() => {
    const st = (window as any).__flatplan.store;
    st.getState().commit('QA: a room with a gap', (d: any) => {
      d.levels.push({
        id: 'qa-open',
        name: 'Gap test',
        elevation: 12000,
        ceilingHeight: 2500,
        nodes: [
          { id: 'q1', pos: { x: 0, y: 0 } },
          { id: 'q2', pos: { x: 4000, y: 0 } },
          { id: 'q3', pos: { x: 4000, y: 3000 } },
          { id: 'q4', pos: { x: 0, y: 3000 } },
          { id: 'q5', pos: { x: 0, y: 150 } },
        ],
        walls: [
          ['q1', 'q2'],
          ['q2', 'q3'],
          ['q3', 'q4'],
          ['q4', 'q5'],
        ].map(([a, b], i) => ({ id: `qw${i}`, a, b, thickness: 100, kind: 'internal', structural: 'unknown', openings: [] })),
        rooms: [],
        items: [],
        stairs: [],
      });
    });
    st.getState().setLevel('qa-open');
    st.getState().select(null);
  });
  const note = page.getByTestId('open-end-note');
  await expect(note).toContainText("These walls don't meet yet, so this room has no floor.");
  await expect(note).toContainText('Drag the loose end onto the corner.');

  // Select the wall with the loose end: the same line shows in the wall's details.
  await note.getByRole('button', { name: 'Show me the loose end' }).click();
  await expect(page.getByTestId('wall-panel').getByTestId('open-end-note')).toBeVisible();

  // Close it: the corner moves onto the first one.
  await page.evaluate(() => {
    const st = (window as any).__flatplan.store;
    st.getState().editLevel('Close the loop', (L: any) => {
      L.walls[3].b = 'q1';
    });
    st.getState().select(null);
  });
  await expect(page.getByTestId('open-end-note')).toHaveCount(0);
});
