import { nextFrame } from '../../app/Preloader';
import { LabPolygonScene } from './polygon/LabPolygonScene';
import { Level1Laboratorium } from './Level1Laboratorium';
import { LEVEL1 } from './data/level1Script';
import { LEVEL1_PLAYTESTS } from './playtests';
import { LEVEL1_STUDIO } from './studio';
import { LEVEL1_TEXTURE_BAKES } from './preload';
import type { LevelModule } from '../types';

/** Level 1 as the tools see it (registry, Playground, test list, studio). */
export const LEVEL1_MODULE: LevelModule = {
  metadata: Level1Laboratorium.metadata,
  available: true,
  sectionCount: LEVEL1.sections.length,
  playtests: LEVEL1_PLAYTESTS,
  studio: LEVEL1_STUDIO,
  create: (engine, launch) => new Level1Laboratorium(engine, launch),
  preload: (engine) => ({
    label: 'loading_textures',
    weight: 4,
    // One atlas per frame, so the loading bar moves (plan 03, O9).
    run: async (progress) => {
      for (let i = 0; i < LEVEL1_TEXTURE_BAKES.length; i++) {
        LEVEL1_TEXTURE_BAKES[i](engine.textures);
        progress((i + 1) / LEVEL1_TEXTURE_BAKES.length);
        await nextFrame();
      }
    },
  }),
  polygon: (engine, onBack) => new LabPolygonScene(engine, onBack),
};
