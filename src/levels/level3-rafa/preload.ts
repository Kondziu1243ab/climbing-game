import { lightTextures } from '../../art/lightTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import { uiTextures } from '../../art/uiTextures';
import { reefBackdropTextures } from './art/backdropTextures';
import { creatureTextures } from './art/creatureTextures';
import { lifeTextures } from './art/lifeTextures';
import { reefSurfaceTextures } from './art/surfaceTextures';

/** Level 3's texture bakes for the preloader; pieces of their own size are baked by the views. */
export const LEVEL3_TEXTURE_BAKES: readonly ((factory: TextureFactory) => unknown)[] = [
  reefSurfaceTextures,
  reefBackdropTextures,
  creatureTextures,
  lifeTextures,
  lightTextures,
  uiTextures,
];
