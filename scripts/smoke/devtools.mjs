/**
 * Browser smoke test of the dev tools (plan 04): ``npm run smoke:devtools` (`--shots` keeps screenshots)`.
 *
 * Studio: every tab opens; the asset catalog lists the game's real textures and every group opens in
 * the full-screen viewer on every background, as code and as drawn; every animation opens in the
 * full-screen player, runs a few frames framed on screen and is destroyed; the studio's own
 * textures are released on exit. Also opens the test list (level picker → level page). Screenshots only with `--shots`.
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

  // Assets, category 1: finished items (default) → full-screen player, assembled, with their parts
  check(await scene("s.activeTab.currentMode === 'items'"), 'studio assets: finished items are the default category');
  const items = await scene('s.activeTab.itemList.map((i) => i.label)');
  check(items.length >= 15, `studio assets: ${items.length} finished items`);
  await scene('(s.activeTab.openItems.add("Przeszkody"), s.activeTab.openItems.add("Drzwi i maszyny"), s.activeTab.rebuild(), 1)');
  await page.waitForTimeout(600);
  await shot('studio-items-catalog');
  const noParts = await scene('s.activeTab.itemList.filter((i) => s.activeTab.partsOf(i).length === 0).map((i) => i.label)');
  check(noParts.length === 0, `studio assets: every finished item lists its parts${noParts.length ? ` (none: ${noParts.join(', ')})` : ''}`);
  await scene('(s.activeTab.openItem(0), 1)');
  for (let i = 0; i < items.length; i++) {
    await scene(`(s.activeScreen.show(${i}), 1)`);
    await page.waitForTimeout(80);
    if (errors.length) break;
  }
  await shot('studio-item-player');
  await scene('(s.activeTab.showPartsOf(s.activeTab.itemList[0]), 1)');
  check(await scene("s.activeScreen === null && s.activeTab.currentMode === 'parts'"), 'studio assets: "Części" narrows the catalog to the parts of the item');
  check(errors.length === 0, 'studio assets: every finished item opens assembled without errors');

  // Assets, category 2: parts (every texture) → full-screen viewer with toolboxes
  await scene("(s.activeTab.setMode('parts'), 1)");
  const count = await scene('s.activeTab.assetCount');
  check(count > 100, `studio assets: the game's real textures are listed (${count})`);
  const groups = await scene('s.activeTab.groups()');
  check(groups.length >= 10, `studio assets: ${groups.length} groups (${groups.join(', ')})`);
  await scene('(groups => { for (const g of groups) s.activeTab.openParts.add(g); s.activeTab.rebuild(); return 1; })(s.activeTab.groups())');
  await page.waitForTimeout(300);
  await shot('studio-assets-catalog');
  const modes = [['checker', 0, false], ['white', 0, false], ['game', 3, false], ['dark', 0, true]];
  for (const group of groups) {
    await scene(`(s.activeTab.openAsset('${group}', 0), 1)`);
    for (const [mode, section, drawn] of modes) {
      await scene(`(Object.assign(s.activeTab.viewSettings, { background: '${mode}', section: ${section}, drawn: ${drawn} }), s.activeScreen.step(1), 1)`);
      await page.waitForTimeout(30);
    }
    if (group === groups[0]) await shot('studio-asset-viewer');
    await scene('(s.closeScreen(), 1)');
  }
  const viewerGone = await scene('s.activeScreen === null && s.content.visible');
  check(viewerGone, 'studio assets: the viewer closes back to the catalog');
  check(errors.length === 0, 'studio assets: every group opens full screen on every background, as code and as drawn, without errors');
  await scene('(Object.assign(s.activeTab.viewSettings, { background: "checker", drawn: false }), 1)');

  // Animations: catalog → full-screen player, every animation framed on screen
  await scene("(s.open('animations'), 1)");
  await page.waitForTimeout(200);
  const labels = await scene('s.activeTab.entryList.map((e) => `${e.group}|${e.label}`)');
  const byGroup = {};
  for (const l of labels) byGroup[l.split('|')[0]] = (byGroup[l.split('|')[0]] ?? 0) + 1;
  check((byGroup['Sceny z naukowcami'] ?? 0) >= 6, `studio animations: scientist scenes (${byGroup['Sceny z naukowcami'] ?? 0})`);
  check((byGroup['Drzwi i maszyny'] ?? 0) >= 4, `studio animations: doors and machines (${byGroup['Drzwi i maszyny'] ?? 0})`);
  check((byGroup['Przeszkody'] ?? 0) >= 10, `studio animations: moving hazards (${byGroup['Przeszkody'] ?? 0})`);
  await scene('(s.activeTab.playAt(0), 1)');
  const badViews = [];
  for (let i = 0; i < labels.length; i++) {
    const name = labels[i].split('|')[1];
    await scene(`(s.activeScreen.show(${i}), 1)`);
    await page.waitForTimeout(i === 0 ? 500 : 250);
    if (errors.length) {
      check(false, `studio animation "${name}" runs`);
      break;
    }
    // The run's view must be a real rectangle, fitted inside the stage.
    const fits = await scene(`(() => {
      const p = s.activeScreen; const v = p.running.view; const f = p.frame; const st = f.stage;
      if (![v.x, v.y, v.width, v.height].every(Number.isFinite) || v.width <= 0 || v.height <= 0) return false;
      const a = f.toScreen(v.x, v.y); const b = f.toScreen(v.x + v.width, v.y + v.height);
      return a.x >= st.x - 1 && a.y >= st.y - 1 && b.x <= st.x + st.width + 1 && b.y <= st.y + st.height + 1;
    })()`);
    if (!fits) badViews.push(name);
    if (['Pokrywa zbiornika (prolog)', 'Śluza (dolne i górne drzwi)', 'Pościg grodzi'].includes(name)) {
      await page.waitForTimeout(2500);
      await shot(`studio-anim-${name}`);
    }
  }
  check(badViews.length === 0, `studio animations: every animation's whole motion fits on screen${badViews.length ? ` (not: ${badViews.join(', ')})` : ''}`);
  await scene('(s.closeScreen(), 1)');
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
