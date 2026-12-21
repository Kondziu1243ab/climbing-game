import { lightTextures } from '../../art/lightTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import { uiTextures } from '../../art/uiTextures';
import { abyssTextures } from './art/abyssTextures';
import { deckTextures } from './art/deckTextures';
import { lyingTextures } from './art/lyingTextures';
import { riverTextures } from './art/riverTextures';
import { rockTextures } from './art/rockTextures';
import { roomTextures } from './art/roomTextures';
import { trenchSurfaceTextures } from './art/surfaceTextures';
import { wreckSurfaceTextures } from './art/wreckSurfaceTextures';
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
  wreckSurfaceTextures,
  lyingTextures,
  roomTextures,
  deckTextures,
  trenchSurfaceTextures,
  rockTextures,
  riverTextures,
  trenchGradientTexture,
  lightTextures,
  uiTextures,
];
