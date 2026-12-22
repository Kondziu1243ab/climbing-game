import { ColorMatrixFilter, Container, Rectangle, type Texture } from 'pixi.js';
import { OCTOPUS_SKINS } from '../game/entities/skins';
import { HeroRig } from '../render/hero/HeroRig';
import { VISUAL_SIZE } from '../render/hero/PlayerView';
import type { TextureFactory } from './TextureFactory';

/** The hero at its size in the game, with a little room around. */
const HALF = VISUAL_SIZE / 2 + 4;
const FRAME = new Rectangle(-HALF, -HALF, HALF * 2, HALF * 2);

/** The hero in a skin as one pale picture, to be tinted; key `ghost/<skin>`. (0, 0) = the hero's centre. */
export function ghostTexture(factory: TextureFactory, skinId: string): Texture {
  const skin = OCTOPUS_SKINS.find((s) => s.id === skinId) ?? OCTOPUS_SKINS[0];
  return factory.bake(
    `ghost/${skin.id}`,
    () => {
      const rig = new HeroRig(factory);
      rig.setSkin(skin);
      rig.fitTo(VISUAL_SIZE);
      const pale = new ColorMatrixFilter();
      pale.desaturate();
      const bright = new ColorMatrixFilter();
      bright.brightness(1.6, false);
      const inner = new Container();
      inner.addChild(rig);
      inner.filters = [pale, bright];
      const root = new Container();
      root.addChild(inner);
      return root;
    },
    FRAME,
  );
}
