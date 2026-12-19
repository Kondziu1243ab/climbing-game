import { Level2Trench } from './Level2Trench';
import { LEVEL2 } from './data/level2Script';
import { LEVEL2_PLAYTESTS } from './playtests';
import type { LevelModule } from '../types';

/** Level 2 as the tools see it (registry, Playground, test list). */
export const LEVEL2_MODULE: LevelModule = {
  metadata: Level2Trench.metadata,
  available: true,
  sectionCount: LEVEL2.sections.length,
  playtests: LEVEL2_PLAYTESTS,
  create: (engine, launch) => new Level2Trench(engine, launch),
};
