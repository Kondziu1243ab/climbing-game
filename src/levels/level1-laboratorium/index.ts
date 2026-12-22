import { Level1Laboratorium } from './Level1Laboratorium';
import { LEVEL1 } from './data/level1Script';
import { LEVEL1_TEXTURE_BAKES } from './preload';
import { bakeStep } from '../preloadStep';
import type { LevelModule } from '../types';

/** Level 1 as the registry sees it. */
export const LEVEL1_MODULE: LevelModule = {
  metadata: Level1Laboratorium.metadata,
  available: true,
  sectionCount: LEVEL1.sections.length,
  create: (engine, launch) => new Level1Laboratorium(engine, launch),
  preload: (engine) => bakeStep(engine, LEVEL1_TEXTURE_BAKES, 4),
};
