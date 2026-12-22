/**
 * Browser smoke test of Level 3: `npm run smoke:level3`.
 *
 * Opens the level (still hidden from players) at every checkpoint in its target art and shoots once,
 * switches the graphics and the darkness, and opens the mechanics polygon. Setup: `kit.mjs`.
 */
import { PLAYING, RT, runSmoke, SCENE } from './kit.mjs';

await runSmoke(async ({ page, check, snap, open }) => {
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

  await open('#reef-sandbox', `window.__engine?.currentScene?.runtime`);
  await page.waitForTimeout(1500);
  check(await page.evaluate(`!!${RT}.reef`), 'the mechanics polygon opens');
  await snap('l3-polygon');
});
