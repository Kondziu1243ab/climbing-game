import type { LevelModule } from '../types';
import { LEVEL3 } from './data/level3Script';
import { Level3Reef } from './Level3Reef';
import { LEVEL3_PLAYTESTS } from './playtests';
import { ReefPolygon } from './polygon/ReefPolygon';
import { bakeStep } from '../preloadStep';
import { LEVEL3_TEXTURE_BAKES } from './preload';
import { LEVEL3_STUDIO } from './studio';

/** Level 3: the coral reef. */
export const LEVEL3_MODULE: LevelModule = {
  metadata: Level3Reef.metadata,
  available: true,
  sectionCount: LEVEL3.sections.length,
  playtests: LEVEL3_PLAYTESTS,
  studio: LEVEL3_STUDIO,
  preload: (engine) => bakeStep(engine, LEVEL3_TEXTURE_BAKES, 1),
  create: (engine, launch) => new Level3Reef(engine, launch),
  polygon: (engine, onBack, launch) => new ReefPolygon(engine, onBack, launch),
};
