import './style.css';
import { Engine } from './engine/Engine';
import { Level1Laboratorium } from './levels/level1-laboratorium/Level1Laboratorium';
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
  // Dev builds expose the engine for browser smoke tests and console debugging.
  if (import.meta.env.DEV) (window as unknown as { __engine: Engine }).__engine = engine;

  const toMenu = () => engine.setScene(new StartScreenScene(engine));
  const toPlayground = () => engine.setScene(new PlaygroundScene(engine, toMenu));

  // Dev shortcuts: `#sandbox` opens the physics sandbox, `#lab-sandbox` the Level 1 polygon, `#level1` (or `#level1-s3`) Level 1.
  const hash = window.location.hash;
  if (hash === '#sandbox') {
    engine.setScene(new PhysicsSandboxScene(engine, toPlayground));
    return;
  }
  if (hash === '#lab-sandbox') {
    engine.setScene(new PhysicsSandboxScene(engine, toPlayground, 'lab'));
    return;
  }
  const level1 = /^#level1(?:-s([1-5]))?$/.exec(hash);
  if (level1) {
    engine.setScene(new Level1Laboratorium(engine, toPlayground, level1[1] ? Number(level1[1]) - 1 : 0));
    return;
  }

  engine.setScene(new StartScreenScene(engine));
})();
