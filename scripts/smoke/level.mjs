/**
 * Browser smoke test of Level 1 (plan step F2): `npm run smoke:level` (with `smoke:devtools`: `npm run smoke`).
 *
 * Starts a Vite dev server, opens `#level1` in headless Chromium and checks the whole flow with
 * real mouse drags: prologue → first shots → every section (teleport, screenshot) → failure in
 * the bulkhead chase and restart at checkpoint 2 → finale → summary and saved progress → replay.
 * Screenshots only with `--shots` (they go to `smoke-output/`; without it the output is the ✓ / ✗ list). Exits with code 1 on a failed check or a console error.
 *
 * Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`).
 * The game exposes its engine as `window.__engine` in dev builds only.
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is missing: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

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
// Screenshots are opt-in: a reader (or an agent) should not look at pictures it did not ask for.
const takeShot = page.screenshot.bind(page);
page.screenshot = async (options) => (SHOTS ? takeShot(options) : undefined);
// Fixed quality: without a GPU the auto preset would lower the resolution during the run.
await page.addInitScript(() => {
  try {
    window.localStorage.setItem('ucieczka_z_glebin_quality', 'high');
    // A saved player name: otherwise the first launch asks for one before the menu works.
    window.localStorage.setItem('ucieczka_z_glebin_nick', 'Smoke');
  } catch {
    // about:blank has no storage
  }
});
// The ranking backend is not called from tests: the summary gets an empty ranking.
await page.route('**/rest/v1/rpc/**', (route) =>
  route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '[]' }),
);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

const RT = 'window.__engine.currentScene.runtime';
const state = () =>
  page.evaluate(`(() => {
    const r = ${RT};
    const b = r.player.body;
    return {
      station: r.station.state, locked: r.controlsLocked, x: b.position.x, y: b.position.y, attached: b.state === 'ATTACHED',
      jumps: r.player.stats.jumps, finished: r.finished, restarts: r.restarts, failing: r.isFailing,
      chase: r.chase && r.chase.state, armed: r.chase && r.chase.armed, checkpoint: r.checkpoints.index,
      shaftOpen: !r.doors.get('shaft-door').enabled, lidOpen: !r.doors.get('tank-lid').enabled,
      overlay: window.__engine.currentScene.overlay.visible,
    };
  })()`);
const place = (x, y) => page.evaluate(`${RT}.player.respawn({ x: ${x}, y: ${y} })`);
// Positions below are written in the map's raw coordinates; the level may have been lengthened (gaps).
const cpIndex = (id) => page.evaluate(`import('/src/levels/level1-laboratorium/data/level1Map.ts').then((m) => m.LEVEL1_MAP.checkpoints.findIndex((c) => c.id === '${id}'))`);
const rawY = (y) => page.evaluate(`import('/src/levels/level1-laboratorium/data/level1Map.ts').then((m) => m.Y(${y}))`);
const shot = async (dx, dy) => {
  // Slingshot aim (default): drag away from where you want to go and release.
  await page.mouse.move(210, 500);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(210 + (dx * i) / 8, 500 + (dy * i) / 8);
  await page.mouse.up();
};
const minYDuring = async (ms) => {
  let min = Infinity;
  for (let t = 0; t < ms; t += 50) {
    min = Math.min(min, (await state()).y);
    await page.waitForTimeout(50);
  }
  return min;
};

try {
  // Start screen (O8): the menu lies over the held prologue; "Start" glides into the level.
  await page.goto('about:blank');
  await page.goto(url);
  await page.waitForFunction('window.__engine && window.__engine.currentScene && window.__engine.currentScene.runtime');
  await page.waitForFunction("!document.getElementById('preloader')", null, { timeout: 15000 });
  const fontReady = await page.evaluate(`document.fonts.check("700 16px 'Exo 2'", 'ŁÓDŹ')`);
  check(fontReady, 'preloader: finished and gone, the game font (with Polish letters) is loaded');
  await page.waitForTimeout(800);
  let m = await state();
  const menuOpen = await page.evaluate('window.__engine.currentScene.startMenuOpen');
  check(menuOpen && m.locked && !m.lidOpen, 'start screen: menu over the prologue, the tank stays closed');
  await page.screenshot({ path: `${OUT}/00-start-menu.png` });
  const cta = await page.evaluate(`(() => {
    const p = window.__engine.currentScene.startMenu.getChildByLabel('start-cta', true).getGlobalPosition();
    return [p.x, p.y];
  })()`);
  await page.mouse.click(cta[0], cta[1]);
  await page.waitForTimeout(2200);
  m = await state();
  check(!m.locked && m.lidOpen, 'start screen: "Start" plays the prologue and hands over control');

  await page.goto('about:blank');
  await page.goto(`${url}#level1`);
  await page.waitForFunction('window.__engine && window.__engine.currentScene && window.__engine.currentScene.runtime');

  // Prologue (the lid pops 0.85 s into the script: checked right after the scene starts)
  await page.waitForFunction(`${RT}.script.time > 0.05`);
  let s = await state();
  const scriptTime = await page.evaluate(`${RT}.script.time`);
  check(s.locked && !s.lidOpen, `prologue: controls locked, tank lid closed (script at ${scriptTime.toFixed(2)} s)`);
  await page.screenshot({ path: `${OUT}/00b-prologue.png` });
  await page.waitForTimeout(1300);
  s = await state();
  check(!s.locked && s.lidOpen, 'prologue: lid open, control handed over');

  // Start tips (once per session): the ink tip, then the restart-button tip (ringed ↻); both freeze the game.
  const startTipState = () => page.evaluate(`({ open: window.__engine.currentScene.chrome.tip.isOpen, paused: ${RT}.paused })`);
  await page.waitForFunction('window.__engine.currentScene.chrome.tip.isOpen', null, { timeout: 5000 });
  let st = await startTipState();
  check(st.open && st.paused, 'start tip 1 (ink): game frozen, bubble open');
  const inkRingOffset = await page.evaluate(`(() => {
    const c = window.__engine.currentScene.chrome;
    const b = c.hud.inkBarCenter();
    const ring = c.tip.children[1];
    return Math.hypot(ring.position.x - b.x, ring.position.y - b.y);
  })()`);
  check(inkRingOffset < 1, `start tip 1: the ring sits on the ink bar (offset ${inkRingOffset.toFixed(1)} px)`);
  await page.screenshot({ path: `${OUT}/00c-ink-tip.png` });
  await page.waitForTimeout(800);
  await page.mouse.click(210, 400);
  await page.waitForTimeout(500);
  st = await startTipState();
  check(st.open && st.paused, 'start tip 2 (restart button) opens right after the first is closed');
  const ringOffset = await page.evaluate(`(() => {
    const c = window.__engine.currentScene.chrome;
    const b = c.restartButton.getGlobalPosition();
    const ring = c.tip.children[1];
    return Math.hypot(ring.position.x - b.x, ring.position.y - b.y);
  })()`);
  check(ringOffset < 1, `start tip 2: the ring sits on the restart button (offset ${ringOffset.toFixed(1)} px)`);
  await page.screenshot({ path: `${OUT}/00d-restart-tip.png` });
  await page.waitForTimeout(800);
  await page.mouse.click(210, 400);
  await page.waitForTimeout(400);
  st = await startTipState();
  check(!st.open && !st.paused, 'start tips: closed, the game runs again');

  // First shots with real drags
  await shot(0, 140);
  const highest = await minYDuring(900);
  s = await state();
  check(s.jumps === 1, 'a mouse drag fires the slingshot');
  check(highest < -130, `the first shot leaves the tank (highest y ${Math.round(highest)})`);
  await page.waitForTimeout(800);
  await shot(60, 110);
  await page.waitForTimeout(900);
  check((await state()).jumps === 2, 'a second shot fires');
  await page.screenshot({ path: `${OUT}/01-first-shots.png` });

  // Group-sensor tip: the game freezes, a bubble points at the sensor, a tap resumes
  await place(380, await rawY(-3100));
  await page.waitForTimeout(500);
  const tipState = () => page.evaluate(`({ open: window.__engine.currentScene.chrome.tip.isOpen, paused: ${RT}.paused, y: ${RT}.player.body.position.y, clock: window.__engine.currentScene.worldClock.time })`);
  let tipS = await tipState();
  check(tipS.open && tipS.paused, 'sensor tip: game frozen, bubble open');
  await page.screenshot({ path: `${OUT}/05-sensor-tip.png` });
  await page.waitForTimeout(300);
  const frozen = await tipState();
  check(Math.abs(frozen.y - tipS.y) < 0.01, 'sensor tip: the world stays frozen');
  check(frozen.clock === tipS.clock, 'sensor tip: world animations (doors, scientists, lights) stand still');
  await page.mouse.click(210, 400);
  await page.waitForTimeout(300);
  tipS = await tipState();
  check(!tipS.open && !tipS.paused, 'sensor tip: a tap resumes the game');

  // Every section (debug teleport), god mode so hazards cannot interfere
  await page.keyboard.press('g');
  const expected = ['NOMINAL', 'WARNING', 'WARNING', 'WARNING', 'ALARM', 'LOCKDOWN'];
  for (let i = 1; i <= 6; i++) {
    await page.keyboard.press(String(i));
    await page.waitForTimeout(900);
    s = await state();
    check(s.station === expected[i - 1], `section ${i}: station ${s.station}`);
    await page.screenshot({ path: `${OUT}/1${i}-section.png` });
  }

  // Machine hall: restart at the airlock checkpoint (airlock cycled, camera pulled back), then the
  // hall sensor shuts the arms and the suction down
  await page.evaluate(`${RT}.restartAtCheckpoint(${await cpIndex('cp-airlock')})`);
  await page.waitForTimeout(600);
  const hallState = () => page.evaluate(`(() => { const sc = window.__engine.currentScene; const r = sc.runtime;
    return { zoom: sc.camera.zoomState.zoom, high: !r.doors.get('airlock-high').enabled, low: !r.doors.get('airlock-low').enabled,
      offline: r.isGroupOffline('hall'), armed: r.nets.filter((n) => n.def.group === 'hall' && n.armed).length }; })()`);
  let hall = await hallState();
  check(hall.zoom < 0.8 && hall.high && !hall.low, `airlock checkpoint: airlock cycled, camera pulled back (zoom ${hall.zoom.toFixed(2)})`);
  await place(225, await rawY(-8900));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/18-machine-hall.png` });
  await place(50, (await rawY(-9540)) - 16);
  await page.waitForTimeout(300);
  await shot(-60, 120);
  await page.waitForTimeout(500);
  hall = await hallState();
  check(hall.offline && hall.armed === 0, 'a shot beside the hall sensor shuts every hall arm down');
  await page.screenshot({ path: `${OUT}/19-hall-sensor-tripped.png` });
  // The hall operator behind the control-room glass slams the console, then spreads his arms.
  await page.waitForTimeout(1400);
  const operator = await page.evaluate(`(() => { const s = window.__engine.currentScene.backdrop.scientists.get('hall-operator');
    return { moved: s.figure.x - s.baseX, arm: s.arm.rotation, fired: ${RT}.script.hasFired('hall-operator') }; })()`);
  check(operator.fired && operator.moved > 20 && Math.abs(operator.arm - 0.35) < 0.2, `hall operator scene played (moved ${operator.moved.toFixed(0)} px)`);
  await page.screenshot({ path: `${OUT}/19b-hall-operator.png` });

  // Failure in the bulkhead chase → restart at checkpoint 2 (the last checkpoint)
  await page.keyboard.press('7');
  await page.waitForTimeout(300);
  s = await state();
  check(s.checkpoint === (await cpIndex('cp2-safe-pocket')) && s.shaftOpen && s.armed && s.chase === 'idle', 'checkpoint 2: shaft open, chase armed and waiting');
  const restartsBefore = s.restarts;
  await place(115, await rawY(-13476)); // a shaft ledge above the chase trigger; then stay still
  await page.waitForTimeout(400);
  s = await state();
  check(s.chase === 'running', 'the chase starts above its trigger');
  await page.screenshot({ path: `${OUT}/20-chase.png` });
  let caught = false;
  for (let t = 0; t < 8000 && !caught; t += 100) {
    await page.waitForTimeout(100);
    caught = (await state()).failing;
  }
  check(caught, 'standing still, the player is caught by the bulkheads');
  // The failure screen (plan 03, O5) waits for "Try again".
  await page.waitForTimeout(1500);
  const screen = await page.evaluate(`(() => { const sc = window.__engine.currentScene; const o = sc.failOverlay; const b = o.retryButton.getGlobalPosition(); return { open: o.visible, fits: o.title.width <= sc.viewWidth - 32, x: b.x, y: b.y, still: sc.runtime.isFailing }; })()`);
  check(screen.open && screen.fits && screen.still, 'failure screen open and readable, the game waits for the player');
  await page.screenshot({ path: `${OUT}/21-caught.png` });
  await page.mouse.click(screen.x, screen.y);
  await page.waitForTimeout(500);
  s = await state();
  check(s.restarts > restartsBefore && s.checkpoint === (await cpIndex('cp2-safe-pocket')) && s.chase === 'idle' && s.armed && s.station === 'LOCKDOWN',
    `restart at checkpoint 2 (y ${Math.round(s.y)}, station ${s.station}, chase ${s.chase})`);

  // Finale: into the valve from below
  await page.evaluate(`(() => { const r = ${RT}; const f = r.level.finish; r.player.respawn({ x: 225, y: f.y + f.h + 40 }); r.player.body.state = 'SWIMMING'; r.player.body.velocity.y = -300; })()`);
  await page.waitForTimeout(800);
  s = await state();
  check(s.finished && s.locked && s.station === 'PURGE', 'finale: valve reached, controls locked, PURGE');
  await page.screenshot({ path: `${OUT}/30-finale.png` });
  // The trench outro (plan 03, L10) plays before the summary.
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${OUT}/31-outro.png` });
  await page.waitForTimeout(2600);
  s = await state();
  check(s.overlay, 'summary overlay shown');
  await page.screenshot({ path: `${OUT}/31-summary.png` });
  const progress = await page.evaluate(`JSON.parse(localStorage.getItem('ucieczka_z_glebin_progress:smoke') || 'null')`);
  check(progress?.levels?.['level1-laboratorium']?.completed === true && progress.unlocked.includes('level2-row-oceaniczny'),
    'progress saved: level 1 completed, level 2 unlocked');

  // Replay from the summary
  const replay = await page.evaluate(`(() => { const p = window.__engine.currentScene.overlay.replayButton.getGlobalPosition(); return { x: p.x, y: p.y }; })()`);
  await page.mouse.click(replay.x, replay.y);
  await page.waitForTimeout(300);
  s = await state();
  check(s.locked && !s.lidOpen && s.station === 'NOMINAL' && !s.finished, '"Replay" restarts the level with the prologue');
} catch (e) {
  failures.push(String(e));
  console.error(e);
} finally {
  check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await browser.close();
  await server.close();
}

console.log(failures.length ? `\n${failures.length} check(s) failed` : `\nAll checks passed.`);
process.exit(failures.length ? 1 : 0);
