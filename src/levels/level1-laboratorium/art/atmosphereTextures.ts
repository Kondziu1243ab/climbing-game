import { FillGradient, Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Water atmosphere of the lab (plan 06, etap 4 — light and depth), atlas `atmosphere`, keys
 * `light/<piece>`. Everything is white (tinted by the section's accent in the view) and soft, so
 * it adds depth without hiding the route:
 * - `light/ray`: a light shaft from above, origin at the middle of its top edge, fading downward
 *   and soft at the sides (scaled to the screen in the view);
 * - `light/water-glow`: a broad soft glow deep in the water, centred;
 * - `light/snow`: one fleck of "marine snow" drifting in the water, centred.
 */
export const RAY_WIDTH = 64;
export const RAY_LENGTH = 256;
export const WATER_GLOW_RADIUS = 64;

export interface AtmosphereTextures {
  ray: Texture;
  waterGlow: Texture;
  snow: Texture;
}

/** White with the given opacity, as a gradient stop colour. */
const white = (alpha: number): string => `#ffffff${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}`;

function ray(): Graphics {
  const g = new Graphics();
  // Nested shafts: wide and faint outside, narrow and brighter inside, each fading toward the bottom.
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const half = (RAY_WIDTH / 2) * (1 - 0.75 * t);
    const fade = new FillGradient({
      colorStops: [
        { offset: 0, color: white(0.16 + 0.1 * t) },
        { offset: 0.55, color: white(0.07 + 0.05 * t) },
        { offset: 1, color: white(0) },
      ],
    });
    // Slightly wider at the bottom: the shaft spreads as it falls.
    g.poly([-half * 0.7, 0, half * 0.7, 0, half, RAY_LENGTH, -half, RAY_LENGTH]).fill(fade);
  }
  return g;
}

function waterGlow(): Graphics {
  const g = new Graphics();
  const steps = 10;
  for (let i = 0; i < steps; i++) g.circle(0, 0, WATER_GLOW_RADIUS * (1 - i / steps)).fill({ color: 0xffffff, alpha: 0.05 });
  return g;
}

function snow(): Graphics {
  return new Graphics().circle(0, 0, 2.2).fill({ color: 0xffffff, alpha: 0.25 }).circle(0, 0, 1.1).fill({ color: 0xffffff, alpha: 0.9 });
}

export function atmosphereTextures(factory: TextureFactory): AtmosphereTextures {
  const t = factory.atlas('atmosphere', [
    { key: 'light/ray', build: ray, frame: new Rectangle(-RAY_WIDTH / 2, 0, RAY_WIDTH, RAY_LENGTH) },
    { key: 'light/water-glow', build: waterGlow, frame: new Rectangle(-WATER_GLOW_RADIUS, -WATER_GLOW_RADIUS, WATER_GLOW_RADIUS * 2, WATER_GLOW_RADIUS * 2) },
    { key: 'light/snow', build: snow, frame: new Rectangle(-3, -3, 6, 6) },
  ]);
  return { ray: t.get('light/ray')!, waterGlow: t.get('light/water-glow')!, snow: t.get('light/snow')! };
}
