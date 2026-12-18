import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Side frames of the shaft (plan 03, J3): riveted steel and pipes beside the 450 px channel, shown
 * when the screen is wider than the channel or the camera pulls back (machine hall). White with
 * shading in alpha, tinted with the section palette. Own bakes: `TilingSprite` switches the whole
 * source to `repeat`.
 */
export interface FrameTextures {
  /** Steel panel tile (64×96): seams, rivets and a rib. */
  panel: Texture;
  /** Vertical pipe tile (20×120) with a flange. */
  pipe: Texture;
}

export const FRAME_PANEL = { w: 64, h: 96 };
export const FRAME_PIPE = { w: 20, h: 120 };

export function frameTextures(factory: TextureFactory): FrameTextures {
  const panel = factory.bake(
    'frame/panel',
    () => {
      const { w, h } = FRAME_PANEL;
      const g = new Graphics()
        .rect(0, 0, w, h)
        .fill({ color: 0xffffff, alpha: 0.55 })
        .rect(0, 0, w, 2)
        .fill({ color: 0xffffff, alpha: 0.8 })
        .rect(0, h - 3, w, 3)
        .rect(w - 2, 0, 2, h)
        .fill({ color: 0x000000, alpha: 0.35 })
        .rect(w / 2 - 5, 0, 10, h)
        .fill({ color: 0xffffff, alpha: 0.12 });
      for (const x of [6, w - 8]) for (const y of [8, h / 2, h - 10]) g.circle(x, y, 1.6);
      return g.fill({ color: 0x000000, alpha: 0.45 });
    },
    new Rectangle(0, 0, FRAME_PANEL.w, FRAME_PANEL.h),
  );
  const pipe = factory.bake(
    'frame/pipe',
    () => {
      const { w, h } = FRAME_PIPE;
      return new Graphics()
        .rect(3, 0, w - 6, h)
        .fill({ color: 0xffffff, alpha: 0.75 })
        .rect(5, 0, 4, h)
        .fill({ color: 0xffffff, alpha: 0.35 })
        .rect(0, h - 14, w, 8)
        .fill({ color: 0xffffff, alpha: 0.95 })
        .circle(4, h - 10, 1.2)
        .circle(w - 4, h - 10, 1.2)
        .fill({ color: 0x000000, alpha: 0.5 });
    },
    new Rectangle(0, 0, FRAME_PIPE.w, FRAME_PIPE.h),
  );
  return { panel, pipe };
}
