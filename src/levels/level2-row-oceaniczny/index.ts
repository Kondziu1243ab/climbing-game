import { Level2Trench } from './Level2Trench';
import { LEVEL2 } from './data/level2Script';
import { LEVEL2_TEXTURE_BAKES } from './preload';
import { bakeStep } from '../preloadStep';
import type { LevelModule } from '../types';

/** Level 2 as the registry sees it. */
export const LEVEL2_MODULE: LevelModule = {
  metadata: Level2Trench.metadata,
  available: true,
  sectionCount: LEVEL2.sections.length,
  preload: (engine) => bakeStep(engine, LEVEL2_TEXTURE_BAKES, 2),
  create: (engine, launch) => new Level2Trench(engine, launch),
};
