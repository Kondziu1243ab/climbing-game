import { Level2Trench } from './Level2Trench';
import { LEVEL2 } from './data/level2Script';
import { LEVEL2_PLAYTESTS } from './playtests';
import { LEVEL2_TEXTURE_BAKES } from './preload';
import { LEVEL2_STUDIO } from './studio';
import { bakeStep } from '../preloadStep';
import type { LevelModule } from '../types';

/** Level 2 as the tools see it (registry, Playground, test list). */
export const LEVEL2_MODULE: LevelModule = {
  metadata: Level2Trench.metadata,
  available: true,
  sectionCount: LEVEL2.sections.length,
  playtests: LEVEL2_PLAYTESTS,
  studio: LEVEL2_STUDIO,
  preload: (engine) => bakeStep(engine, LEVEL2_TEXTURE_BAKES, 2),
  create: (engine, launch) => new Level2Trench(engine, launch),
};
