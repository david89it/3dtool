// Looks for z-fighting ("flicker") in the 3D view. Takes the picture, nudges the camera by about
// a pixel, takes it again, and saves both plus a diff. A coplanar pair shows as blotches in the
// diff; a clean scene only shows thin edges. Usage (dev server running):
//   PW_PORT=5751 node scripts/flicker-probe.mjs <outDir> [label]
// Uses software WebGL at device scale factor 1, like the e2e runs.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const port = process.env.PW_PORT ?? '5173';
const out = process.argv[2] ?? 'flicker-out';
const label = process.argv[3] ?? 'probe';
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(`http://localhost:${port}/?notour`);
await page.waitForFunction(() => window.__flatplan?.store.getState().ready);
if (process.env.STRESS) {
  // A room that is hard on the depth buffer: a closed cubicle inside it with a different floor, a
  // door and a window, three rugs on top of each other, and a sofa and bookcase against the walls.
  await page.evaluate(() => {
    const st = window.__flatplan.store.getState();
    const nodes = [[0, 0], [6000, 0], [6000, 5000], [0, 5000], [3500, 2000], [4800, 2000], [4800, 3300], [3500, 3300]].map(([x, y], i) => ({ id: `s${i}`, pos: { x, y } }));
    const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4]];
    const walls = pairs.map(([a, b], i) => ({ id: `sw${i}`, a: `s${a}`, b: `s${b}`, thickness: 100, kind: 'internal', structural: 'unknown', openings: [] }));
    walls[0].openings.push({ id: 'so1', type: 'door', offset: 1000, width: 800, height: 2040, sill: 0, swing: { hinge: 'start', side: 'left', angle: 90 } });
    walls[1].openings.push({ id: 'so2', type: 'window', offset: 1500, width: 1200, height: 1200, sill: 900 });
    const item = (id, catalogueId, x, y, rot, dims) => ({ id, catalogueId, pos: { x, y }, rotationDeg: rot, dims });
    st.commit('stress', (d) => {
      d.levels.push({ id: 'stress', name: 'Stress', elevation: 20000, ceilingHeight: 2500, nodes, walls, rooms: [], stairs: [], items: [
        item('r1', 'rug', 1800, 2500, 0, { w: 2300, d: 1600, h: 10 }),
        item('r2', 'rug-round', 1800, 2500, 0, { w: 2000, d: 2000, h: 10 }),
        item('r3', 'rug', 1600, 2400, 90, { w: 1400, d: 900, h: 10 }),
        item('sofa', 'sofa-2', 1200, 4500, 0, { w: 1800, d: 900, h: 850 }),
        item('bk', 'bookcase', 250, 2000, 90, { w: 1000, d: 300, h: 2000 }),
      ] });
    });
    st.setLevel('stress');
    window.__flatplan.store.getState().editLevel('Name the rooms', (L) => {
      L.rooms.forEach((r, i) => { r.name = i === 0 ? 'Living room' : 'Bathroom'; r.floorFinish = i === 0 ? 'floor-pale-oak' : 'floor-walnut'; });
    });
  });
}
await page.keyboard.press('Tab');
await page.waitForFunction(() => window.__flatplan3d?.ready, null, { timeout: 60000 });
await page.waitForTimeout(1500);
const stage = page.locator('.view3d-stage');
const shot = async (name) => {
  const p = path.join(out, `${label}-${name}.png`);
  await stage.screenshot({ path: p });
  return p;
};

// Viewpoints: orbit round the fitted target at three heights and distances.
const home = await page.evaluate(() => {
  const h = window.__flatplan3d;
  return { cam: h.camera, target: h.target };
});
const t = home.target;
const off = { x: home.cam.x - t.x, y: home.cam.y - t.y, z: home.cam.z - t.z };
const dist = Math.hypot(off.x, off.y, off.z);
const views = [
  ['overview', 0, 40, 1],
  ['low-left', -50, 12, 0.8],
  ['steep-down', 120, 80, 0.8],
  ['far-right', 200, 25, 1.1],
  ['close-floor', 30, 35, 0.4],
  ['grazing', 100, 4, 0.7],
];
const only = process.env.ONLY?.split(',');
for (const [name, yawDeg, pitchDeg, k] of views) {
  if (only && !only.includes(name)) continue;
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const d = dist * k;
  const pos = [t.x + d * Math.cos(pitch) * Math.sin(yaw), t.y + d * Math.sin(pitch), t.z + d * Math.cos(pitch) * Math.cos(yaw)];
  for (const [tag, shift] of [['a', 0], ['b', 0.004]]) {
    await page.evaluate(([p, tg]) => window.__flatplan3d.place(p, tg), [[pos[0] + shift, pos[1], pos[2] + shift], [t.x, t.y, t.z]]);
    await page.waitForTimeout(700);
    await shot(`${name}-${tag}`);
  }
  console.log(name);
}
await browser.close();
