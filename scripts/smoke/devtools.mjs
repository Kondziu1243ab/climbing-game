/**
 * Browser smoke test of the dev tools (plan 04): ``npm run smoke:devtools` (`--shots` keeps screenshots)`.
 *
 * Studio: every tab opens; the asset browser lists the game's real textures and works on white,
 * on the game background and in "Drawn" mode, with the detail view; every animation of the
 * animation browser mounts, runs a few frames and is destroyed; the studio's own textures are
 * released on exit. Also opens the test list (level picker → level page). Screenshots only with `--shots`.
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const SHOTS = process.argv.includes('--shots');
const OUT = 'smoke-output';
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
const errors = [];
page.on('pageerror', (e) => errors.push(String(e) + (process.env.STACK ? '\n' + e.stack : '')));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const shot = async (name) => {
  if (SHOTS) await page.screenshot({ path: `${OUT}/${name}.png` });
};
const scene = (expr) => page.evaluate(`(() => { const s = window.__engine.currentScene; return ${expr}; })()`);

try {
  await page.goto(`${url}#studio-assets`);
  await page.waitForFunction('window.__engine && window.__engine.currentScene && window.__engine.currentScene.currentTab');
  await page.waitForTimeout(500);

  // Assets
  const count = await scene('s.activeTab.assetCount');
  check(count > 100, `studio assets: the game's real textures are listed (${count})`);
  await shot('studio-assets-white');
  await scene('(s.activeTab.backgroundOn = true, s.activeTab.rebuild(), 1)');
  await page.waitForTimeout(300);
  await shot('studio-assets-background');
  await scene('(s.activeTab.drawnMode = true, s.activeTab.rebuild(), 1)');
  await page.waitForTimeout(200);
  await shot('studio-assets-drawn');
  await scene('(s.activeTab.detail = 3, s.activeTab.rebuild(), 1)');
  await page.waitForTimeout(200);
  await shot('studio-assets-detail');
  const groups = await scene('s.activeTab.groups()');
  check(groups.length >= 10, `studio assets: ${groups.length} groups (${groups.join(', ')})`);
  for (const group of groups) {
    await scene(`(s.activeTab.group = '${group}', s.activeTab.detail = null, s.activeTab.rebuild(), 1)`);
  }
  check(errors.length === 0, 'studio assets: every group renders on the game background without errors');

  // Animations
  await scene("(s.open('animations'), 1)");
  await page.waitForTimeout(200);
  const labels = await scene('s.activeTab.entryList.map((e) => `${e.group}|${e.label}`)');
  const byGroup = {};
  for (const l of labels) byGroup[l.split('|')[0]] = (byGroup[l.split('|')[0]] ?? 0) + 1;
  check((byGroup['Sceny z naukowcami'] ?? 0) >= 6, `studio animations: scientist scenes (${byGroup['Sceny z naukowcami'] ?? 0})`);
  check((byGroup['Drzwi i maszyny'] ?? 0) >= 4, `studio animations: doors and machines (${byGroup['Drzwi i maszyny'] ?? 0})`);
  check((byGroup['Przeszkody'] ?? 0) >= 10, `studio animations: moving hazards (${byGroup['Przeszkody'] ?? 0})`);
  let first = true;
  for (const l of labels) {
    const name = l.split('|')[1];
    const ok = await scene(`s.activeTab.play(${JSON.stringify(name)})`);
    await page.waitForTimeout(first ? 500 : 250);
    first = false;
    if (!ok || errors.length) {
      check(false, `studio animation "${name}" runs`);
      break;
    }
    if (['Śluza (dolne i górne drzwi)', 'Pościg grodzi', 'Chmura atramentu', 'Zawór oczyszczania (finał)'].includes(name)) {
      await page.waitForTimeout(2500);
      await shot(`studio-anim-${name}`);
    }
  }
  check(errors.length === 0, `studio animations: all ${labels.length} mount, run and unmount without errors${errors.length ? `: ${errors[0]}` : ''}`);

  // Hero and palette
  for (const tab of ['hero', 'palette']) {
    await scene(`(s.open('${tab}'), 1)`);
    await page.waitForTimeout(300);
  }
  await shot('studio-palette');

  // Leaving frees the studio's own textures
  await scene('(s.onBack(), 1)');
  await page.waitForTimeout(300);
  const sceneName = await scene('s.constructor.name');
  check(sceneName === 'PlaygroundScene', `studio: back leads to the Playground, loaded on demand (${sceneName})`);
  await shot('playground');
  const left = await page.evaluate("window.__engine.textures.entries('studio/').length");
  check(left === 0, 'studio: its own textures are released on exit');

  // Test list: level picker → level page
  await page.goto('about:blank');
  await page.goto(`${url}#tests`);
  await page.waitForFunction('window.__engine && window.__engine.currentScene');
  await page.waitForTimeout(400);
  await shot('tests-levels');
  await page.goto('about:blank');
  await page.goto(`${url}#tests-level1`);
  await page.waitForFunction('window.__engine && window.__engine.currentScene');
  await page.waitForTimeout(400);
  await shot('tests-level1');
  check(errors.length === 0, 'test list opens (level picker and level page)');
} catch (e) {
  failures.push(String(e));
  console.error(e);
} finally {
  check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await browser.close();
  await server.close();
}
process.exit(failures.length ? 1 : 0);
