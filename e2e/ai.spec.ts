import { test, expect, type Page } from '@playwright/test';
import { openSettings } from './shell';
import { livingRoomLevel, twoRoomLevel, projectOf } from '../src/ai/aiFixtures';
import { blankLevel } from '../src/geometry/testUtils';

// The AI features (furnish a room, colours from a photo, natural-language commands in the Ask bar) and the
// floor tabs that no longer hide floors. The Claude API is always mocked by intercepting api.anthropic.com.

async function freshStart(page: Page) {
  await page.goto('/?notour');
  await page.evaluate(async () => {
    localStorage.clear();
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('keyval-store');
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
}

async function load(page: Page, project: unknown) {
  await page.evaluate((p) => {
    const f = (window as any).__flatplan;
    f.store.getState().loadProject(p);
    f.store.getState().setMode('furnish');
  }, project);
  await page.evaluate(() => (window as any).__flatplan.canvas.fit());
}

/** Switch "Ask Claude" on with a fake key, through Settings like she would. */
async function connect(page: Page) {
  await openSettings(page);
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByLabel('Turn on “Ask for advice”').check();
  await dialog.getByLabel('Anthropic API key').fill('sk-ant-test-key');
  await dialog.getByRole('button', { name: 'Save key' }).click();
  await expect(dialog).toContainText('A key is saved in this browser.');
  await dialog.getByRole('button', { name: 'Done' }).click();
}

/** Answer every call to the Claude API with `answer(requestBody)`; returns the bodies it was sent. */
async function mockClaude(page: Page, answer: (body: any) => unknown) {
  const bodies: any[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = route.request().postDataJSON();
    bodies.push(body);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers,
      body: JSON.stringify({
        id: 'msg_test',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [{ type: 'text', text: JSON.stringify(answer(body)) }],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 60 },
      }),
    });
  });
  return bodies;
}

const levelOf = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels.find((l: any) => l.id === s.levelId);
  });
const room = async (page: Page, name: string) => (await levelOf(page)).rooms.find((r: any) => r.name === name);
const undos = (page: Page) => page.evaluate(() => (window as any).__flatplan.store.getState().past.length);

const P = (catalogueId: string, x: number, y: number, rotationDeg = 0, colorHex: string | null = null) => ({ catalogueId, x, y, rotationDeg, colorHex });

test('furnish a room: a sentence, a ghost preview, another layout, keep as one undo step', async ({ page }) => {
  await freshStart(page);
  const level = livingRoomLevel();
  await load(page, projectOf(level));
  await page.evaluate((id) => (window as any).__flatplan.store.getState().select({ kind: 'room', id }), level.rooms[0].id);

  // Without a key the box is a quiet hint that opens Settings.
  await expect(page.getByTestId('furnish-hint')).toHaveText('Furnish this room with Claude…');
  await expect(page.getByTestId('ai-room-box')).toContainText('Connect Claude to use this');
  await connect(page);

  const bodies = await mockClaude(page, () => ({
    summary: 'A reading corner by the window and a dining table.',
    layouts: [
      { name: 'Reading corner', placements: [P('sofa-3', 2000, 600, 0, '#7a8f6b'), P('armchair', 3300, 1500, 270, '#b5593f'), P('table-dining', 1500, 2600), P('rug', 2000, 1100), P('sofa-3', 9000, 9000), P('not-a-real-id', 1, 1)] },
      { name: 'Dining first', placements: [P('table-dining', 2000, 2000), P('sofa-3', 2000, 600)] },
    ],
  }));

  const box = page.getByTestId('ai-room-box');
  await box.getByLabel('Describe how to furnish this room').fill('cosy reading corner and a dining table for 4');
  await box.getByRole('button', { name: 'Furnish this room' }).click();

  const bar = page.getByTestId('furnish-bar');
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('Living room: Reading corner');
  await expect(page.getByTestId('furnish-count')).toContainText('4 pieces');
  await expect(page.getByTestId('furnish-count')).toContainText('2 left out'); // the piece outside the room and the made-up id
  expect((await levelOf(page)).items).toHaveLength(0); // a preview changes nothing
  await page.screenshot({ path: 'docs/v2/C-furnish-ghost.png' });

  // What Claude was sent: the room, its door with a swing area, the catalogue and the rules.
  expect(bodies).toHaveLength(1);
  expect(bodies[0].model).toBe('claude-opus-5-5');
  const ctx = JSON.parse(bodies[0].messages[0].content[0].text);
  expect(ctx.request).toBe('cosy reading corner and a dining table for 4');
  expect(ctx.room.outline).toHaveLength(4);
  expect(ctx.doors[0].swingArea.length).toBeGreaterThan(3);
  // The catalogue and rules go in a cached system block, not in the room part.
  expect(bodies[0].system[1].cache_control).toEqual({ type: 'ephemeral' });
  const ref = JSON.parse(bodies[0].system[1].text.replace(/^<reference>\n|\n<\/reference>$/g, ''));
  expect(ref.catalogue.pieces.length).toBeGreaterThan(30);
  expect(ctx.catalogue).toBeUndefined();

  // Another layout, then back; Cancel changes nothing.
  await page.getByRole('radio', { name: '2', exact: true }).click();
  await expect(bar).toContainText('Dining first');
  await page.getByRole('radio', { name: '1', exact: true }).click();
  await bar.getByRole('button', { name: 'Cancel' }).click();
  await expect(bar).toHaveCount(0);
  expect((await levelOf(page)).items).toHaveLength(0);

  // Try again and keep: the pieces exist, as one undo step.
  await box.getByRole('button', { name: 'Furnish this room' }).click();
  await expect(bar).toBeVisible();
  const steps = await undos(page);
  await bar.getByRole('button', { name: 'Keep all' }).click();
  await expect(bar).toHaveCount(0);
  const items = (await levelOf(page)).items;
  expect(items.length).toBe(4);
  expect(items.map((i: any) => i.catalogueId).sort()).toEqual(['armchair', 'rug', 'sofa-3', 'table-dining']);
  expect(items.find((i: any) => i.catalogueId === 'sofa-3').tint).toBe('#7a8f6b');
  expect(await undos(page)).toBe(steps + 1);
  await expect(page.locator('.toast').last()).toContainText('Added 4 pieces to Living room');
  await page.screenshot({ path: 'docs/v2/C-furnish-kept.png' });
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click();
  expect((await levelOf(page)).items).toHaveLength(0);
});

test('Ask bar command: "paint the kitchen walls sage" paints them and Undo takes it back', async ({ page }) => {
  await freshStart(page);
  await load(page, projectOf(twoRoomLevel()));
  await connect(page);
  const bodies = await mockClaude(page, () => ({
    reply: 'Painted the kitchen walls sage.',
    actions: [{ type: 'setWallColour', room: 'Kitchen', hex: '#b7c2a7', name: 'Sage green', finishId: null, pattern: null, catalogueId: null, item: null, near: null, direction: null, distanceMm: null, degrees: null, mode: null, prompt: null }],
  }));

  await page.getByTestId('search-button').click();
  await page.getByRole('combobox').fill('paint the kitchen walls sage');
  const ask = page.getByRole('option', { name: /Ask Claude/ });
  await expect(ask).toContainText('paint the kitchen walls sage');
  await expect(ask).toContainText('Paint, move, add or furnish');
  await page.screenshot({ path: 'docs/v2/C-askbar.png' });
  const steps = await undos(page);
  await ask.click();

  await expect(page.locator('.toast').last()).toContainText('Painted Kitchen walls Sage green');
  expect((await room(page, 'Kitchen')).wallFinish).toBe('paint-sage');
  expect((await room(page, 'Bedroom')).wallFinish).toBeUndefined();
  expect(await undos(page)).toBe(steps + 1);
  // Claude is told the rooms (with ids) and may only answer with the fixed actions.
  const sent = JSON.parse(bodies[0].messages[0].content[0].text);
  expect(sent.rooms.map((r: any) => r.name).sort()).toEqual(['Bedroom', 'Kitchen']);
  expect(bodies[0].output_config.format.schema.properties.actions.items.properties.type.enum).toContain('setWallColour');
  await page.screenshot({ path: 'docs/v2/C-command-toast.png' });

  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click();
  expect((await room(page, 'Kitchen')).wallFinish).toBeUndefined();
});

test('Ask bar command that cannot be done safely is skipped with a reason', async ({ page }) => {
  await freshStart(page);
  await load(page, projectOf(twoRoomLevel()));
  await connect(page);
  await mockClaude(page, () => ({
    reply: '',
    actions: [{ type: 'setWallColour', room: 'Garage', hex: '#b7c2a7', name: 'Sage', finishId: null, pattern: null, catalogueId: null, item: null, near: null, direction: null, distanceMm: null, degrees: null, mode: null, prompt: null }],
  }));
  const steps = await undos(page);
  await page.getByTestId('search-button').click();
  await page.getByRole('combobox').fill('paint the garage sage');
  await page.getByRole('option', { name: /Ask Claude/ }).click();
  await expect(page.locator('.toast').last()).toContainText('There is no room called “Garage”');
  expect(await undos(page)).toBe(steps);
});

test('without a key the AI entries say "Connect Claude to use this", and ordinary search still works', async ({ page }) => {
  await freshStart(page);
  await load(page, projectOf(twoRoomLevel()));
  await page.getByTestId('search-button').click();
  const input = page.getByRole('combobox');
  await input.fill('kitchen');
  await expect(page.getByRole('option', { name: /Kitchen/ }).first()).toBeVisible(); // the room, found by plain search
  await input.fill('furnish');
  await expect(page.getByRole('option', { name: /Furnish this room/ })).toContainText('Connect Claude to use this');
  await expect(page.getByRole('option', { name: /Ask Claude/ })).toContainText('Connect Claude to use this');
  await page.screenshot({ path: 'docs/v2/C-askbar-no-key.png' });
  await page.getByRole('option', { name: /Ask Claude/ }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
});

/** A striped picture to drop in, made in the page. */
async function stripedPng(page: Page) {
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 300;
    const g = c.getContext('2d')!;
    ['#b7c2a7', '#b98f5e', '#f1e8cf', '#b5593f'].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(i * 100, 0, 100, 300);
    });
    return c.toDataURL('image/png');
  });
  return Buffer.from(url.split(',')[1], 'base64');
}

test('colours from a photo: palette, before and after, cancel, then keep; the photo is kept as a small thumbnail', async ({ page }) => {
  await freshStart(page);
  const L = twoRoomLevel();
  await load(page, projectOf(L));
  const bedroomId = L.rooms.find((r) => r.name === 'Bedroom')!.id;
  await page.evaluate((id) => (window as any).__flatplan.store.getState().select({ kind: 'room', id }), bedroomId);
  await connect(page);
  const bodies = await mockClaude(page, () => ({
    name: 'Sage and oak',
    summary: 'Calm and natural with a warm rust accent.',
    palette: [{ name: 'Sage', hex: '#b7c2a7' }, { name: 'Oak', hex: '#b98f5e' }, { name: 'Cream', hex: '#f1e8cf' }, { name: 'Rust', hex: '#b5593f' }],
    walls: { name: 'Sage green', hex: '#b7c2a7' },
    ceiling: { name: 'Soft cream', hex: '#f1e8cf' },
    woodwork: null,
    floorId: 'floor-herringbone',
    floorPattern: 'herringbone',
    fabrics: [{ name: 'Rust', hex: '#b5593f' }],
  }));

  await page.getByTestId('mood-open').click();
  const dialog = page.getByRole('dialog', { name: 'Colours from a photo' });
  await expect(dialog.getByRole('button', { name: 'Suggest colours' })).toBeDisabled();
  await dialog.getByLabel('Inspiration photo').setInputFiles({ name: 'mood.png', mimeType: 'image/png', buffer: await stripedPng(page) });
  await expect(dialog.getByAltText('Your inspiration photo')).toBeVisible();
  await page.screenshot({ path: 'docs/v2/C-mood-dialog.png' });
  await dialog.getByRole('button', { name: 'Suggest colours' }).click();

  const bar = page.getByTestId('mood-bar');
  await expect(bar).toContainText('Sage and oak');
  await expect(bar).toContainText('Walls Sage green');
  // The photo went to Claude as a base64 JPEG block, with the rooms in words.
  const blocks = bodies[0].messages[0].content;
  expect(blocks[0].type).toBe('image');
  expect(blocks[0].source).toMatchObject({ type: 'base64', media_type: 'image/jpeg' });
  expect(blocks[0].source.data.length).toBeGreaterThan(100);
  expect(blocks[1].text).toContain('Bedroom');
  expect(bodies[0].output_config.format.schema.properties.floorId.enum).toContain('floor-herringbone');

  // After, before, after.
  expect((await room(page, 'Bedroom')).wallFinish).toBe('paint-sage');
  expect((await room(page, 'Bedroom')).floorPattern).toBe('herringbone');
  expect((await room(page, 'Kitchen')).wallFinish).toBeUndefined(); // only the selected room
  await page.screenshot({ path: 'docs/v2/C-mood-after.png' });
  await bar.getByRole('radio', { name: 'Before' }).click();
  await expect.poll(async () => (await room(page, 'Bedroom')).wallFinish).toBeUndefined();
  await page.screenshot({ path: 'docs/v2/C-mood-before.png' });
  await bar.getByRole('radio', { name: 'After' }).click();
  await expect.poll(async () => (await room(page, 'Bedroom')).wallFinish).toBe('paint-sage');

  // Cancel puts everything back, and the photo is not kept.
  await bar.getByRole('button', { name: 'Cancel' }).click();
  await expect(bar).toHaveCount(0);
  await expect.poll(async () => (await room(page, 'Bedroom')).wallFinish).toBeUndefined();
  expect(await page.evaluate(() => (window as any).__flatplan.store.getState().project.moodboards ?? [])).toEqual([]);

  // Again, and keep.
  await page.getByTestId('mood-open').click();
  await dialog.getByLabel('Inspiration photo').setInputFiles({ name: 'mood.png', mimeType: 'image/png', buffer: await stripedPng(page) });
  await dialog.getByRole('radio', { name: /All of/ }).click();
  await dialog.getByRole('button', { name: 'Suggest colours' }).click();
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: 'Keep' }).click();
  await expect(bar).toHaveCount(0);
  expect((await room(page, 'Kitchen')).wallFinish).toBe('paint-sage'); // the whole floor this time
  const p = await page.evaluate(() => (window as any).__flatplan.store.getState().project);
  expect(p.moodboards).toHaveLength(1);
  expect(p.moodboards[0].thumb).toMatch(/^data:image\/jpeg;base64,/);
  expect(p.moodboards[0].thumb.length).toBeLessThan(20000);
  expect(p.moodboards[0].palette).toHaveLength(4);
  expect(p.schemes[0].name).toBe('Photo: Sage and oak');
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).last().click();
  expect((await room(page, 'Kitchen')).wallFinish).toBeUndefined();
});

test('floor tabs: with five floors at 1440 px none is hidden; More floors reaches the rest', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await freshStart(page);
  const names = ['Ground floor', 'First floor', 'Half-landing', 'Second floor', 'Loft'];
  const levels = names.map((name, i) => ({ ...blankLevel(), id: `l${i}`, name, elevation: i * 2600 }));
  await load(page, { version: 1, name: 'A flat with a rather long project name', levels, catalogueOverrides: [] });
  const nav = page.getByRole('navigation', { name: 'Floors' });
  await page.screenshot({ path: 'docs/v2/C-floor-tabs.png' });

  const shown = await nav.locator('.level-tab:not(.more)').allInnerTexts();
  const more = nav.getByTestId('floor-more');
  if (shown.length < names.length) {
    await expect(more).toBeVisible();
    await more.click();
    const items = await page.getByRole('menu', { name: 'More floors' }).getByRole('menuitem').allInnerTexts();
    expect([...shown, ...items].sort()).toEqual([...names].sort());
    await page.waitForTimeout(300); // let the menu finish fading in
    await page.screenshot({ path: 'docs/v2/C-floor-tabs-more.png' });
    await page.getByRole('menu', { name: 'More floors' }).getByRole('menuitem', { name: 'Loft' }).click();
  } else {
    await nav.getByRole('button', { name: 'Loft' }).click();
  }
  // The floor she picked is always one of the visible tabs and marked as the current one.
  await expect(nav.getByRole('button', { name: 'Loft', pressed: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__flatplan.store.getState().levelId)).toBe('l4');

  // A narrow window still reaches every floor.
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.waitForTimeout(150);
  const narrowShown = await nav.locator('.level-tab:not(.more)').count();
  const narrowMore = nav.getByTestId('floor-more');
  if (narrowShown < names.length) {
    await narrowMore.click();
    expect(narrowShown + (await page.getByRole('menu', { name: 'More floors' }).getByRole('menuitem').count())).toBe(names.length);
  }
});
