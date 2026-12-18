import type { Engine } from '../engine/Engine';
import { Level1Laboratorium } from '../levels/level1-laboratorium/Level1Laboratorium';
import { PlaygroundScene } from './PlaygroundScene';

/**
 * Opens the game's start screen: Level 1 with the start menu over its prologue (plan 03, O8).
 * "Main menu" from the level (pause, failure, summary) and the Playground's back lead here again.
 */
export function openStartScreen(engine: Engine): void {
  const toMenu = () => openStartScreen(engine);
  engine.setScene(
    new Level1Laboratorium(engine, toMenu, 0, undefined, undefined, {
      playground: () => engine.setScene(new PlaygroundScene(engine, toMenu)),
    }),
  );
}
