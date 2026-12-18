import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, SHAFT_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Damaged live cables of the lab (plan 03, K5). The cable is a strip for `MeshRope` (`wire/cable`,
 * its own bake: a rope stretches one texture along its points); the small parts are atlas `wire`.
 */
export interface WireTextures {
  /** Cable strip: x runs along the cable, the rope's thickness is the strip height. */
  cable: Texture;
  /** Wall / ceiling bracket the cable hangs from (centred). */
  bracket: Texture;
  /** Frayed copper end with bare strands (points down, origin at the joint). */
  tip: Texture;
  /** Yellow insulation tape band (centred, rotated along the cable). */
  tape: Texture;
  /** Junction box of a pendulum (centred). */
  box: Texture;
  /** Soft round glow (additive, tinted). */
  glow: Texture;
}

export const CABLE_STRIP_H = 7;

function cable(): Graphics {
  return new Graphics()
    .rect(0, 0, 64, CABLE_STRIP_H)
    .fill({ color: HAZARD_PALETTE.stripeB })
    .rect(0, 1, 64, 1.5)
    .fill({ color: SHAFT_PALETTE.plateLight, alpha: 0.55 })
    .rect(0, 3, 64, 1)
    .fill({ color: HAZARD_PALETTE.armIndustrial, alpha: 0.35 });
}

export function wireTextures(factory: TextureFactory): WireTextures {
  const cableTex = factory.bake('wire/cable', cable, new Rectangle(0, 0, 64, CABLE_STRIP_H));
  const t = factory.atlas('wire', [
    {
      key: 'wire/bracket',
      build: () =>
        new Graphics()
          .roundRect(-8, -6, 16, 12, 2)
          .fill({ color: SHAFT_PALETTE.plateDark })
          .roundRect(-8, -6, 16, 12, 2)
          .stroke({ width: 1.5, color: SHAFT_PALETTE.plateLight, alpha: 0.7, alignment: 1 })
          .circle(-4.5, 0, 1.3)
          .circle(4.5, 0, 1.3)
          .fill({ color: SHAFT_PALETTE.rivet }),
      frame: new Rectangle(-9, -7, 18, 14),
    },
    {
      key: 'wire/tip',
      build: () => {
        const g = new Graphics().rect(-3.5, -2, 7, 4).fill({ color: HAZARD_PALETTE.stripeB });
        for (const [dx, len] of [
          [-2.5, 6],
          [-0.8, 8],
          [1, 7],
          [2.6, 5],
        ] as const) {
          g.moveTo(dx * 0.6, 1).lineTo(dx, 1 + len).stroke({ width: 1.2, color: HAZARD_PALETTE.armIndustrial });
        }
        return g;
      },
      frame: new Rectangle(-5, -3, 10, 13),
    },
    { key: 'wire/tape', build: () => new Graphics().rect(-3, -4.5, 6, 9).fill({ color: HAZARD_PALETTE.stripeA }), frame: new Rectangle(-4, -5, 8, 10) },
    {
      key: 'wire/box',
      build: () =>
        new Graphics()
          .roundRect(-12, -9, 24, 18, 3)
          .fill({ color: SHAFT_PALETTE.plate })
          .rect(-12, 4, 24, 5)
          .fill({ color: HAZARD_PALETTE.stripeA })
          .poly([-9, 4, -5, 4, -9, 9])
          .poly([-1, 4, 3, 4, -1, 9, -5, 9])
          .poly([7, 4, 11, 4, 7, 9, 3, 9])
          .fill({ color: HAZARD_PALETTE.stripeB })
          .poly([1, -7, -3, -1, 0, -1, -2, 3, 4, -3, 1, -3, 3, -7])
          .fill({ color: HAZARD_PALETTE.stripeA }),
      frame: new Rectangle(-13, -10, 26, 20),
    },
    {
      key: 'wire/glow',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 10; i++) g.circle(0, 0, 16 - i * 1.5).fill({ color: 0xffffff, alpha: 0.08 + i * 0.02 });
        return g;
      },
      frame: new Rectangle(-17, -17, 34, 34),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return { cable: cableTex, bracket: get('wire/bracket'), tip: get('wire/tip'), tape: get('wire/tape'), box: get('wire/box'), glow: get('wire/glow') };
}
