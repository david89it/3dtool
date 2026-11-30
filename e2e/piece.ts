import { expect, type Page } from '@playwright/test';

// Shared helpers for the "Add your own piece" specs. The Claude API is always mocked.

export type Vec2 = { x: number; y: number };

export async function freshStart(page: Page) {
  await page.goto('/?notour');
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase('keyval-store');
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  });
  await page.reload();
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  // The seed's chimney breast pieces are not part of these tests: take them off.
  await page.evaluate(() =>
    (window as any).__flatplan.store.setState((st: any) => ({
      project: { ...st.project, levels: st.project.levels.map((l: any) => ({ ...l, items: l.items.filter((i: any) => i.catalogueId !== 'chimney-breast') })) },
    })),
  );
}

export const screen = (page: Page, p: Vec2) => page.evaluate((w) => (window as any).__flatplan.canvas.worldToScreen(w), p) as Promise<Vec2>;

export const items = (page: Page) =>
  page.evaluate(() => {
    const s = (window as any).__flatplan.store.getState();
    return s.project.levels.find((l: any) => l.id === s.levelId).items as any[];
  });

export const overrides = (page: Page) => page.evaluate(() => (window as any).__flatplan.store.getState().project.catalogueOverrides as any[]);

export const CHAIR = {
  name: 'Tan leather lounge chair',
  aliases: ['lounge chair', 'leather armchair'],
  category: 'sit',
  baseItemId: 'armchair',
  dims: { w: 840, d: 860, h: 780 },
  mount: 'floor',
  colorHex: '#b5793f',
  material: 'tan leather',
  sizeConfidence: 'guess',
  notes: 'No size given, so this is a typical lounge chair.',
};

/** Mock api.anthropic.com. `reply` gets each request body and returns the message fields. Returns every body seen. */
export async function mockApi(page: Page, reply: (body: any) => object, delayMs = 0) {
  const seen: any[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const body = route.request().postDataJSON();
    seen.push(body);
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers,
      body: JSON.stringify({ id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 }, ...reply(body) }),
    });
  });
  return seen;
}

export const textReply = (o: object) => () => ({ content: [{ type: 'text', text: JSON.stringify(o) }], stop_reason: 'end_turn' });

/** Furnish mode, with a fake key saved and "Ask for advice" on. */
export async function enableClaude(page: Page) {
  await page.getByRole('button', { name: 'Furnish and finish', exact: true }).click();
  await page.getByTestId('add-piece').click();
  await page.getByTestId('connect-hint').click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByLabel('Turn on “Ask for advice”').check();
  await dialog.getByLabel('Anthropic API key').fill('sk-ant-test-key');
  await dialog.getByRole('button', { name: 'Save key' }).click();
  await expect(dialog).toContainText('A key is saved in this browser.');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByTestId('piece-box')).toBeVisible();
}

export const addDialog = (page: Page) => page.getByRole('dialog', { name: 'Add your own piece' });

/** A real PNG of the given size (drawn in the page), as a Buffer. */
export async function makePng(page: Page, w: number, h: number): Promise<any> {
  const b64 = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#b5793f';
      ctx.fillRect(0, 0, w, h);
      return c.toDataURL('image/png').split(',')[1];
    },
    [w, h],
  );
  return Buffer.from(b64, 'base64');
}

/** Pixel size of a base64 JPEG, decoded in the page. */
export const imageSize = (page: Page, b64: string) =>
  page.evaluate(
    (data) =>
      new Promise<{ w: number; h: number; head: string }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight, head: atob(data.slice(0, 8)).charCodeAt(0).toString(16) });
        img.onerror = reject;
        img.src = `data:image/jpeg;base64,${data}`;
      }),
    b64,
  );

/** Click the plan at a world point once a piece is armed. */
export async function clickPlan(page: Page, at: Vec2) {
  const s = await screen(page, at);
  await page.mouse.move(s.x - 4, s.y);
  await page.mouse.move(s.x, s.y);
  await page.mouse.click(s.x, s.y);
}
