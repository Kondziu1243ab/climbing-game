/**
 * Browser smoke test of Level 2: `npm run smoke:level2`.
 *
 * Opens the level at every checkpoint (in its target art) and shoots once, switches the darkness and
 * the graphics, checks that every text follows the language changed on the start screen, and plays the
 * failure screen and the summary. Setup and options: `kit.mjs`.
 */
import { PLAYING, RT, runSmoke, SCENE } from './kit.mjs';

await runSmoke(async ({ page, check, snap, open, shoot, tap }) => {
  const checkpoints = 11;
  const tips = () => page.evaluate(`${SCENE}.chrome.dismissTipForRestart()`);

  for (let cp = 0; cp < checkpoints; cp++) {
    await open(cp ? `#level2-cp${cp}` : '#level2', PLAYING);
    // Every place can be entered: scripted moments and tips may hold the controls for a while.
    await page.waitForTimeout(900);
    for (let t = 0; t < 40 && (await page.evaluate(`${SCENE}.chrome.tip.isOpen || ${RT}.controlsLocked`)); t++) {
      await tips();
      await page.waitForTimeout(250);
    }
    const info = await page.evaluate(`({ checkpoint: ${RT}.checkpoints.index, id: ${RT}.level.checkpoints[${cp}].id, count: ${RT}.level.checkpoints.length })`);
    if (cp === 0) check(info.count === checkpoints, `${info.count} checkpoints in the level`);
    const before = await page.evaluate(`${RT}.player.stats.jumps`);
    // Away from the surface the hero holds, whatever way the world lies there.
    await page.evaluate(`(() => { const n = ${RT}.player.body.surfaceNormal; ${RT}.queueRelease({ x: n.x * 120, y: n.y * 120 }); })()`);
    await page.waitForTimeout(300);
    const jumps = await page.evaluate(`${RT}.player.stats.jumps`);
    check(info.checkpoint === cp && jumps === before + 1, `checkpoint ${cp} (${info.id}): opens and a shot leaves the ledge`);
    await snap(`l2-cp${cp}`);
  }

  // Darkness (L) and graphics (V) keys.
  const toggles = async (key, expr, what) => {
    const before = await page.evaluate(expr);
    await page.keyboard.press(key);
    await page.waitForTimeout(200);
    const after = await page.evaluate(expr);
    check(before !== after, `key ${key.toUpperCase()} switches ${what}`);
    await page.keyboard.press(key);
  };
  await toggles('l', `${RT}.trench.darknessOff`, 'the darkness');
  await toggles('v', `${SCENE}.views.mode`, 'the graphics');

  // Language changed on the start screen: every text of the running game follows it.
  await open('', PLAYING);
  await page.waitForTimeout(800);
  const texts = () =>
    page.evaluate(`(() => { const c = ${SCENE}.chrome; return [c.hud.depthLabel.text, c.hud.sectionText.text]; })()`);
  const start = await texts();
  await page.evaluate("import('/src/i18n/index.ts').then((m) => m.toggleLanguage())");
  const other = await texts();
  check(other.every((text, i) => text && text !== start[i]), `language switch: ${start.join(' / ')} → ${other.join(' / ')}`);
  await tap(`${SCENE}.startMenu.getChildByLabel('start-cta', true)`);
  await page.click('[data-testid="level-tile-level1-laboratorium"]');
  await page.waitForTimeout(2200);
  check((await texts()).join() === other.join(), 'the new language stays after "Start"');

  // Failure screen and summary.
  await open('#level2-cp5', PLAYING);
  await page.waitForTimeout(900);
  await tips();
  await page.evaluate(`${RT}.fail('collapsed')`);
  await page.waitForTimeout(2500);
  check(await page.evaluate(`${SCENE}.failOverlay.visible`), 'failure screen opens');
  await snap('l2-fail');
  await tap(`${SCENE}.failOverlay.retryButton`);
  await page.waitForTimeout(600);
  check(await page.evaluate(`!${SCENE}.failOverlay.visible && !${RT}.isFailing && ${RT}.checkpoints.index === 5`), '"Try again" goes back to the checkpoint');
  // The script completes the level at the end of the rescue ride; the smoke skips the ride.
  await page.evaluate(`${SCENE}.onComplete()`);
  await page.waitForFunction(`${SCENE}.overlay.visible`, null, { timeout: 15000 });
  check(true, 'the end of the level shows the summary');
  await snap('l2-summary');
});
