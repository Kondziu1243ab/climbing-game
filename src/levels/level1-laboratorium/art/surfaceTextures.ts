import { FillGradient, Graphics, Rectangle, type Texture } from 'pixi.js';
import type { SurfaceType } from '../../../physics/types';
import { HERO_FX, HAZARD_PALETTE, SURFACE_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Surface textures of the lab (plan 03, J1, §3.2), one atlas `surfaces`, so every solid and
 * detail batches into one draw call. Keys (replaceable by drawn art, Etap Q):
 * - `surface/<type>`: 9-slice body of slick, bouncy and deadly solids (steel: `materialTextures.ts`) (`SURFACE_SLICE` px borders: rim, corner bolts, edge shading);
 *   the middle is plain, so stretching it never smears a pattern;
 * - `surface/glint` (glass streak), `surface/droplet`, `surface/pad-arrow`, `surface/seam` (a panel
 *   joint across the solid, 40 px long, scaled to its thickness),
 *   `surface/shadow` (soft contact shadow under a shelf, 40 px wide,
 *   origin at the middle of its top edge, scaled to the shelf); `surface/wall-shade` (its own
 *   texture: shading across a thick wall, lit on the channel side, plan 06 etap 2); `surface/hazard-stripes` is a texture of its own
 *   (tiled: `TilingSprite` switches its source to `repeat`, which must not touch the atlas).
 */
export const SURFACE_TILE = 40;
export const SURFACE_SLICE = 12;

export interface SurfaceTextures {
  body: Record<Exclude<SurfaceType, 'SAFE_STICKY'>, Texture>;
  glint: Texture;
  droplet: Texture;
  padArrow: Texture;
  stripes: Texture;
  seam: Texture;
  shadow: Texture;
  /** Shading across a wall: clear on the left, dark on the right (stretched and flipped by the view). */
  wallShade: Texture;
}

export const WALL_SHADE_W = 32;

const T = SURFACE_TILE;
const tile = new Rectangle(0, 0, T, T);

function glass(): Graphics {
  const p = SURFACE_PALETTE.NON_STICKY;
  return (
    new Graphics()
      .rect(0, 0, T, T)
      .fill({ color: p.base, alpha: 0.62 })
      // Chrome frame with an inner bevel line.
      .rect(1, 1, T - 2, T - 2)
      .stroke({ width: 3, color: p.rim, alpha: 0.85, alignment: 1 })
      .rect(5, 5, T - 10, T - 10)
      .stroke({ width: 1, color: p.detail, alpha: 0.25 })
      .rect(5, 5, T - 10, 3)
      .fill({ color: p.detail, alpha: 0.18 })
      .circle(3.5, 3.5, 1.2)
      .circle(T - 3.5, 3.5, 1.2)
      .circle(3.5, T - 3.5, 1.2)
      .circle(T - 3.5, T - 3.5, 1.2)
      .fill({ color: p.dark })
  );
}

function pad(): Graphics {
  const p = SURFACE_PALETTE.BOUNCE_PAD;
  return (
    new Graphics()
      .roundRect(0, 0, T, T, 8)
      .fill({ color: p.base })
      // Convex highlight on top, dark band around: a cushion in a frame.
      .roundRect(5, 4, T - 10, 8, 4)
      .fill({ color: p.detail, alpha: 0.35 })
      .roundRect(2, 2, T - 4, T - 4, 7)
      .stroke({ width: 3, color: p.dark, alpha: 0.55 })
      .roundRect(0.5, 0.5, T - 1, T - 1, 8)
      .stroke({ width: 2, color: p.rim, alignment: 1 })
  );
}

function hazard(): Graphics {
  const p = SURFACE_PALETTE.HAZARD;
  return new Graphics()
    .rect(0, 0, T, T)
    .fill({ color: p.base })
    .rect(1, 1, T - 2, T - 2)
    .stroke({ width: 2.5, color: p.rim, alignment: 1 })
    .rect(5, 5, T - 10, T - 10)
    .stroke({ width: 1, color: p.detail, alpha: 0.4 });
}

export function surfaceTextures(factory: TextureFactory): SurfaceTextures {
  const steelP = SURFACE_PALETTE.SAFE_STICKY;
  const glassP = SURFACE_PALETTE.NON_STICKY;
  const padP = SURFACE_PALETTE.BOUNCE_PAD;
  const t = factory.atlas('surfaces', [
    { key: 'surface/NON_STICKY', build: glass, frame: tile },
    { key: 'surface/BOUNCE_PAD', build: pad, frame: tile },
    { key: 'surface/HAZARD', build: hazard, frame: tile },
    {
      // Vertical streak, 1 px = 1 px of pane thickness when scaled by `length / 32`.
      key: 'surface/glint',
      build: () =>
        new Graphics()
          .roundRect(-2.5, -16, 5, 32, 2.5)
          .fill({ color: HERO_FX.glint, alpha: 0.22 })
          .roundRect(-0.8, -14, 1.6, 28, 0.8)
          .fill({ color: HERO_FX.glint, alpha: 0.5 }),
      frame: new Rectangle(-3, -16.5, 6, 33),
    },
    {
      key: 'surface/droplet',
      build: () =>
        new Graphics()
          .ellipse(0, 0.4, 1.4, 1.8)
          .fill({ color: glassP.detail, alpha: 0.45 })
          .circle(-0.4, -0.4, 0.5)
          .fill({ color: HERO_FX.glint, alpha: 0.9 }),
      frame: new Rectangle(-2, -2.5, 4, 5),
    },
    {
      // Points along +x (rotated to the launch direction).
      key: 'surface/pad-arrow',
      build: () =>
        new Graphics()
          .moveTo(-6, -5)
          .lineTo(1, 0)
          .lineTo(-6, 5)
          .moveTo(0, -5)
          .lineTo(7, 0)
          .lineTo(0, 5)
          .stroke({ width: 2.2, color: padP.dark, alpha: 0.85, cap: 'round', join: 'round' }),
      frame: new Rectangle(-8, -6.5, 16.5, 13),
    },
    {
      // A joint between two wall panels: a dark groove with a lit lip, bolted at both ends.
      key: 'surface/seam',
      build: () =>
        new Graphics()
          .rect(-20, -1.5, 40, 3)
          .fill({ color: steelP.dark, alpha: 0.85 })
          .rect(-20, 1.5, 40, 1)
          .fill({ color: HERO_FX.glint, alpha: 0.22 }),
      frame: new Rectangle(-20, -3, 40, 6),
    },
    {
      key: 'surface/shadow',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 5; i++) g.roundRect(-20 + i * 1.5, 0, 40 - i * 3, 12 - i * 2.2, 5).fill({ color: steelP.dark, alpha: 0.12 });
        return g;
      },
      frame: new Rectangle(-20, 0, 40, 14),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    body: {
      NON_STICKY: get('surface/NON_STICKY'),
      BOUNCE_PAD: get('surface/BOUNCE_PAD'),
      HAZARD: get('surface/HAZARD'),
    },
    glint: get('surface/glint'),
    droplet: get('surface/droplet'),
    padArrow: get('surface/pad-arrow'),
    seam: get('surface/seam'),
    shadow: get('surface/shadow'),
    // Own texture: stretched across whole walls, it must not sample a neighbour in the atlas.
    wallShade: factory.bake(
      'surface/wall-shade',
      () => {
        const g = new Graphics();
        const dark = new FillGradient({
          end: { x: 1, y: 0 },
          colorStops: [
            { offset: 0, color: '#04101400' },
            { offset: 0.45, color: '#04101426' },
            { offset: 1, color: '#041014a6' },
          ],
        });
        // A faint cool sheen on the lit side, then the falloff into shadow.
        const sheen = new FillGradient({
          end: { x: 1, y: 0 },
          colorStops: [
            { offset: 0, color: '#e2f1f526' },
            { offset: 1, color: '#e2f1f500' },
          ],
        });
        return g.rect(0, 0, WALL_SHADE_W, 8).fill(dark).rect(0, 0, WALL_SHADE_W * 0.3, 8).fill(sheen);
      },
      new Rectangle(0, 0, WALL_SHADE_W, 8),
    ),
    // Own texture, not in the atlas: `TilingSprite` switches its whole source to `repeat` sampling.
    stripes: factory.bake(
      'surface/hazard-stripes',
      () => {
        const g = new Graphics().rect(0, 0, 24, 24).fill({ color: HAZARD_PALETTE.stripeB });
        for (const o of [-24, 0, 24]) g.poly([o, 24, o + 12, 24, o + 24, 0, o + 12, 0]);
        return g.fill({ color: HAZARD_PALETTE.stripeA });
      },
      new Rectangle(0, 0, 24, 24),
    ),
  };
}
