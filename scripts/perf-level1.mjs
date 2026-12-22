/**
 * Performance test of Level 1 (plan 03, H1 and P1): `npm run perf`. `--level=2` measures Level 2
 * (plan 12): the whole-level fly-through, then heavy places of the abyss and the wreck;
 * `--level=3` the same for Level 3 (plan 14), and `--basic` measures it in the Basic look.
 *
 * Builds the game in the `perf` mode (production code with the debug hooks `window.__engine` and
 * `window.__perf`), serves it with `vite preview` and opens `#level1` in headless Chromium as a
 * target phone (Samsung Galaxy S20 FE): 412×915 CSS px, DPR 2.625 (the game caps it at 2), CPU throttled through the DevTools protocol. It then visits
 * every section and each heavy moment (hall zoom-out, blackout, chase, finale) plus a fly-through of
 * the whole level, and reads the PerfMonitor after each one.
 *
 * Output: a table in the console and a JSON report in `perf-output/` (`latest.json` and a dated copy).
 *
 * Options:
 *   --level=2          measure Level 2 instead of Level 1
 *   --cpu=4            CPU throttling rate (1 = no throttling)
 *   --seconds=4        measurement time per scenario
 *   --compare=<file>   compare with an earlier report; exit 1 when a scenario's CPU p95 grew by more
 *                      than 35 % and 1 ms (regression guard on the same machine)
 *   --strict           also exit 1 when a scenario breaks the budget (frame p95 > 20 ms or hitches)
 *   --debug            readable build and full stack traces of page errors (not for timing)
 *
 * Without a GPU (cloud containers, CI) Chromium rasterizes WebGL in software (SwiftShader, shown as
 * `gpu` in the report): the frame time then measures that rasterizer, not the game, and does not
 * change with `--cpu`. The CPU columns (the game's own JS work per frame) stay meaningful. Compare
 * runs on the same machine, and confirm the budget on a real device.
 * Needs Playwright with Chromium, like `npm run smoke`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, preview } from 'vite';
import { loadChromium, seedStorage } from './smoke/kit.mjs';

const chromium = loadChromium();
const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return fallback;
  return hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true;
};
const LEVEL = Number(arg('level', 1));
const CPU = Number(arg('cpu', 4));
const SECONDS = Number(arg('seconds', 4));
const COMPARE = arg('compare', null);
const STRICT = Boolean(arg('strict', false));
const DEBUG = Boolean(arg('debug', false));
const BUDGET = { frameP95: 20, spikes: 0 };

const OUT = 'perf-output';
const DIST = `${OUT}/dist`;
mkdirSync(OUT, { recursive: true });

console.log('Building (mode perf)…');
await build({ mode: 'perf', logLevel: 'warn', build: { outDir: DIST, emptyOutDir: true, ...(DEBUG ? { minify: false } : {}) } });
const server = await preview({ mode: 'perf', logLevel: 'warn', build: { outDir: DIST }, preview: { port: 4179, strictPort: false } });
const url = server.resolvedUrls.local[0];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625 });
// Fixed quality, so runs are comparable.
await seedStorage(context);
const page = await context.newPage();
const errors = [];
// The ranking backend is not called from the measurement.
await page.route('**/rest/v1/rpc/**', (route) => route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '[]' }));
page.on('pageerror', (e) => errors.push(DEBUG ? String(e.stack) : String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });

const SC = 'window.__engine.currentScene';
const RT = `${SC}.runtime`;
const run = (code) => page.evaluate(code);
const wait = (ms) => page.waitForTimeout(ms);
/** Closes a freeze-frame tip if one opened (scripted tips would stall the measurement). */
const untip = () => run(`(() => { const sc = ${SC}; sc.chrome.dismissTipForRestart(); })()`);
const place = (x, y) => run(`${RT}.player.respawn({ x: ${x}, y: ${y} })`);
const invincible = () => run(`(() => { const p = ${RT}.player; p.godMode = true; p.infiniteInk = true; })()`);

const results = [];
async function measure(name, ms = SECONDS * 1000) {
  await untip();
  await run('window.__perf.reset()');
  await wait(ms);
  const snap = await run('window.__perf.snapshot()');
  results.push({ name, ...snap });
  console.log(`  ${name.padEnd(22)} ${snap.fps.toFixed(0).padStart(3)} fps  frame p95 ${snap.frameP95.toFixed(1)} ms  cpu p95 ${snap.cpuP95.toFixed(1)} ms`);
}

let startMs = 0;
let gpu = 'unknown';
try {
  const t0 = Date.now();
  await page.goto(`${url}#level${LEVEL}`);
  await page.waitForFunction(`window.__engine && ${SC} && ${SC}.runtime`);
  startMs = Date.now() - t0;
  gpu = await run(`(() => { const gl = window.__engine.app.renderer.gl; if (!gl) return window.__engine.app.renderer.name;
    const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER); })()`);
  console.log(`Level start: ${startMs} ms (CPU ×${CPU}), GPU: ${gpu}`);
  await wait(1600); // prologue
  await invincible();

  console.log('Scenarios:');
  if (LEVEL === 3 && arg('basic', false)) await page.keyboard.press('v');
  if (LEVEL !== 1) {
    // The script would lock the controls or turn the screen mid-measurement.
    await run(`${RT}.script = null`);
  }
  // Fly-through: the camera pans over the whole level from the floor to the valve.
  await run(`(() => {
    const r = ${RT}; const sc = ${SC};
    const from = r.level.floorY - 120, to = r.level.topY + 400, total = 12000, t0 = performance.now();
    window.__fly = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / total);
      if (sc.tip && sc.tip.isOpen) { sc.tip.dismiss(true); sc.tipTarget = null; r.paused = false; }
      r.player.respawn({ x: 225, y: from + (to - from) * k });
      if (k >= 1) clearInterval(window.__fly);
    }, 16);
  })()`);
  await run('window.__perf.reset()');
  await wait(12000);
  results.push({ name: 'przelot całego poziomu', ...(await run('window.__perf.snapshot()')) });
  console.log(`  ${'przelot całego poziomu'.padEnd(22)} done`);
  await run('clearInterval(window.__fly)');

  if (LEVEL === 3) {
    const places = [['nory', 225, -900], ['grota', 225, -5300], ['rozdymki', 225, -8100], ['jeżowce i żółw', 225, -11200], ['rzeka', 120, -13700], ['arena', 225, -18300]];
    for (const [name, x, y] of places) {
      await run(`(() => { clearInterval(window.__pin); const r = ${RT}; const b = r.player.body; window.__pin = setInterval(() => { r.player.hp = 99; b.position.x = ${x}; b.position.y = ${y}; b.velocity.x = 0; b.velocity.y = 0; b.state = 'SWIMMING'; }, 16); })()`);
      await wait(1800);
      await measure(name);
    }
    await run('clearInterval(window.__pin)');
    throw new Error('done');
  }

  if (LEVEL === 2) {
    // Heavy places (plan 12): lots of creatures, rock, furnished rooms, the mast.
    const places = [['ogród meduz', 225, 4600], ['ławica', 225, 3450], ['komin', 225, 2000], ['zęzy', 120, -3350], ['mesa', 225, -7450], ['kajuty', 225, -10200], ['pokład i maszt', 90, -14720]];
    for (const [name, x, y] of places) {
      await run(`(() => { clearInterval(window.__pin); const r = ${RT}; const b = r.player.body; window.__pin = setInterval(() => { r.player.hp = 99; b.position.x = ${x}; b.position.y = ${y}; b.velocity.x = 0; b.velocity.y = 0; b.state = 'SWIMMING'; if (r.collapse) r.collapse.left = 80; }, 16); })()`);
      await wait(1800);
      await measure(name);
    }
    await run('clearInterval(window.__pin)');
    throw new Error('done');
  }

  const sections = await run(`${RT}.level.sections.map((s) => s.id)`);
  for (let i = 0; i < sections.length; i++) {
    await run(`${RT}.teleportToSection(${i})`);
    await invincible();
    await wait(1200);
    await measure(`S${i + 1} ${sections[i]}`);
  }

  // Machine hall from the airlock checkpoint: zoomed out (more world on screen), all arms on.
  await run(`${RT}.restartAtCheckpoint(2)`);
  await invincible();
  await wait(800);
  await place(225, -8900);
  await wait(700);
  await measure('hala: zoom-out');

  // Blackout: darkness overlay with lit hazards.
  await run(`${RT}.teleportToSection(4)`);
  await invincible();
  await wait(600);
  await run(`(() => { const z = ${RT}.level.zones[0]; ${RT}.player.respawn({ x: 225, y: (z.top + z.bottom) / 2 }); })()`);
  await wait(1500);
  await measure('zaciemnienie');

  // Chase: from the checkpoint before it, onto the shaft ledge above its trigger.
  await page.keyboard.press('7');
  await wait(400);
  await invincible();
  await place(115, -13476);
  await wait(300);
  await measure('pościg', Math.min(SECONDS * 1000, 3000));

  // Finale: into the valve from below.
  await run(`(() => { const r = ${RT}; const f = r.level.finish; r.player.respawn({ x: 225, y: f.y + f.h + 40 }); r.player.body.state = 'SWIMMING'; r.player.body.velocity.y = -300; })()`);
  await measure('finał', 2500);
} catch (e) {
  if (e.message !== 'done') {
    errors.push(String(e));
    console.error(e);
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

// Report
const within = (r) => r.frameP95 <= BUDGET.frameP95 && r.spikes <= BUDGET.spikes;
console.log('');
console.table(
  results.map((r) => ({
    scenariusz: r.name,
    fps: Number(r.fps.toFixed(0)),
    'frame p50': Number(r.frameP50.toFixed(1)),
    'frame p95': Number(r.frameP95.toFixed(1)),
    'frame max': Number(r.frameMax.toFixed(1)),
    'cpu p50': Number(r.cpuP50.toFixed(1)),
    'cpu p95': Number(r.cpuP95.toFixed(1)),
    hitches: r.spikes,
    obiekty: r.objects,
    rysowane: r.drawn,
    tekstury: r.textures,
    tweeny: r.tweens,
    budżet: within(r) ? '✓' : '✗',
  })),
);

const report = {
  date: new Date().toISOString(),
  cpuThrottling: CPU,
  viewport: { width: 412, height: 915, deviceScaleFactor: 2.625 },
  levelStartMs: startMs,
  gpu,
  budget: BUDGET,
  results,
  errors,
};
const suffix = LEVEL === 1 ? '' : `-level${LEVEL}`;
const stamp = report.date.replace(/[:.]/g, '-');
writeFileSync(`${OUT}/latest${suffix}.json`, JSON.stringify(report, null, 2));
writeFileSync(`${OUT}/perf${suffix}-${stamp}.json`, JSON.stringify(report, null, 2));
console.log(`Report: ${OUT}/latest${suffix}.json`);

const failures = [];
if (errors.length) failures.push(`console errors: ${errors.join(' | ')}`);
if (STRICT) for (const r of results.filter((x) => !within(x))) failures.push(`${r.name}: over budget`);
if (COMPARE) {
  const base = JSON.parse(readFileSync(COMPARE, 'utf8'));
  console.log(`\nCompared with ${COMPARE} (${base.date}):`);
  for (const r of results) {
    const b = base.results.find((x) => x.name === r.name);
    if (!b) continue;
    const delta = r.cpuP95 - b.cpuP95;
    const regressed = delta > 1 && r.cpuP95 > b.cpuP95 * 1.35;
    console.log(`  ${regressed ? '✗' : '✓'} ${r.name.padEnd(22)} cpu p95 ${b.cpuP95.toFixed(1)} → ${r.cpuP95.toFixed(1)} ms`);
    if (regressed) failures.push(`${r.name}: CPU p95 ${b.cpuP95.toFixed(1)} → ${r.cpuP95.toFixed(1)} ms`);
  }
}
console.log(failures.length ? `\n${failures.length} problem(s):\n- ${failures.join('\n- ')}` : '\nOK');
process.exit(failures.length ? 1 : 0);
