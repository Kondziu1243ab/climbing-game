/**
 * Draws the app icons and the link preview into `public/`: `node scripts/make-icons.mjs`.
 * Needs Playwright with Chromium, like the smoke tests.
 */
import { writeFileSync } from 'node:fs';
import { PLAYING, runSmoke } from './smoke/kit.mjs';

await runSmoke(async ({ page, check, open }) => {
  await open('#level1', PLAYING);
  const files = await page.evaluate(async () => {
    const { renderIcons } = await import('/scripts/icons/render.ts');
    return renderIcons(window.__engine);
  });
  for (const [name, url] of Object.entries(files)) {
    writeFileSync(`public/${name}`, Buffer.from(url.split(',')[1], 'base64'));
    check(true, `public/${name}`);
  }
});
