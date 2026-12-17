import './style.css';
import { Engine } from './engine/Engine';
import { StartScreenScene } from './ui/StartScreenScene';

(async () => {
  const mount = document.getElementById('app');
  if (!mount) {
    throw new Error('Missing #app mount element');
  }

  const engine = new Engine();
  await engine.init(mount);
  engine.setScene(new StartScreenScene(engine));
})();
