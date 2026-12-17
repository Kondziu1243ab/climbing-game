import './style.css';
import { Engine } from './engine/Engine';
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

  // Dev shortcut: open the physics sandbox directly with `#sandbox` in the URL.
  if (window.location.hash === '#sandbox') {
    const toMenu = () => engine.setScene(new StartScreenScene(engine));
    engine.setScene(new PhysicsSandboxScene(engine, () => engine.setScene(new PlaygroundScene(engine, toMenu))));
    return;
  }

  engine.setScene(new StartScreenScene(engine));
})();
