import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX } from '../art/palette';
import type { TextureFactory } from '../art/TextureFactory';

/**
 * Frames of the world particles (plan 03, M1): one atlas, so a pool is one draw call. White or
 * neutral art, tinted per effect. Keys `vfx/<frame>` (replaceable by drawn art, Etap Q).
 */
export const VFX_FRAME = { bubble: 0, soft: 1, spark: 2, mote: 3, puff: 4 } as const;
export type VfxFrame = (typeof VFX_FRAME)[keyof typeof VFX_FRAME];

const centred = (r: number) => new Rectangle(-r, -r, r * 2, r * 2);

export function vfxFrames(factory: TextureFactory): Texture[] {
  const pieces = factory.atlas('vfx', [
    {
      key: 'vfx/bubble',
      build: () =>
        new Graphics()
          .circle(0, 0, 6)
          .fill({ color: HERO_FX.bubble, alpha: 0.12 })
          .stroke({ width: 1.3, color: HERO_FX.bubble, alpha: 0.85 })
          .circle(-2, -2.2, 1.5)
          .fill({ color: HERO_FX.glint, alpha: 0.9 }),
      frame: centred(7.5),
    },
    {
      key: 'vfx/soft',
      build: () => {
        // Soft round blob (ink clouds, dust): stacked circles fading outward.
        const g = new Graphics();
        for (let i = 0; i < 6; i++) g.circle(0, 0, 16 - i * 2.6).fill({ color: HERO_FX.glint, alpha: 0.12 + i * 0.03 });
        return g;
      },
      frame: centred(17),
    },
    {
      key: 'vfx/spark',
      build: () =>
        new Graphics()
          .roundRect(-7, -2.5, 14, 5, 2.5)
          .fill({ color: HAZARD_PALETTE.electric, alpha: 0.35 })
          .roundRect(-5.5, -0.9, 11, 1.8, 0.9)
          .fill({ color: HAZARD_PALETTE.electricCore }),
      frame: new Rectangle(-7.5, -3, 15, 6),
    },
    {
      key: 'vfx/mote',
      build: () => new Graphics().circle(0, 0, 3).fill({ color: HERO_FX.glint, alpha: 0.35 }).circle(0, 0, 1.4).fill({ color: HERO_FX.glint }),
      frame: centred(3.5),
    },
    {
      key: 'vfx/puff',
      build: () => {
        // Steam / pump puff: a lumpy cloud.
        const g = new Graphics();
        for (const [x, y, r] of [[-5, 1, 7], [4, -2, 8], [1, 4, 6], [-1, -5, 5]] as const) g.circle(x, y, r).fill({ color: HERO_FX.glint, alpha: 0.28 });
        return g;
      },
      frame: centred(13),
    },
  ]);
  return ['vfx/bubble', 'vfx/soft', 'vfx/spark', 'vfx/mote', 'vfx/puff'].map((k) => pieces.get(k)!);
}
