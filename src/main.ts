import './style.css';
import './anim/gsapSetup';
import { nextQuality } from './art/quality';
import { DEBUG_TOOLS } from './devtools/flags';
import { Engine } from './engine/Engine';
import { LEVELS, createLevel, getLevel } from './levels/registry';
import { ArtGalleryScene, GALLERY_TABS, type GalleryTab } from './devtools/ArtGalleryScene';
import { PlaytestScene } from './devtools/PlaytestScene';
import { SandboxScene } from './devtools/SandboxScene';
import { PlaygroundScene } from './devtools/PlaygroundScene';
import type { Scene } from './engine/Scene';
import { loadUiFonts } from './app/fontLoader';
import { Preloader, nextFrame, type PreloadStep } from './app/Preloader';
import { createStartScene, level1TexturesStep, openStartScreen } from './app/startScreen';

(async () => {
  const mount = document.getElementById('app');
  if (!mount) {
    throw new Error('Missing #app mount element');
  }

  // The loading screen shows at once (plan 03, O9); fonts come first, so every text uses them.
  const preloader = new Preloader();
  const engine = new Engine();
  await engine.init(mount);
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
      // Q cycles the graphics quality (auto → high → low), shown in the performance overlay.
      if (key === 'q') engine.setQuality(nextQuality(engine.getQuality()));
    });
  }

  const toMenu = () => openStartScreen(engine);
  const toPlayground = () => engine.setScene(new PlaygroundScene(engine, toMenu));

  // Dev shortcuts: `#sandbox` opens the physics sandbox, `#lab-sandbox` the Level 1 polygon, `#level1` (or `#level1-s3`) Level 1,
  // `#art-gallery` the art gallery, `#tests` the playtest checklist. Without one: the start screen.
  const hash = window.location.hash;
  const gallery = /^#art-gallery(?:-([a-z]+))?$/.exec(hash);
  const level1 = /^#level1(?:-s([1-6]))?$/.exec(hash);
  const tests = /^#tests(?:-(level\d+))?$/.exec(hash);
  const findLevelId = (slug: string) => LEVELS.find((level) => level.metadata.id.startsWith(slug))?.metadata.id;
  const isLevel = !gallery && !tests && !['#sandbox', '#lab-sandbox'].includes(hash);
  const makeScene = (): Scene => {
    if (hash === '#sandbox') return new SandboxScene(engine, toPlayground);
    if (tests) return new PlaytestScene(engine, toPlayground, { level: tests[1] ? findLevelId(tests[1]) : undefined });
    if (hash === '#lab-sandbox') return getLevel('level1-laboratorium').polygon!(engine, toPlayground);
    if (gallery) {
      const tab = GALLERY_TABS.find((id) => id === gallery[1]) as GalleryTab | undefined;
      return new ArtGalleryScene(engine, toPlayground, tab);
    }
    if (level1) return createLevel(engine, 'level1-laboratorium', { onBack: toPlayground, startSection: level1[1] ? Number(level1[1]) - 1 : 0 });
    return createStartScene(engine);
  };

  let scene: Scene | null = null;
  const steps: PreloadStep[] = [{ label: 'loading_fonts', weight: 1, run: async (progress) => void (await loadUiFonts(progress)) }];
  if (isLevel) steps.push(level1TexturesStep(engine));
  steps.push({ label: 'loading_level', weight: 1, run: () => void (scene = makeScene()) });
  await preloader.run(steps);
  engine.setScene(scene!);
  await nextFrame();
  await preloader.hide();
})();
