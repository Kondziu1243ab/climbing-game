import './style.css';
import { Engine } from './engine/Engine';
import type { HeroAnimationState } from './hero';
import { LEVEL_ORDER } from './levels/LevelManager';
import type { LevelId } from './levels/types';
import { HeroPlaygroundScene, type PlaygroundTab } from './ui/HeroPlaygroundScene';
import { StartScreenScene } from './ui/StartScreenScene';

const VALID_TABS: readonly PlaygroundTab[] = ['hero', 'physics', 'levels'];
const VALID_STATES: readonly HeroAnimationState[] = [
  'IDLE_TANK',
  'ATTACHED',
  'AIMING',
  'SWIMMING',
  'HURT_KNOCKBACK',
  'TRAPPED_IN_NET',
  'FINALE',
];

function isValidLevelId(value: string | null): value is LevelId {
  return value !== null && LEVEL_ORDER.some((level) => level.id === value);
}

(async () => {
  const mount = document.getElementById('app');
  if (!mount) {
    throw new Error('Missing #app mount element');
  }

  const engine = new Engine();
  await engine.init(mount);

  window.addEventListener('abyss:navigate', (event: Event) => {
    const detail = (event as CustomEvent<{ scene?: string; tab?: PlaygroundTab }>).detail;
    if (!detail) return;
    if (detail.scene === 'playground') {
      engine.setScene(new HeroPlaygroundScene(engine, { tab: detail.tab }));
    } else if (detail.scene === 'start') {
      engine.setScene(new StartScreenScene(engine));
    }
  });

  const params = new URLSearchParams(window.location.search);
  const sceneParam = params.get('scene');
  const levelParam = params.get('level');

  if (sceneParam === 'playground') {
    const rawTab = params.get('tab');
    const rawState = params.get('state');
    const tab = VALID_TABS.includes(rawTab as PlaygroundTab)
      ? (rawTab as PlaygroundTab)
      : undefined;
    const state = VALID_STATES.includes(rawState as HeroAnimationState)
      ? (rawState as HeroAnimationState)
      : undefined;
    const dark = params.get('dark') === '1';
    const zoom = params.get('zoom') === '2' ? 2 : 1;

    engine.setScene(new HeroPlaygroundScene(engine, { tab, state, dark, zoom }));
    return;
  }

  if (isValidLevelId(levelParam)) {
    const rawAlt = params.get('alt');
    const rawSection = params.get('section');
    const parsedAlt = rawAlt !== null ? Number(rawAlt) : NaN;
    const parsedSection = rawSection !== null ? Number(rawSection) : NaN;
    const startAltitudePx = Number.isFinite(parsedAlt) ? parsedAlt : undefined;
    const section = Number.isFinite(parsedSection) ? parsedSection : undefined;

    engine.setScene(
      engine.levels.createLevelScene(levelParam, engine, {
        startAltitudePx,
        section,
        skipPrologue: startAltitudePx !== undefined || section !== undefined,
      }),
    );
    return;
  }

  engine.setScene(new StartScreenScene(engine));
})();
