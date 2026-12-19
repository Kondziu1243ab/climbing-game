import { lightTextures } from '../../art/lightTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import { uiTextures } from '../../art/uiTextures';
import { abyssTextures } from './art/abyssTextures';
import { trenchSurfaceTextures } from './art/surfaceTextures';
import { wreckTextures } from './art/wreckTextures';
import { trenchBackdropTextures, trenchGradientTexture } from './art/backdropTextures';

/**
 * The Level 2 texture bakes, one per atlas, for the preloader (plan 10, A4). The factory caches by
 * key, so the level's views later get the same textures without baking again. New art stages add
 * their atlases here (surfaces, the Abyss creatures, the wreck, the moray).
 */
export const LEVEL2_TEXTURE_BAKES: readonly ((factory: TextureFactory) => unknown)[] = [
  trenchBackdropTextures,
  abyssTextures,
  wreckTextures,
  trenchSurfaceTextures,
  trenchGradientTexture,
  lightTextures,
  uiTextures,
];
