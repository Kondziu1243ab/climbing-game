/**
 * Browser smoke test of Level 1: `npm run smoke:level` (all of them: `npm run smoke`).
 *
 * Checks the whole flow with real mouse drags: start screen → prologue → first shots → every section
 * (teleport) → failure in the bulkhead chase and restart at checkpoint 2 → finale → summary and saved
 * progress → replay. Setup and options: `kit.mjs`.
 */
import { PLAYING, RT, runSmoke, SCENE } from './kit.mjs';

await runSmoke(async ({ page, check, snap, open, shoot, tap }) => {
  const state = () =>
    page.evaluate(`(() => {
      const r = ${RT};
      const b = r.player.body;
      return {
        station: r.station.state, locked: r.controlsLocked, x: b.position.x, y: b.position.y, attached: b.state === 'ATTACHED',
        jumps: r.player.stats.jumps, finished: r.finished, restarts: r.restarts, failing: r.isFailing,
        chase: r.chase && r.chase.state, armed: r.chase && r.chase.armed, checkpoint: r.checkpoints.index,
        shaftOpen: !r.doors.get('shaft-door').enabled, lidOpen: !r.doors.get('tank-lid').enabled,
        overlay: ${SCENE}.overlay.visible,
      };
    })()`);
  const place = (x, y) => page.evaluate(`${RT}.player.respawn({ x: ${x}, y: ${y} })`);
  // Positions below are written in the map's raw coordinates; the level may have been lengthened (gaps).
  const cpIndex = (id) => page.evaluate(`import('/src/levels/level1-laboratorium/data/level1Map.ts').then((m) => m.LEVEL1_MAP.checkpoints.findIndex((c) => c.id === '${id}'))`);
  const rawY = (y) => page.evaluate(`import('/src/levels/level1-laboratorium/data/level1Map.ts').then((m) => m.Y(${y}))`);
  const minYDuring = async (ms) => {
    let min = Infinity;
    for (let t = 0; t < ms; t += 50) {
      min = Math.min(min, (await state()).y);
      await page.waitForTimeout(50);
    }
    return min;
  };

  // Start screen (O8): the menu lies over the held prologue; "Start" glides into the level.
  await open('', PLAYING);
  const fontReady = await page.evaluate(`document.fonts.check("700 16px 'Exo 2'", 'ŁÓDŹ')`);
  check(fontReady, 'preloader: finished and gone, the game font (with Polish letters) is loaded');
  await page.waitForTimeout(800);
  let m = await state();
  const menuOpen = await page.evaluate(`${SCENE}.startMenuOpen`);
  check(menuOpen && m.locked && !m.lidOpen, 'start screen: menu over the prologue, the tank stays closed');
  await snap('00-start-menu');
  await tap(`${SCENE}.startMenu.getChildByLabel('start-cta', true)`);
  await page.waitForSelector('[data-testid="level-select"]');
  check(await page.isDisabled('[data-testid="level-tile-level2-row-oceaniczny"]'), 'level select: a new player has level 2 locked');
  await snap('00a-level-select');
  await page.click('[data-testid="level-tile-level1-laboratorium"]');
  await page.waitForTimeout(2200);
  m = await state();
  check(!m.locked && m.lidOpen, 'start screen: level 1 picked plays the prologue and hands over control');

  await open('#level1', PLAYING);

  // Prologue (the lid pops 0.85 s into the script: checked right after the scene starts)
  await page.waitForFunction(`${RT}.script.time > 0.05`);
  let s = await state();
  const scriptTime = await page.evaluate(`${RT}.script.time`);
  check(s.locked && !s.lidOpen, `prologue: controls locked, tank lid closed (script at ${scriptTime.toFixed(2)} s)`);
  await snap('00b-prologue');
  await page.waitForTimeout(1300);
  s = await state();
  check(!s.locked && s.lidOpen, 'prologue: lid open, control handed over');

  // Start tips (once per session): the ink tip, then the restart-button tip (ringed ↻); both freeze the game.
  const startTipState = () => page.evaluate(`({ open: ${SCENE}.chrome.tip.isOpen, paused: ${RT}.paused })`);
  await page.waitForFunction(`${SCENE}.chrome.tip.isOpen`, null, { timeout: 5000 });
  let st = await startTipState();
  check(st.open && st.paused, 'start tip 1 (ink): game frozen, bubble open');
  const inkRingOffset = await page.evaluate(`(() => {
    const c = ${SCENE}.chrome;
    const b = c.hud.inkBarCenter();
    const ring = c.tip.children[1];
    return Math.hypot(ring.position.x - b.x, ring.position.y - b.y);
  })()`);
  check(inkRingOffset < 1, `start tip 1: the ring sits on the ink bar (offset ${inkRingOffset.toFixed(1)} px)`);
  await snap('00c-ink-tip');
  await page.waitForTimeout(800);
  await page.mouse.click(210, 400);
  await page.waitForTimeout(500);
  st = await startTipState();
  check(st.open && st.paused, 'start tip 2 (restart button) opens right after the first is closed');
  const ringOffset = await page.evaluate(`(() => {
    const c = ${SCENE}.chrome;
    const b = c.restartButton.getGlobalPosition();
    const ring = c.tip.children[1];
    return Math.hypot(ring.position.x - b.x, ring.position.y - b.y);
  })()`);
  check(ringOffset < 1, `start tip 2: the ring sits on the restart button (offset ${ringOffset.toFixed(1)} px)`);
  await snap('00d-restart-tip');
  await page.waitForTimeout(800);
  await page.mouse.click(210, 400);
  await page.waitForTimeout(400);
  st = await startTipState();
  check(!st.open && !st.paused, 'start tips: closed, the game runs again');

  // First shots with real drags
  await shoot(0, 140);
  const highest = await minYDuring(900);
  s = await state();
  check(s.jumps === 1, 'a mouse drag fires the slingshot');
  check(highest < -130, `the first shot leaves the tank (highest y ${Math.round(highest)})`);
  await page.waitForTimeout(800);
  await shoot(60, 110);
  await page.waitForTimeout(900);
  check((await state()).jumps === 2, 'a second shot fires');
  await snap('01-first-shots');

  // Group-sensor tip: the game freezes, a bubble points at the sensor, a tap resumes
  await place(380, await rawY(-3100));
  await page.waitForTimeout(500);
  const tipState = () => page.evaluate(`({ open: ${SCENE}.chrome.tip.isOpen, paused: ${RT}.paused, y: ${RT}.player.body.position.y, clock: ${SCENE}.worldClock.time })`);
  let tipS = await tipState();
  check(tipS.open && tipS.paused, 'sensor tip: game frozen, bubble open');
  await snap('05-sensor-tip');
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
    await snap(`1${i}-section`);
  }

  // Machine hall: restart at the airlock checkpoint (airlock cycled, camera pulled back), then the
  // hall sensor shuts the arms and the suction down
  await page.evaluate(`${RT}.restartAtCheckpoint(${await cpIndex('cp-airlock')})`);
  await page.waitForTimeout(600);
  const hallState = () => page.evaluate(`(() => { const sc = ${SCENE}; const r = sc.runtime;
    return { zoom: sc.camera.zoomState.zoom, high: !r.doors.get('airlock-high').enabled, low: !r.doors.get('airlock-low').enabled,
      offline: r.isGroupOffline('hall'), armed: r.nets.filter((n) => n.def.group === 'hall' && n.armed).length }; })()`);
  let hall = await hallState();
  check(hall.zoom < 0.8 && hall.high && !hall.low, `airlock checkpoint: airlock cycled, camera pulled back (zoom ${hall.zoom.toFixed(2)})`);
  await place(225, await rawY(-8900));
  await page.waitForTimeout(700);
  await snap('18-machine-hall');
  await place(50, (await rawY(-9540)) - 16);
  await page.waitForTimeout(300);
  await shoot(-60, 120);
  await page.waitForTimeout(500);
  hall = await hallState();
  check(hall.offline && hall.armed === 0, 'a shot beside the hall sensor shuts every hall arm down');
  await snap('19-hall-sensor-tripped');
  // The hall operator behind the control-room glass slams the console, then spreads his arms.
  await page.waitForTimeout(1400);
  const operator = await page.evaluate(`(() => { const s = ${SCENE}.backdrop.scientists.get('hall-operator');
    return { moved: s.figure.x - s.baseX, arm: s.arm.rotation, fired: ${RT}.script.hasFired('hall-operator') }; })()`);
  check(operator.fired && operator.moved > 20 && Math.abs(operator.arm - 0.35) < 0.2, `hall operator scene played (moved ${operator.moved.toFixed(0)} px)`);
  await snap('19b-hall-operator');

  // Failure in the bulkhead chase → restart at checkpoint 2 (the last checkpoint)
  await page.keyboard.press('7');
  await page.waitForTimeout(300);
  s = await state();
  check(s.checkpoint === (await cpIndex('cp2-safe-pocket')) && s.shaftOpen && s.armed && s.chase === 'waiting', 'checkpoint 2: shaft open, the bulkheads wait below');
  const restartsBefore = s.restarts;
  await place(115, await rawY(-13476)); // a shaft ledge above the chase trigger; then stay still
  await page.waitForTimeout(400);
  s = await state();
  check(s.chase === 'running', 'the chase starts above its trigger');
  await snap('20-chase');
  let caught = false;
  for (let t = 0; t < 8000 && !caught; t += 100) {
    await page.waitForTimeout(100);
    caught = (await state()).failing;
  }
  check(caught, 'standing still, the player is caught by the bulkheads');
  // The failure screen (plan 03, O5) waits for "Try again".
  await page.waitForTimeout(1500);
  const screen = await page.evaluate(`(() => { const sc = ${SCENE}; const o = sc.failOverlay; const b = o.retryButton.getGlobalPosition(); return { open: o.visible, fits: o.title.width <= sc.viewWidth - 32, x: b.x, y: b.y, still: sc.runtime.isFailing }; })()`);
  check(screen.open && screen.fits && screen.still, 'failure screen open and readable, the game waits for the player');
  await snap('21-caught');
  await page.mouse.click(screen.x, screen.y);
  await page.waitForTimeout(500);
  s = await state();
  check(s.restarts > restartsBefore && s.checkpoint === (await cpIndex('cp2-safe-pocket')) && s.chase === 'waiting' && s.armed && s.station === 'LOCKDOWN',
    `restart at checkpoint 2 (y ${Math.round(s.y)}, station ${s.station}, chase ${s.chase})`);

  // Finale: into the valve from below
  await page.evaluate(`(() => { const r = ${RT}; const f = r.level.finish; r.player.respawn({ x: 225, y: f.y + f.h + 40 }); r.player.body.state = 'SWIMMING'; r.player.body.velocity.y = -300; })()`);
  await page.waitForTimeout(800);
  s = await state();
  check(s.finished && s.locked && s.station === 'PURGE', 'finale: valve reached, controls locked, PURGE');
  await snap('30-finale');
  // The trench outro (plan 03, L10) plays before the summary.
  await page.waitForTimeout(1600);
  await snap('31-outro');
  await page.waitForTimeout(2600);
  s = await state();
  check(s.overlay, 'summary overlay shown');
  await snap('31-summary');
  const progress = await page.evaluate(`JSON.parse(localStorage.getItem('ucieczka_z_glebin_progress:smoke') || 'null')`);
  check(progress?.levels?.['level1-laboratorium']?.completed === true && [...(progress.done ?? []), ...(progress.pending ?? [])].includes('level1-laboratorium'),
    'progress saved: level 1 completed (waiting for the server or confirmed)');

  // Replay from the summary
  await tap(`${SCENE}.overlay.replayButton`);
  await page.waitForTimeout(3000);
  check(await page.evaluate(`${SCENE}.rewardOverlay.visible`), 'first finish: the new skin is shown before leaving');
  await snap('32-reward');
  await tap(`${SCENE}.rewardOverlay.equipButton`);
  await page.waitForTimeout(300);
  s = await state();
  check(s.locked && !s.lidOpen && s.station === 'NOMINAL' && !s.finished, '"Replay" restarts the level with the prologue');

  // Level 2 is now open on the level select and starts from the menu.
  await open('', PLAYING);
  await page.waitForTimeout(800);
  await tap(`${SCENE}.startMenu.getChildByLabel('start-cta', true)`);
  await snap('40-level-select-unlocked');
  await page.click('[data-testid="level-tile-level2-row-oceaniczny"]');
  await page.waitForFunction(`${SCENE}.constructor.name === 'Level2Trench' && !document.getElementById('preloader')`, null, { timeout: 30000 });
  check(true, 'level select: level 2 is unlocked after level 1 and starts');
});
