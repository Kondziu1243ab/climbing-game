/**
 * Browser smoke test of Level 2 (plan 07): `npm run smoke:level2`. Opens every section in headless
 * Chromium (greybox), plays a few real drags, checks the darkness mask, the creatures layer and
 * that the console stays free of errors. Screenshots only with `--shots` (to `smoke-output/`).
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = 'smoke-output';
const SHOTS = process.argv.includes('--shots');
if (SHOTS) mkdirSync(OUT, { recursive: true });
const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? '✓' : '✗'} ${message}`);
  if (!ok) failures.push(message);
};

const server = await createServer({ server: { port: 0, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 420, height: 820 } });
await page.addInitScript(() => {
  try {
    window.localStorage.setItem('ucieczka_z_glebin_quality', 'high');
    // A saved player name: otherwise the first launch asks for one before the menu works.
    window.localStorage.setItem('ucieczka_z_glebin_nick', 'Smoke');
  } catch {
    // no storage on about:blank
  }
});
await page.route('**/rest/v1/rpc/**', (route) =>
  route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }),
);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const RT = 'window.__engine.currentScene.runtime';

try {
  for (let s = 1; s <= 5; s++) {
    await page.goto('about:blank');
    await page.goto(`${url}#level2-s${s}`);
    await page.waitForFunction('window.__engine && window.__engine.currentScene && window.__engine.currentScene.runtime');
    await page.waitForFunction("!document.getElementById('preloader')", null, { timeout: 15000 });
    await page.waitForTimeout(s === 1 ? 2500 : 900);
    const info = await page.evaluate(`(() => {
      const sc = window.__engine.currentScene, r = sc.runtime, b = r.player.body;
      return { section: r.sectionIndex, y: b.position.y, trench: !!r.trench, dark: r.trench ? r.trench.darknessOpacity(b.position.y) : 0, lights: sc.darkness ? sc.darkness.drawn : -1 };
    })()`);
    check(info.section === s - 1 && info.trench, `section ${s}: opens, trench systems on (hero y=${info.y.toFixed(0)}, darkness ${info.dark.toFixed(2)}, lights ${info.lights})`);
    // A shot straight up, a few frames of play.
    await page.mouse.move(210, 500);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(210, 500 + 14 * i);
    await page.mouse.up();
    await page.waitForTimeout(700);
    const y1 = await page.evaluate(`${RT}.player.body.position.y`);
    check(y1 < info.y - 10 || y1 > info.y + 10, `section ${s}: a shot moves the hero (y ${info.y.toFixed(0)} → ${y1.toFixed(0)})`);
    if (SHOTS) await page.screenshot({ path: `${OUT}/l2-s${s}.png` });
  }
  // The moray wakes above the grotto, then the finish ledge completes the level.
  await page.goto('about:blank');
  await page.goto(`${url}#level2-s5`);
  await page.waitForFunction('window.__engine && window.__engine.currentScene && window.__engine.currentScene.runtime');
  await page.waitForFunction("!document.getElementById('preloader')", null, { timeout: 15000 });
  await page.evaluate(`${RT}.player.respawn({ x: 225, y: -15800 })`);
  await page.waitForTimeout(2500);
  const chase = await page.evaluate(`({ armed: ${RT}.chase.armed, state: ${RT}.chase.state })`);
  check(chase.armed, `moray chase armed by the script above the grotto (state ${chase.state})`);
  // Landing on the rim ledge raises the `finish` signal; the smoke raises it directly.
  await page.evaluate(`(() => { ${RT}.finished = true; ${RT}.script.signal('finish'); })()`);
  await page.waitForTimeout(8000);
  const done = await page.evaluate(`({ finished: ${RT}.finished, overlay: window.__engine.currentScene.overlay.visible })`);
  check(done.overlay, 'reaching the rim completes the level and shows the summary');
  // Darkness toggle (L)
  const before = await page.evaluate(`${RT}.trench.darknessOff`);
  await page.keyboard.press('l');
  const after = await page.evaluate(`${RT}.trench.darknessOff`);
  check(before !== after, 'key L toggles the darkness');
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
} catch (e) {
  check(false, `exception: ${e}`);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failures.length ? 1 : 0);
