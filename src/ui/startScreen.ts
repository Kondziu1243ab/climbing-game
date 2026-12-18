import type { Engine } from '../engine/Engine';
import { Level1Laboratorium } from '../levels/level1-laboratorium/Level1Laboratorium';
import { LEVEL1_TEXTURE_BAKES } from '../levels/level1-laboratorium/level1Preload';
import { nextFrame, type PreloadStep } from './Preloader';
import { PlaygroundScene } from './PlaygroundScene';

/**
 * The game's start screen: Level 1 with the start menu over its prologue (plan 03, O8).
 * "Main menu" from the level (pause, failure, summary) and the Playground's back lead here again.
 */
export function createStartScene(engine: Engine): Level1Laboratorium {
  const toMenu = () => openStartScreen(engine);
  return new Level1Laboratorium(engine, toMenu, 0, undefined, undefined, {
    playground: () => engine.setScene(new PlaygroundScene(engine, toMenu)),
  });
}

export function openStartScreen(engine: Engine): void {
  engine.setScene(createStartScene(engine));
}

/** Preloader step (O9): bakes the Level 1 textures one atlas per frame, so the bar moves. */
export function level1TexturesStep(engine: Engine): PreloadStep {
  return {
    label: 'loading_textures',
    weight: 4,
    run: async (progress) => {
      for (let i = 0; i < LEVEL1_TEXTURE_BAKES.length; i++) {
        LEVEL1_TEXTURE_BAKES[i](engine.textures);
        progress((i + 1) / LEVEL1_TEXTURE_BAKES.length);
        await nextFrame();
      }
    },
  };
}
