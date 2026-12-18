import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { createLevel, getLevel } from '../levels/registry';
import type { PreloadStep } from './Preloader';
import { PlaygroundScene } from '../devtools/PlaygroundScene';

/**
 * The game's start screen: Level 1 with the start menu over its prologue (plan 03, O8).
 * "Main menu" from the level (pause, failure, summary) and the Playground's back lead here again.
 */
export function createStartScene(engine: Engine): Scene {
  const toMenu = () => openStartScreen(engine);
  return createLevel(engine, 'level1-laboratorium', {
    onBack: toMenu,
    startMenu: { playground: () => engine.setScene(new PlaygroundScene(engine, toMenu)) },
  });
}

export function openStartScreen(engine: Engine): void {
  engine.setScene(createStartScene(engine));
}

/** Preloader step (O9): bakes the Level 1 textures one atlas per frame, so the bar moves. */
export function level1TexturesStep(engine: Engine): PreloadStep {
  return getLevel('level1-laboratorium').preload!(engine);
}
