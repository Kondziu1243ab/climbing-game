/**
 * Shared setup of the browser smoke tests: a Vite dev server, headless Chromium, a saved player and
 * fixed quality, a stubbed ranking backend, the ✓ / ✗ list and the exit code.
 *
 * Screenshots only with `--shots` (they go to `smoke-output/`): a reader (or an agent) should not
 * look at pictures it did not ask for. The game exposes its engine as `window.__engine` in dev builds.
 * Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`).
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const OUT = 'smoke-output';
const SHOTS = process.argv.includes('--shots');

/** The scene on screen and its simulation, as seen from page scripts. */
export const SCENE = 'window.__engine.currentScene';
export const RT = `${SCENE}.runtime`;

/** Playwright's Chromium, or a clear message and exit when it is missing. */
export function loadChromium() {
  try {
    return createRequire(import.meta.url)('playwright').chromium;
  } catch {
    console.error('Playwright is missing: npm i -D playwright && npx playwright install chromium');
    process.exit(1);
  }
}

/** Fixed quality and a saved player name (the first launch asks for one). */
export const seedStorage = (target) =>
  target.addInitScript(() => {
    try {
      window.localStorage.setItem('ucieczka_z_glebin_quality', 'high');
      window.localStorage.setItem('ucieczka_z_glebin_nick', 'Smoke');
    } catch {
      // about:blank has no storage
    }
  });

/** Runs one smoke test: `body` gets the page and the helpers below; exits with code 1 on a failed check or a console error. */
export async function runSmoke(body) {
  const chromium = loadChromium();
  if (SHOTS) mkdirSync(OUT, { recursive: true });
  const failures = [];
  const errors = [];
  const check = (ok, message) => {
    console.log(`${ok ? '✓' : '✗'} ${message}`);
    if (!ok) failures.push(message);
  };

  const server = await createServer({ server: { port: 0, strictPort: false }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 420, height: 820 } });
  await seedStorage(page);
  // The ranking backend is not called from tests: the summary gets an empty ranking.
  // Finished levels are remembered, as the server does: what opens next follows from them.
  const finished = new Set();
  await page.route('**/rest/v1/rpc/**', (route) => {
    const request = route.request();
    if (request.url().endsWith('/complete_level')) finished.add(request.postDataJSON().p_level);
    const rows = request.url().endsWith('/get_completions') ? [...finished].map((level) => ({ level })) : [];
    route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(rows) });
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  const kit = {
    page,
    errors,
    check,
    /** Saves a screenshot (with `--shots`). */
    snap: async (name) => {
      if (SHOTS) await page.screenshot({ path: `${OUT}/${name}.png` });
    },
    /** Opens the game at a hash in a fresh page and waits until `ready` holds and the loading screen is gone. */
    open: async (hash = '', ready = `window.__engine && ${SCENE}`) => {
      await page.goto('about:blank');
      await page.goto(`${url}${hash}`);
      await page.waitForFunction(ready);
      await page.waitForFunction("!document.getElementById('preloader')", null, { timeout: 15000 });
    },
    /** Slingshot aim (default): drags away from where the hero should go and releases. */
    shoot: async (dx, dy) => {
      await page.mouse.move(210, 500);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) await page.mouse.move(210 + (dx * i) / 8, 500 + (dy * i) / 8);
      await page.mouse.up();
    },
    /** Taps a display object of the scene, given as an expression. */
    tap: async (expr) => {
      const p = await page.evaluate(`(() => { const p = ${expr}.getGlobalPosition(); return { x: p.x, y: p.y }; })()`);
      await page.mouse.click(p.x, p.y);
    },
  };

  try {
    await body(kit);
  } catch (e) {
    failures.push(String(e));
    console.error(e);
  } finally {
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
    await browser.close();
    await server.close();
  }
  console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nAll checks passed.');
  process.exit(failures.length ? 1 : 0);
}

/** `page.waitForFunction` condition: a gameplay scene is running. */
export const PLAYING = `window.__engine && ${SCENE} && ${RT}`;
