import { nextFrame, type PreloadStep } from '../app/Preloader';
import type { TextureFactory } from '../art/TextureFactory';
import type { Engine } from '../engine/Engine';

/** Preloader step that bakes a level's textures, one atlas per frame, so the loading bar moves (plan 03, O9). */
export function bakeStep(engine: Engine, bakes: readonly ((factory: TextureFactory) => unknown)[], weight: number): PreloadStep {
  return {
    label: 'loading_textures',
    weight,
    run: async (progress) => {
      for (let i = 0; i < bakes.length; i++) {
        bakes[i](engine.textures);
        progress((i + 1) / bakes.length);
        await nextFrame();
      }
    },
  };
}
