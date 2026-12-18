import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, SHAFT_PALETTE, SURFACE_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Script-driven doors of the lab (plan 03, K7): airlock doors, the shaft bulkhead, the purge valve
 * and its hatch. Small parts in atlas `door`; the two tiles are their own bakes (`TilingSprite`
 * switches its whole source to `repeat`, which must not touch an atlas).
 */
export interface DoorTextures {
  /** Heavy plate (9-slice, `PLATE_SLICE`), riveted corners. */
  plate: Texture;
  /** Rubber gasket outline of a door the hero can stick to (9-slice, `GASKET_SLICE`). */
  gasket: Texture;
  /** Latch tooth of the valve, pointing +x from its root (origin at the root, centred in y). */
  tooth: Texture;
  /** Left half of the valve hub, flat side on x = 0 (mirror for the right half). */
  hub: Texture;
  /** Status lamp dot (tinted) and its soft glow (additive). */
  lamp: Texture;
  glow: Texture;
  /** Tiles: BHP stripes and a row of rivets. */
  stripes: Texture;
  rivets: Texture;
}

export const PLATE_SLICE = 6;
export const GASKET_SLICE = 5;
export const STRIPE_TILE_H = 8;
export const RIVET_TILE_H = 6;

function plate(): Graphics {
  const g = new Graphics()
    .rect(0, 0, 24, 24)
    .fill({ color: SHAFT_PALETTE.plate })
    .rect(0, 0, 24, 2)
    .fill({ color: SHAFT_PALETTE.plateLight, alpha: 0.6 })
    .rect(0, 21, 24, 3)
    .fill({ color: SHAFT_PALETTE.plateDark })
    .rect(0, 0, 24, 24)
    .stroke({ width: 1, color: SHAFT_PALETTE.plateDark, alignment: 1 });
  for (const [x, y] of [
    [3, 3],
    [21, 3],
    [3, 20],
    [21, 20],
  ] as const) {
    g.circle(x, y, 1.3).fill({ color: SHAFT_PALETTE.rivet });
  }
  return g;
}

export function doorTextures(factory: TextureFactory): DoorTextures {
  const sticky = SURFACE_PALETTE.SAFE_STICKY;
  const t = factory.atlas('door', [
    { key: 'door/plate', build: plate, frame: new Rectangle(0, 0, 24, 24) },
    {
      key: 'door/gasket',
      build: () => new Graphics().roundRect(1.5, 1.5, 17, 17, 4).stroke({ width: 3, color: sticky.rim }),
      frame: new Rectangle(0, 0, 20, 20),
    },
    {
      key: 'door/tooth',
      build: () =>
        new Graphics()
          .poly([0, -5, 9, -3, 9, 3, 0, 5])
          .fill({ color: SHAFT_PALETTE.plateLight })
          .poly([0, 2, 9, 1.5, 9, 3, 0, 5])
          .fill({ color: SHAFT_PALETTE.plateDark, alpha: 0.6 }),
      frame: new Rectangle(0, -6, 10, 12),
    },
    {
      key: 'door/hub',
      build: () =>
        new Graphics()
          .arc(0, 0, 14, Math.PI / 2, (Math.PI * 3) / 2)
          .closePath()
          .fill({ color: SHAFT_PALETTE.plateDark })
          .arc(0, 0, 14, Math.PI / 2, (Math.PI * 3) / 2)
          .stroke({ width: 3, color: HAZARD_PALETTE.stripeA })
          .arc(0, 0, 6, Math.PI / 2, (Math.PI * 3) / 2)
          .closePath()
          .fill({ color: SHAFT_PALETTE.bolt }),
      frame: new Rectangle(-16, -16, 17, 32),
    },
    { key: 'door/lamp', build: () => new Graphics().circle(0, 0, 3).fill({ color: 0xffffff }), frame: new Rectangle(-4, -4, 8, 8) },
    {
      key: 'door/glow',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 8; i++) g.circle(0, 0, 14 - i * 1.6).fill({ color: 0xffffff, alpha: 0.07 + i * 0.02 });
        return g;
      },
      frame: new Rectangle(-15, -15, 30, 30),
    },
  ]);
  const stripes = factory.bake(
    'door/stripes',
    () => {
      const g = new Graphics().rect(0, 0, 16, STRIPE_TILE_H).fill({ color: HAZARD_PALETTE.stripeA });
      g.poly([0, STRIPE_TILE_H, 4, 0, 8, 0, 4, STRIPE_TILE_H]).poly([8, STRIPE_TILE_H, 12, 0, 16, 0, 12, STRIPE_TILE_H]);
      return g.fill({ color: HAZARD_PALETTE.stripeB });
    },
    new Rectangle(0, 0, 16, STRIPE_TILE_H),
  );
  const rivets = factory.bake(
    'door/rivets',
    () =>
      new Graphics()
        .rect(0, 0, 14, RIVET_TILE_H)
        .fill({ color: SHAFT_PALETTE.plateDark })
        .circle(7, RIVET_TILE_H / 2, 1.5)
        .fill({ color: SHAFT_PALETTE.rivet }),
    new Rectangle(0, 0, 14, RIVET_TILE_H),
  );
  const get = (k: string) => t.get(k)!;
  return {
    plate: get('door/plate'),
    gasket: get('door/gasket'),
    tooth: get('door/tooth'),
    hub: get('door/hub'),
    lamp: get('door/lamp'),
    glow: get('door/glow'),
    stripes,
    rivets,
  };
}
