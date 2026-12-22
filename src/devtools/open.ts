import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import type { StudioTabId } from './studio/StudioScene';

/**
 * Entry points of the dev tools. The tools are loaded on demand (dynamic `import()`), so the game's
 * main chunk does not carry the Playground, the test list and the studio.
 */

export function openPlayground(engine: Engine, onBack: () => void): void {
  void import('./PlaygroundScene').then(({ PlaygroundScene }) => engine.setScene(new PlaygroundScene(engine, onBack)));
}

export async function createPlaytests(engine: Engine, onBack: () => void, nav: { level?: import('../levels/types').LevelId } = {}): Promise<Scene> {
  const { PlaytestScene } = await import('./PlaytestScene');
  return new PlaytestScene(engine, onBack, nav);
}

export async function createStudio(engine: Engine, onBack: () => void, tab?: StudioTabId): Promise<Scene> {
  const { StudioScene } = await import('./studio/StudioScene');
  return new StudioScene(engine, onBack, tab);
}

/** Tab ids of the studio, for the `#studio-<tab>` hash (no need to load the studio to parse it). */
export const STUDIO_TAB_IDS: readonly StudioTabId[] = ['assets', 'animations', 'hero', 'palette'];
