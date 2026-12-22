import { LabPolygonScene } from './polygon/LabPolygonScene';
import { Level1Laboratorium } from './Level1Laboratorium';
import { LEVEL1 } from './data/level1Script';
import { LEVEL1_PLAYTESTS } from './playtests';
import { LEVEL1_STUDIO } from './studio';
import { LEVEL1_TEXTURE_BAKES } from './preload';
import { bakeStep } from '../preloadStep';
import type { LevelModule } from '../types';

/** Level 1 as the tools see it (registry, Playground, test list, studio). */
export const LEVEL1_MODULE: LevelModule = {
  metadata: Level1Laboratorium.metadata,
  available: true,
  sectionCount: LEVEL1.sections.length,
  playtests: LEVEL1_PLAYTESTS,
  studio: LEVEL1_STUDIO,
  create: (engine, launch) => new Level1Laboratorium(engine, launch),
  preload: (engine) => bakeStep(engine, LEVEL1_TEXTURE_BAKES, 4),
  polygon: (engine, onBack) => new LabPolygonScene(engine, onBack),
};
