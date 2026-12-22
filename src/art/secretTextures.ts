import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { SecretKind } from '../game/level/LevelDef';
import { SECRET_PALETTE as C } from './palette';
import type { TextureFactory } from './TextureFactory';

/** The things hidden in the levels, keys `secret/<kind>`; (0, 0) is the middle. */

/** A torn-off tag of another ABYSS specimen. */
function tag(): Graphics {
  return new Graphics()
    .poly([-10, -7, 7, -9, 11, -2, 8, 8, -9, 9, -12, 1])
    .fill({ color: C.steel })
    .circle(-7, -3, 2.2)
    .fill({ color: C.dark })
    .rect(-3, -3, 10, 2.2)
    .fill({ color: C.dark })
    .rect(-6, 2.5, 12, 2.2)
    .fill({ color: C.alarm });
}

/** An open book. */
function log(): Graphics {
  return new Graphics()
    .poly([-13, -6, 0, -3, 13, -6, 13, 7, 0, 10, -13, 7])
    .fill({ color: C.leather })
    .poly([-11, -4, -1, -1, -1, 7, -11, 5])
    .fill({ color: C.paper })
    .poly([11, -4, 1, -1, 1, 7, 11, 5])
    .fill({ color: C.paper });
}

function compass(): Graphics {
  return new Graphics()
    .circle(0, -10, 2.5)
    .stroke({ width: 1.6, color: C.brass })
    .circle(0, 1, 10)
    .fill({ color: C.brass })
    .circle(0, 1, 7.5)
    .fill({ color: C.paper })
    .poly([0, -5, 2.4, 1, -2.4, 1])
    .fill({ color: C.alarm })
    .poly([0, 7, 2.4, 1, -2.4, 1])
    .fill({ color: C.dark });
}

function bell(): Graphics {
  return new Graphics()
    .rect(-2, -12, 4, 4)
    .fill({ color: C.brass })
    .moveTo(-10, 7)
    .bezierCurveTo(-7, -2, -8, -9, 0, -9)
    .bezierCurveTo(8, -9, 7, -2, 10, 7)
    .closePath()
    .fill({ color: C.brass })
    .rect(-12, 6, 24, 3)
    .fill({ color: C.brassDark })
    .circle(0, 11, 2.5)
    .fill({ color: C.brassDark })
    .ellipse(-3.5, -3, 1.6, 4)
    .fill({ color: C.paper, alpha: 0.7 });
}

function pearl(): Graphics {
  return new Graphics()
    .circle(0, 0, 9)
    .fill({ color: C.pearlRim })
    .circle(0, 0, 7)
    .fill({ color: C.pearl })
    .circle(-2.5, -2.5, 2.2)
    .fill({ color: 0xffffff });
}

function glow(): Graphics {
  const g = new Graphics();
  for (let i = 6; i >= 1; i--) g.circle(0, 0, i * 4).fill({ color: 0xffffff, alpha: 0.1 });
  return g;
}

export function secretTextures(factory: TextureFactory): { items: Record<SecretKind, Texture>; glow: Texture } {
  const frame = new Rectangle(-15, -15, 30, 30);
  const bake = (kind: SecretKind, build: () => Graphics) => factory.bake(`secret/${kind}`, build, frame);
  return {
    items: { tag: bake('tag', tag), log: bake('log', log), compass: bake('compass', compass), bell: bake('bell', bell), pearl: bake('pearl', pearl) },
    glow: factory.bake('secret/glow', glow, new Rectangle(-24, -24, 48, 48)),
  };
}
