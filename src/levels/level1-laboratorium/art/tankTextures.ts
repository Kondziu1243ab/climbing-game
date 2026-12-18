import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { TANK_PALETTE as P } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Pieces of the prologue tank ABYSS-08 (plan 03, L7), atlas `tank`, keys `tank/<piece>`.
 * The lid, latch and aerator carry their own colours; the sheen and the diode lens are white
 * and tinted in the view.
 */
export interface TankTextures {
  /** Lid plate, hinge at its left end (origin), lying along +x. */
  lid: Texture;
  /** Lock latch, pivot at the origin (its hinge on the right wall), hook over the lid to the left. */
  latch: Texture;
  /** Aerator plate on the tank floor, centred on the origin. */
  aerator: Texture;
  /** Vertical glass highlight (white, tinted and faded in the view). */
  sheen: Texture;
  /** Diode housing on the tank wall, centred. */
  diodeHousing: Texture;
}

const W = 0xffffff;
/** Lid plate thickness (matches the door collider). */
export const TANK_LID_H = 12;
export const TANK_SHEEN_H = 120;

function lid(width: number): Graphics {
  const g = new Graphics();
  // Plate with a lighter top bevel and a dark underside.
  g.roundRect(0, 0, width, TANK_LID_H, 3).fill({ color: P.steel }).stroke({ width: 1.5, color: P.steelDark, alignment: 1 });
  g.rect(3, 1.5, width - 6, 2.5).fill({ color: P.steelLight, alpha: 0.8 });
  g.rect(3, TANK_LID_H - 3, width - 6, 1.5).fill({ color: P.steelDark, alpha: 0.7 });
  // Hinge knuckle at the left end, rivets along the plate.
  g.circle(4, TANK_LID_H / 2, 4).fill({ color: P.steelLight }).stroke({ width: 1, color: P.steelDark });
  for (let x = 18; x < width - 8; x += 22) g.circle(x, TANK_LID_H / 2 + 0.5, 1.4).fill({ color: P.steelDark });
  // Grip on top in the middle.
  const mid = width / 2;
  g.roundRect(mid - 12, -5, 24, 5, 2).fill({ color: P.steelLight }).stroke({ width: 1, color: P.steelDark });
  // Breathing slots (the specimen still needs oxygen).
  for (let i = -1; i <= 1; i++) g.roundRect(mid + i * 30 - 5, 5, 10, 2, 1).fill({ color: P.steelDark });
  return g;
}

function latch(): Graphics {
  // Hinge block on the wall and a hook reaching left over the lid.
  return new Graphics()
    .roundRect(-4, -6, 10, 12, 2)
    .fill({ color: P.steel })
    .stroke({ width: 1, color: P.steelDark })
    .poly([-2, -4, -20, -4, -22, 2, -16, 2, -15, -1, -2, -1])
    .fill({ color: P.steelLight })
    .stroke({ width: 1, color: P.steelDark })
    .circle(1, 0, 2)
    .fill({ color: P.steelDark });
}

function aerator(): Graphics {
  const g = new Graphics().roundRect(-30, -6, 60, 6, 2).fill({ color: P.steel }).stroke({ width: 1, color: P.steelDark });
  for (let x = -22; x <= 22; x += 8) g.circle(x, -4, 1.3).fill({ color: P.steelDark });
  return g;
}

function sheen(): Graphics {
  // Soft-edged vertical streak: stacked narrowing strips.
  const g = new Graphics();
  for (let i = 0; i < 4; i++) {
    const inset = i * 1.5;
    g.roundRect(inset, inset * 4, 8 - inset * 2, TANK_SHEEN_H - inset * 8, 3).fill({ color: W, alpha: 0.22 });
  }
  return g;
}

function diodeHousing(): Graphics {
  return new Graphics()
    .roundRect(-7, -6, 14, 12, 3)
    .fill({ color: P.steelDark })
    .stroke({ width: 1, color: P.steelLight, alpha: 0.7 })
    .circle(0, 0, 3.5)
    .fill({ color: P.steel });
}

/** @param lidWidth lid plate length (the tank's inner width) */
export function tankTextures(factory: TextureFactory, lidWidth: number): TankTextures {
  const t = factory.atlas('tank', [
    { key: 'tank/lid', build: () => lid(lidWidth), frame: new Rectangle(-1, -6, lidWidth + 2, TANK_LID_H + 7) },
    { key: 'tank/latch', build: latch, frame: new Rectangle(-23, -7, 30, 14) },
    { key: 'tank/aerator', build: aerator, frame: new Rectangle(-31, -7, 62, 8) },
    { key: 'tank/sheen', build: sheen, frame: new Rectangle(0, 0, 8, TANK_SHEEN_H) },
    { key: 'tank/diode-housing', build: diodeHousing, frame: new Rectangle(-8, -7, 16, 14) },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    lid: get('tank/lid'),
    latch: get('tank/latch'),
    aerator: get('tank/aerator'),
    sheen: get('tank/sheen'),
    diodeHousing: get('tank/diode-housing'),
  };
}
