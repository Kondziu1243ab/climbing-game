import { backdropTextures } from './art/backdropTextures';
import { doorTextures } from './art/doorTextures';
import { faunaTextures } from './art/faunaTextures';
import { finaleTextures } from './art/finaleTextures';
import { fittingTextures } from './art/fittingTextures';
import { frameTextures } from './art/frameTextures';
import { hazardTextures } from './art/hazardTextures';
import { materialTextures } from './art/materialTextures';
import { platformTextures } from './art/platformTextures';
import { lightTextures } from '../../art/lightTextures';
import { roomTextures } from './art/roomTextures';
import { scientistTextures } from './art/scientistTextures';
import { sensorTextures } from './art/sensorTextures';
import { shaftTextures } from './art/shaftTextures';
import { surfaceTextures } from './art/surfaceTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import { uiTextures } from '../../art/uiTextures';
import { windowTextures } from './art/windowTextures';
import { LEVEL1_BACKDROP } from './data/level1Backdrop';
import { windowRoomTextures } from './art/windowRoomTextures';
import { wireTextures } from './art/wireTextures';

/**
 * The Level 1 texture bakes, one per atlas, for the preloader (plan 03, O9). The factory caches by
 * key, so the level's views later get the same textures without baking again.
 */
export const LEVEL1_TEXTURE_BAKES: readonly ((factory: TextureFactory) => unknown)[] = [
  surfaceTextures,
  materialTextures,
  backdropTextures,
  roomTextures,
  shaftTextures,
  frameTextures,
  fittingTextures,
  lightTextures,
  windowTextures,
  (factory) => windowRoomTextures(factory, LEVEL1_BACKDROP.windows),
  scientistTextures,
  hazardTextures,
  platformTextures,
  sensorTextures,
  wireTextures,
  doorTextures,
  faunaTextures,
  finaleTextures,
  uiTextures,
];
