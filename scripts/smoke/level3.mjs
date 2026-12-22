/**
 * Browser smoke test of Level 3: `npm run smoke:level3`.
 *
 * Opens the level at every checkpoint in its target art and shoots once,
 * switches the graphics, and plays the end of the game. Setup: `kit.mjs`.
 */
import { PLAYING, RT, runSmoke, SCENE } from './kit.mjs';

await runSmoke(async ({ page, check, snap, open, tap }) => {
  const checkpoints = 12;
  for (let cp = 0; cp < checkpoints; cp++) {
    await open(cp ? `#level3-cp${cp}` : '#level3', PLAYING);
    await page.waitForTimeout(900);
    for (let t = 0; t < 40 && (await page.evaluate(`${SCENE}.chrome.tip.isOpen || ${RT}.controlsLocked`)); t++) {
      await page.evaluate(`${SCENE}.chrome.dismissTipForRestart()`);
      await page.waitForTimeout(250);
    }
    const before = await page.evaluate(`({ cp: ${RT}.checkpoints.index, jumps: ${RT}.player.stats.jumps })`);
    await page.evaluate(`(() => { const n = ${RT}.player.body.surfaceNormal; ${RT}.queueRelease({ x: n.x * 120, y: n.y * 120 }); })()`);
    await page.waitForTimeout(300);
    const jumps = await page.evaluate(`${RT}.player.stats.jumps`);
    check(before.cp === cp && jumps === before.jumps + 1, `checkpoint ${cp}: opens and a shot leaves the ledge`);
    await snap(`l3-cp${cp}`);
    // A tip the shot ran into would swallow the key.
    await page.evaluate(`${SCENE}.chrome.dismissTipForRestart()`);
    await page.keyboard.press('v');
    await page.waitForTimeout(200);
    check((await page.evaluate(`${SCENE}.views.mode`)) === 'greybox', `checkpoint ${cp}: Basic look switches on`);
    await page.keyboard.press('v');
  }

  // The end of the game: past the open roof the great stream takes the hero home.
  await open('#level3-cp11', PLAYING);
  const quiet = async (until) => {
    for (let t = 0; t < 40 && !(await page.evaluate(until)); t++) {
      await page.evaluate(`${SCENE}.chrome.dismissTipForRestart()`);
      await page.waitForTimeout(100);
    }
  };
  await quiet(`!${SCENE}.chrome.tip.isOpen && !${RT}.controlsLocked`);
  await page.evaluate(`(() => {
    const r = ${RT};
    r.player.godMode = true;
    r.applyScript({ type: 'darkness', to: 0, duration: 0.3 }, false);
    Object.assign(r.player.body, { position: { x: 225, y: -19650 }, velocity: { x: 0, y: -650 }, state: 'SWIMMING' });
  })()`);
  await quiet(`${RT}.controlsLocked`);
  await page.waitForFunction(`${SCENE}.overlay.visible`, null, { timeout: 15000 });
  check(await page.evaluate(`${SCENE}.scenery.home.front.visible && ${RT}.player.body.state === 'ATTACHED'`), 'the end: the hero sits on the crown of the reef');
  await page.waitForTimeout(3000);
  await snap('l3-home');
  await tap(`${SCENE}.overlay.nextButton`);
  await page.waitForTimeout(600);
  // A first finish shows the new skin before the menu.
  check(await page.evaluate(`${SCENE}.rewardOverlay.visible`), 'the end: the reef skin is handed out');
});
