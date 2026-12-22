import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import type { LevelId } from '../levels/types';
import { createLevel, getLevel } from '../levels/registry';
import { nextFrame, Preloader, type PreloadStep } from './Preloader';
import { openPlayground } from '../devtools/open';

/**
 * The game's start screen: Level 1 with the start menu over its prologue (plan 03, O8).
 * "Main menu" from the level (pause, failure, summary) and the Playground's back lead here again.
 */
export function createStartScene(engine: Engine): Scene {
  const toMenu = () => openStartScreen(engine);
  return createLevel(engine, 'level1-laboratorium', {
    onBack: toMenu,
    startMenu: {
      playground: () => openPlayground(engine, toMenu),
      playLevel: (id) => void playLevel(engine, id, toMenu),
    },
  });
}

export function openStartScreen(engine: Engine): void {
  engine.setScene(createStartScene(engine));
}

/** A level picked in the menu: the loading screen covers the texture bake, then the level opens. */
async function playLevel(engine: Engine, id: LevelId, onBack: () => void): Promise<void> {
  const loader = new Preloader();
  const step = getLevel(id).preload?.(engine);
  await nextFrame();
  if (step) await loader.run([step]);
  engine.setScene(createLevel(engine, id, { onBack }));
  await nextFrame();
  await loader.hide();
}

/** Preloader step (O9): bakes the Level 1 textures one atlas per frame, so the bar moves. */
export function level1TexturesStep(engine: Engine): PreloadStep {
  return getLevel('level1-laboratorium').preload!(engine);
}
