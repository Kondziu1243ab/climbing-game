import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { LEVEL1_MODULE } from './level1-laboratorium';
import { LEVEL2_MODULE } from './level2-row-oceaniczny';
import { LEVEL3_MODULE } from './level3-rafa';
import type { LevelId, LevelLaunch, LevelModule } from './types';

/** Every level of the climb, in play order (its depths: `stageDepths`). Add a new level here. */
export const LEVELS: readonly LevelModule[] = [LEVEL1_MODULE, LEVEL2_MODULE, LEVEL3_MODULE];

export function getLevel(id: LevelId): LevelModule {
  const found = LEVELS.find((level) => level.metadata.id === id);
  if (!found) throw new Error(`Unknown level id: ${id}`);
  return found;
}

/** Opens a level; "Next" on its summary leads to the next level of the order (after the last one: back to the menu). */
export function createLevel(engine: Engine, id: LevelId, launch: LevelLaunch): Scene {
  const index = LEVELS.findIndex((level) => level.metadata.id === id);
  const next = LEVELS[index + 1];
  const onNext = launch.onNext ?? (next ? () => engine.setScene(createLevel(engine, next.metadata.id, { onBack: launch.onBack })) : launch.onBack);
  return getLevel(id).create(engine, { ...launch, onNext });
}
