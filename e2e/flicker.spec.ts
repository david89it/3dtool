import { test, expect, type Page } from '@playwright/test';

// Flicker regression for the 3D view: the depth range is tight (near plane out, far plane in), and
// nudging the camera by a few millimetres does not change big areas of the picture, which is what
// z-fighting between overlapping surfaces would do. The same check for any scene is
// scripts/flicker-probe.mjs. Which surface wins a tie is covered by src/view3d/coplanar.test.ts.

async function open3D(page: Page) {
  await page.goto('/?notour');
  await page.waitForFunction(() => (window as any).__flatplan?.store.getState().ready);
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('view3d')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as any).__flatplan3d?.ready, null, { timeout: 60_000 });
  await page.waitForTimeout(1000);
}

type Png = Awaited<ReturnType<Page['screenshot']>>;

/** Share of pixels whose brightness differs by more than 24 between two PNGs. */
async function changedShare(page: Page, a: Png, b: Png): Promise<number> {
  return page.evaluate(
    async ([x, y]) => {
      const load = (b64: string) =>
        new Promise<ImageData>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const ctx = c.getContext('2d')!;
            ctx.drawImage(img, 0, 0);
            resolve(ctx.getImageData(0, 0, img.width, img.height));
          };
          img.src = `data:image/png;base64,${b64}`;
        });
      const [p, q] = await Promise.all([load(x), load(y)]);
      let n = 0;
      for (let i = 0; i < p.data.length; i += 4) {
        const l1 = p.data[i] * 0.3 + p.data[i + 1] * 0.59 + p.data[i + 2] * 0.11;
        const l2 = q.data[i] * 0.3 + q.data[i + 1] * 0.59 + q.data[i + 2] * 0.11;
        if (Math.abs(l1 - l2) > 24) n++;
      }
      return n / (p.width * p.height);
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

test('3D depth range is tight and a tiny camera move does not shimmer the picture', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 900, height: 650 });
  await open3D(page);

  // Near plane out of the camera's face, far plane not miles away: that is where depth precision comes from.
  const planes = await page.evaluate(() => ({ near: window.__flatplan3d!.near, far: window.__flatplan3d!.far }));
  expect(planes.near).toBeGreaterThanOrEqual(0.1);
  expect(planes.far).toBeLessThanOrEqual(200);
  expect(planes.far / planes.near).toBeLessThan(1500);

  const stage = page.locator('.view3d-stage');
  const home = await page.evaluate(() => ({ cam: window.__flatplan3d!.camera, target: window.__flatplan3d!.target! }));
  const t = home.target;
  const dist = Math.hypot(home.cam.x - t.x, home.cam.y - t.y, home.cam.z - t.z);
  for (const [yawDeg, pitchDeg, k] of [
    [0, 45, 1],
    [140, 70, 0.7],
  ]) {
    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const d = dist * k;
    const pos = [t.x + d * Math.cos(pitch) * Math.sin(yaw), t.y + d * Math.sin(pitch), t.z + d * Math.cos(pitch) * Math.cos(yaw)] as [number, number, number];
    const shots: Png[] = [];
    for (const shift of [0, 0.004]) {
      await page.evaluate(([p, tg]) => window.__flatplan3d!.place(p as [number, number, number], tg as [number, number, number]), [[pos[0] + shift, pos[1], pos[2] + shift], [t.x, t.y, t.z]]);
      await page.waitForTimeout(600);
      shots.push(await stage.screenshot());
    }
    // Edges move a little; speckle from fighting surfaces would change far more than 1 % of the picture.
    expect(await changedShare(page, shots[0], shots[1])).toBeLessThan(0.01);
  }
});
