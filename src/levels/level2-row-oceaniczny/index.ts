import { Level2Trench } from './Level2Trench';
import { LEVEL2 } from './data/level2Script';
import { LEVEL2_PLAYTESTS } from './playtests';
import { nextFrame } from '../../app/Preloader';
import { LEVEL2_TEXTURE_BAKES } from './preload';
import { LEVEL2_STUDIO } from './studio';
import type { LevelModule } from '../types';

/** Level 2 as the tools see it (registry, Playground, test list). */
export const LEVEL2_MODULE: LevelModule = {
  metadata: Level2Trench.metadata,
  available: true,
  sectionCount: LEVEL2.sections.length,
  playtests: LEVEL2_PLAYTESTS,
  studio: LEVEL2_STUDIO,
  preload: (engine) => ({
    label: 'loading_textures',
    weight: 2,
    // One atlas per frame, so the loading bar moves (plan 03, O9).
    run: async (progress) => {
      for (let i = 0; i < LEVEL2_TEXTURE_BAKES.length; i++) {
        LEVEL2_TEXTURE_BAKES[i](engine.textures);
        progress((i + 1) / LEVEL2_TEXTURE_BAKES.length);
        await nextFrame();
      }
    },
  }),
  create: (engine, launch) => new Level2Trench(engine, launch),
};
