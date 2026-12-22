import './style.css';
import './anim/gsapSetup';
import { installBackButton } from './app/backButton';
import { nextQuality } from './art/quality';
import { DEBUG_TOOLS } from './devtools/flags';
import { Engine } from './engine/Engine';
import { openPlayground } from './devtools/open';
import type { Scene } from './engine/Scene';
import { loadUiFonts } from './app/fontLoader';
import { preloadDrawnAssets } from './art/drawnAssets';
import { Preloader, nextFrame, type PreloadStep } from './app/Preloader';
import { resolveRoute } from './app/routes';
import { level1TexturesStep, openStartScreen } from './app/startScreen';
import { applySavedSkin } from './save/skins';

(async () => {
  const mount = document.getElementById('app');
  if (!mount) {
    throw new Error('Missing #app mount element');
  }

  // The loading screen shows at once (plan 03, O9); fonts come first, so every text uses them.
  const preloader = new Preloader();
  const engine = new Engine();
  await engine.init(mount);
  installBackButton(() => engine.handleBackButton());
  // Debug builds (dev and `perf`) expose the engine and the performance monitor for the browser
  // smoke and perf scripts and for console debugging; `F` toggles the performance overlay.
  if (DEBUG_TOOLS) {
    Object.assign(window, { __engine: engine, __perf: engine.perf, __preloader: preloader });
    // Phones have no keyboard: `?perf` in the address shows the overlay from the start.
    if (new URLSearchParams(window.location.search).has('perf')) engine.perf.setVisible(true);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'f') engine.perf.setVisible(!engine.perf.visible);
      // Q switches the graphics quality (high / low), shown in the performance overlay.
      if (key === 'q') engine.setQuality(nextQuality(engine.getQuality()));
    });
  }

  applySavedSkin();
  const toMenu = () => openStartScreen(engine);
  const toPlayground = () => openPlayground(engine, toMenu);

  const route = resolveRoute(window.location.hash, engine, toPlayground);

  let scene: Scene | null = null;
  const steps: PreloadStep[] = [{ label: 'loading_fonts', weight: 1, run: async (progress) => void (await loadUiFonts(progress)) }];
  // Hand-drawn replacements (assets/drawn) load on every route, the Studio included; the bakes that
  // follow pick them up. A drawing that fails to load keeps its code version.
  steps.push({ label: 'loading_textures', weight: 1, run: () => preloadDrawnAssets() });
  if (route.isLevel) steps.push(level1TexturesStep(engine));
  steps.push({ label: 'loading_level', weight: 1, run: async () => void (scene = await route.make()) });
  await preloader.run(steps);
  engine.setScene(scene!);
  await nextFrame();
  await preloader.hide();
})();
