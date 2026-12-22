import type { LevelModule } from '../types';
import { LEVEL3 } from './data/level3Script';
import { Level3Reef } from './Level3Reef';
import { bakeStep } from '../preloadStep';
import { LEVEL3_TEXTURE_BAKES } from './preload';

/** Level 3: the coral reef. */
export const LEVEL3_MODULE: LevelModule = {
  metadata: Level3Reef.metadata,
  available: true,
  sectionCount: LEVEL3.sections.length,
  preload: (engine) => bakeStep(engine, LEVEL3_TEXTURE_BAKES, 1),
  create: (engine, launch) => new Level3Reef(engine, launch),
};
