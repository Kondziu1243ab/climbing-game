import './style.css';
import './anim/gsapSetup';
import { nextQuality } from './art/quality';
import { DEBUG_TOOLS } from './debug/flags';
import { Engine } from './engine/Engine';
import { Level1Laboratorium } from './levels/level1-laboratorium/Level1Laboratorium';
import { ArtGalleryScene, GALLERY_TABS, type GalleryTab } from './ui/ArtGalleryScene';
import { BugTestScene } from './ui/BugTestScene';
import { PhysicsSandboxScene } from './ui/PhysicsSandboxScene';
import { PlaygroundScene } from './ui/PlaygroundScene';
import { StartScreenScene } from './ui/StartScreenScene';

(async () => {
  const mount = document.getElementById('app');
  if (!mount) {
    throw new Error('Missing #app mount element');
  }

  const engine = new Engine();
  await engine.init(mount);
  // Debug builds (dev and `perf`) expose the engine and the performance monitor for the browser
  // smoke and perf scripts and for console debugging; `F` toggles the performance overlay.
  if (DEBUG_TOOLS) {
    Object.assign(window, { __engine: engine, __perf: engine.perf });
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

  const toMenu = () => engine.setScene(new StartScreenScene(engine));
  const toPlayground = () => engine.setScene(new PlaygroundScene(engine, toMenu));

  // Dev shortcuts: `#sandbox` opens the physics sandbox, `#lab-sandbox` the Level 1 polygon, `#level1` (or `#level1-s3`) Level 1,
  // `#art-gallery` the art gallery, `#tests` the playtest checklist.
  const hash = window.location.hash;
  if (hash === '#sandbox') {
    engine.setScene(new PhysicsSandboxScene(engine, toPlayground));
    return;
  }
  if (hash === '#tests') {
    engine.setScene(new BugTestScene(engine, toPlayground));
    return;
  }
  if (hash === '#lab-sandbox') {
    engine.setScene(new PhysicsSandboxScene(engine, toPlayground, 'lab'));
    return;
  }
  // `#art-gallery` opens the art gallery, `#art-gallery-<tab>` one of its tabs.
  const gallery = /^#art-gallery(?:-([a-z]+))?$/.exec(hash);
  if (gallery) {
    const tab = GALLERY_TABS.find((id) => id === gallery[1]) as GalleryTab | undefined;
    engine.setScene(new ArtGalleryScene(engine, toPlayground, tab));
    return;
  }
  const level1 = /^#level1(?:-s([1-6]))?$/.exec(hash);
  if (level1) {
    engine.setScene(new Level1Laboratorium(engine, toPlayground, level1[1] ? Number(level1[1]) - 1 : 0));
    return;
  }

  engine.setScene(new StartScreenScene(engine));
})();
