import { FillGradient, Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Water and lamp light of the lab (plan 06, etap 4), atlas `atmosphere`, keys `light/<piece>`.
 * Everything is white (tinted in the view) and soft-edged, so it adds depth without hiding the route:
 * - `light/water-glow`: a broad soft glow deep in the water (also the spill of a lit window), centred;
 * - `light/snow`: one fleck of "marine snow" drifting in the water, centred;
 * - `light/caustic`: rippling light of the water (a net of bright cells, fading out at the rim),
 *   centred; two drifting copies make it shimmer;
 * - `light/wash`: light grazing a wall face, bright at x = 0 (the face) fading into the wall
 *   (+x), soft at the top and the bottom.
 */
export const WATER_GLOW_RADIUS = 64;
export const CAUSTIC_SIZE = 96;
export const WASH_W = 16;
export const WASH_H = 64;

export interface AtmosphereTextures {
  waterGlow: Texture;
  snow: Texture;
  caustic: Texture;
  wash: Texture;
}

/** White with the given opacity, as a gradient stop colour. */
const white = (alpha: number): string => `#ffffff${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}`;

function waterGlow(): Graphics {
  const g = new Graphics();
  const steps = 10;
  for (let i = 0; i < steps; i++) g.circle(0, 0, WATER_GLOW_RADIUS * (1 - i / steps)).fill({ color: 0xffffff, alpha: 0.05 });
  return g;
}

function snow(): Graphics {
  return new Graphics().circle(0, 0, 2.2).fill({ color: 0xffffff, alpha: 0.25 }).circle(0, 0, 1.1).fill({ color: 0xffffff, alpha: 0.9 });
}

/** Fixed pseudo-random in [0, 1): the pattern is the same on every run. */
const rnd = (i: number): number => {
  const x = Math.sin(i * 91.37 + 17.13) * 43758.5453;
  return x - Math.floor(x);
};

function caustic(): Graphics {
  // Wobbly cells on a jittered grid; the lines fade toward the rim, so no mask is needed.
  const g = new Graphics();
  const r = CAUSTIC_SIZE / 2;
  const cell = 15;
  let n = 0;
  for (let cy = -r + cell / 2; cy < r; cy += cell) {
    for (let cx = -r + cell / 2; cx < r; cx += cell) {
      n++;
      const x = cx + (rnd(n) - 0.5) * 6;
      const y = cy + (rnd(n + 99) - 0.5) * 6;
      const fade = 1 - Math.min(1, Math.hypot(x, y) / (r - 4));
      if (fade <= 0) continue;
      const points: number[] = [];
      const sides = 6;
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2 + rnd(n + k) * 0.5;
        const rad = cell * (0.42 + rnd(n * 3 + k) * 0.18);
        points.push(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      }
      g.poly(points).stroke({ width: 1.6, color: 0xffffff, alpha: 0.55 * fade, join: 'round' });
      g.circle(x + (rnd(n + 7) - 0.5) * 4, y + (rnd(n + 8) - 0.5) * 4, 1.2).fill({ color: 0xffffff, alpha: 0.35 * fade });
    }
  }
  return g;
}

function wash(): Graphics {
  const across = new FillGradient({
    end: { x: 1, y: 0 },
    colorStops: [
      { offset: 0, color: white(0.9) },
      { offset: 0.25, color: white(0.35) },
      { offset: 1, color: white(0) },
    ],
  });
  // Soft ends: the strip is drawn in slices, fainter toward its top and bottom.
  const g = new Graphics();
  const slices = 16;
  for (let i = 0; i < slices; i++) {
    const v = (i + 0.5) / slices;
    const end = Math.min(1, Math.min(v, 1 - v) / 0.25);
    g.rect(0, (i / slices) * WASH_H, WASH_W, WASH_H / slices + 0.5).fill({ fill: across, alpha: end });
  }
  return g;
}

export function atmosphereTextures(factory: TextureFactory): AtmosphereTextures {
  const t = factory.atlas('atmosphere', [
    { key: 'light/water-glow', build: waterGlow, frame: new Rectangle(-WATER_GLOW_RADIUS, -WATER_GLOW_RADIUS, WATER_GLOW_RADIUS * 2, WATER_GLOW_RADIUS * 2) },
    { key: 'light/snow', build: snow, frame: new Rectangle(-3, -3, 6, 6) },
    { key: 'light/caustic', build: caustic, frame: new Rectangle(-CAUSTIC_SIZE / 2, -CAUSTIC_SIZE / 2, CAUSTIC_SIZE, CAUSTIC_SIZE) },
    { key: 'light/wash', build: wash, frame: new Rectangle(0, 0, WASH_W, WASH_H) },
  ]);
  const get = (k: string) => t.get(k)!;
  return { waterGlow: get('light/water-glow'), snow: get('light/snow'), caustic: get('light/caustic'), wash: get('light/wash') };
}
