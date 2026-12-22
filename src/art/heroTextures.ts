import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { OctopusPalette, OctopusShape, OctopusSkin } from '../game/entities/skins';
import { HERO_FX } from './palette';
import type { TextureFactory } from './TextureFactory';

/**
 * Baked textures of the hero (plan 03, I3). Every piece has a key, so a drawn asset can replace
 * it later (Etap Q) without touching the views:
 * - `hero/tentacle/<skin>/<a|b>`: a tentacle as a horizontal strip for `MeshRope` (x runs from the
 *   root to the tip, the height is the thickness, so `texture.height` sets how thick it is drawn);
 * - `hero/fx/ink`, `hero/fx/bubble`: particles of the shot (ink cone, bubbles).
 */

/** Extra rows around the strip so the antialiased edge is not clipped. */
const STRIP_PAD = 1;

/** Tentacle strip for one of the two alternating tentacle colours of a skin. */
export function tentacleStrip(factory: TextureFactory, skin: OctopusSkin, variant: 'a' | 'b'): Texture {
  const { palette, shape } = skin;
  const length = shape.tentacleLength;
  const half = shape.tentacleWidth / 2 + STRIP_PAD;
  return factory.bake(
    `hero/tentacle/${skin.id}/${variant}`,
    () => drawStrip(palette, shape, variant === 'a' ? palette.tentacleA : palette.tentacleB),
    new Rectangle(0, -half, length, half * 2),
  );
}

function drawStrip(palette: OctopusPalette, shape: OctopusShape, color: number): Graphics {
  const length = shape.tentacleLength;
  const w = shape.tentacleWidth;
  // Tapered from the root (full width, hidden under the mantle) to a rounded tip.
  const tip = w * 0.3;
  const g = new Graphics()
    .poly([0, -w / 2, length - tip, -tip, length - tip, tip, 0, w / 2])
    .fill({ color })
    .circle(length - tip, 0, tip)
    .fill({ color })
    // Underside shadow and a row of suckers along it.
    .poly([0, w * 0.18, length - tip, tip * 0.45, length - tip, tip, 0, w / 2])
    .fill({ color: palette.mantleShadow, alpha: 0.28 });
  const suckers = Math.max(3, Math.round(length / (w * 0.95)));
  for (let i = 1; i < suckers; i++) {
    const x = (i / suckers) * (length - tip * 2);
    const r = (w / 2) * (1 - x / length) * 0.32 + 0.5;
    g.circle(x, (w / 2) * (1 - x / length) * 0.45 + tip * 0.15, r).fill({ color: palette.mantleHighlight, alpha: 0.4 });
  }
  return g;
}

/** Soft ink puff (dark core, faint glowing rim so it reads on dark backgrounds). */
export function inkPuffTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'hero/fx/ink',
    () => {
      const g = new Graphics().circle(0, 0, 16).fill({ color: HERO_FX.inkGlow, alpha: 0.22 });
      for (let i = 0; i < 5; i++) g.circle(0, 0, 14 - i * 2.4).fill({ color: HERO_FX.ink, alpha: 0.22 + i * 0.1 });
      return g;
    },
    new Rectangle(-17, -17, 34, 34),
  );
}

/** Bubble: thin ring with a highlight (also a frame of the world particles). */
export const drawBubble = (): Graphics =>
  new Graphics()
    .circle(0, 0, 6)
    .fill({ color: HERO_FX.bubble, alpha: 0.12 })
    .stroke({ width: 1.3, color: HERO_FX.bubble, alpha: 0.85 })
    .circle(-2, -2.2, 1.5)
    .fill({ color: HERO_FX.glint, alpha: 0.9 });

export function bubbleTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'hero/fx/bubble',
    drawBubble,
    new Rectangle(-7.5, -7.5, 15, 15),
  );
}

/** White ring (tinted per surface): the suction ring of an attach, the bounce ring of a membrane. */
export function ringTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'hero/fx/ring',
    () => new Graphics().circle(0, 0, 12).stroke({ width: 2.4, color: HERO_FX.glint, alpha: 0.9 }).circle(0, 0, 9).stroke({ width: 1, color: HERO_FX.glint, alpha: 0.35 }),
    new Rectangle(-14, -14, 28, 28),
  );
}

/**
 * Suction marks left on glass (white, tinted): two short rows of small rings along the surface
 * (x is the tangent, y points away from the glass).
 */
export function suctionMarksTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'hero/fx/suction-marks',
    () => {
      const g = new Graphics();
      for (let row = 0; row < 2; row++) {
        for (let i = -2; i <= 2; i++) {
          const x = i * 4.6 + row * 2.3;
          const r = 1.9 - Math.abs(i) * 0.25 - row * 0.3;
          g.circle(x, row * 3.4, r).stroke({ width: 0.9, color: HERO_FX.glint, alpha: 0.85 });
        }
      }
      return g;
    },
    new Rectangle(-13, -3.5, 26, 9),
  );
}

/** Electric spark: a short bright streak with a soft halo (drawn additively). */
export function sparkTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'hero/fx/spark',
    () =>
      new Graphics()
        .roundRect(-7, -2.5, 14, 5, 2.5)
        .fill({ color: HERO_FX.shock, alpha: 0.35 })
        .roundRect(-5.5, -0.9, 11, 1.8, 0.9)
        .fill({ color: HERO_FX.glint }),
    new Rectangle(-7.5, -3, 15, 6),
  );
}
