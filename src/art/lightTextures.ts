import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from './TextureFactory';

/**
 * Light pieces (plan 03, J4), atlas `light`, white and tinted by state. Glows are baked soft
 * shapes drawn additively, never per-object blur filters (§3.7). Keys `light/<piece>`.
 */
export interface LightTextures {
  /** Cone of a ceiling lamp, apex at (0, 0), pointing down. */
  cone: Texture;
  /** Lamp on a bracket from the wall above it; the origin is where its light starts. */
  lamp: Texture;
  /** Soft round glow. */
  halo: Texture;
  /** Beacon beam, from its origin along +x, fading. */
  beam: Texture;
  /** Beacon dome. */
  beacon: Texture;
}

const W = 0xffffff;
export const CONE_LENGTH = 240;
export const CONE_HALF = 70;

function cone(): Graphics {
  // Many faint trapezoids, each shorter and narrower: bright near the lamp, fading out and to the
  // sides without visible steps.
  const g = new Graphics();
  const steps = 40;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const len = CONE_LENGTH * (1 - t * 0.85);
    const half = CONE_HALF * (1 - t * 0.7);
    g.poly([-5 * (1 - t), 0, 5 * (1 - t), 0, half, len, -half, len]).fill({ color: W, alpha: 0.0125 });
  }
  return g;
}

function halo(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 8; i++) g.circle(0, 0, 32 - i * 3.6).fill({ color: W, alpha: 0.07 + i * 0.015 });
  return g;
}

function beam(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const len = 150 * (1 - t * 0.5);
    const half = 22 * (1 - t * 0.6);
    g.poly([0, -2, len, -half, len, half, 0, 2]).fill({ color: W, alpha: 0.07 });
  }
  return g;
}

export function lightTextures(factory: TextureFactory): LightTextures {
  const t = factory.atlas('light', [
    { key: 'light/cone', build: cone, frame: new Rectangle(-CONE_HALF - 1, 0, CONE_HALF * 2 + 2, CONE_LENGTH + 1) },
    {
      key: 'light/lamp',
      build: () => new Graphics()
          .roundRect(-8, -32, 16, 9, 2)
          .fill({ color: 0x3b4b5e })
          .rect(-2, -24, 4, 16)
          .fill({ color: 0x2a3747 })
          .poly([-7, -10, 7, -10, 15, 0, -15, 0])
          .fill({ color: 0x1e293b })
          .poly([-7, -10, 7, -10, 8, -8.6, -8, -8.6])
          .fill({ color: 0x5b7086 })
          .roundRect(-11, -1, 22, 3.4, 1.7)
          .fill({ color: W }),
      frame: new Rectangle(-16, -33, 32, 37),
    },
    { key: 'light/halo', build: halo, frame: new Rectangle(-33, -33, 66, 66) },
    { key: 'light/beam', build: beam, frame: new Rectangle(0, -23, 151, 46) },
    {
      key: 'light/beacon',
      build: () =>
        new Graphics()
          .rect(-7, 2, 14, 4)
          .fill({ color: 0x1e293b })
          .roundRect(-6, -7, 12, 10, 5)
          .fill({ color: W })
          .roundRect(-3.5, -5, 3, 5, 1.5)
          .fill({ color: W, alpha: 0.5 }),
      frame: new Rectangle(-8, -8, 16, 15),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return { cone: get('light/cone'), lamp: get('light/lamp'), halo: get('light/halo'), beam: get('light/beam'), beacon: get('light/beacon') };
}
