import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { SHRIMP_RADIUS } from '../../../game/entities/Shrimp';
import { TRENCH_CONSTANTS as T } from '../../../game/hazards/trenchConstants';
import { REEF as R } from '../../../game/reef/reefConstants';
import { REEF_ART as C } from './reefPalette';

/** The rest of the reef's life (plan 14 §3.2), keys `creature/...`: clam, turtle, crab, fish, pearl. */

const W = 0xffffff;

/** Lower shell: its top edge is the floor the hero sits on (0, 0 = middle of that edge). */
function clamBowl(): Graphics {
  const half = R.CLAM_W / 2;
  const deep = R.CLAM_H + 10;
  const g = new Graphics();
  g.moveTo(-half, 0).bezierCurveTo(-half, deep * 1.2, half, deep * 1.2, half, 0).closePath().fill({ color: C.clam });
  for (let i = -3; i <= 3; i++) g.moveTo(i * 3, deep * 0.82).quadraticCurveTo(i * 8, deep * 0.55, i * 9.5, 2).stroke({ width: 2, color: C.clamDark });
  g.roundRect(-half, -1, R.CLAM_W, 5, 2.5).fill({ color: C.clamInside });
  return g;
}

/** Upper shell, hinged at (0, 0), lying toward +X over the floor. */
function clamLid(): Graphics {
  const w = R.CLAM_W;
  const g = new Graphics();
  g.moveTo(0, 0).bezierCurveTo(4, -28, w - 6, -30, w, 0).closePath().fill({ color: C.clam });
  for (let i = 1; i <= 5; i++) g.moveTo(3, -2).quadraticCurveTo(i * 9, -24 + Math.abs(3 - i) * 3, i * 11.5, -3).stroke({ width: 2, color: C.clamDark });
  g.moveTo(2, -3).bezierCurveTo(8, -25, w - 9, -27, w - 2, -3).stroke({ width: 2, color: C.clamRib });
  return g;
}

/** Seen from the side, looking toward +X; (0, 0) is the middle of its back, where the hero sits. */
function turtleShell(): Graphics {
  const { w, h } = R.TURTLE;
  const half = w / 2;
  const g = new Graphics();
  g.moveTo(-half, 2).lineTo(half, 2).bezierCurveTo(half + 6, h * 1.4, half * 0.4, h * 2.2, 0, h * 2.2).bezierCurveTo(-half * 0.7, h * 2.2, -half - 8, h * 1.3, -half, 2).closePath().fill({ color: C.turtleShell });
  for (const [x, y, r] of [[-22, 14, 10], [0, 17, 12], [23, 14, 10]] as const) g.circle(x, y, r).fill({ color: C.turtle }).stroke({ width: 1.5, color: C.turtleShell });
  g.moveTo(-half + 4, h * 1.7).quadraticCurveTo(0, h * 2.55, half - 4, h * 1.7).stroke({ width: 5, color: C.turtleSkin, cap: 'round' });
  return g;
}

/** Neck and head toward +X; (0, 0) at the neck. */
function turtleHead(): Graphics {
  return new Graphics()
    .roundRect(-4, -5, 16, 11, 5)
    .fill({ color: C.turtle })
    .ellipse(15, -1, 11, 9)
    .fill({ color: C.turtleSkin })
    .circle(19, -4, 3.2)
    .fill({ color: C.eyeWhite })
    .circle(19.8, -4, 1.8)
    .fill({ color: C.eye })
    .moveTo(20, 3)
    .quadraticCurveTo(23, 4.5, 26, 2)
    .stroke({ width: 1.2, color: C.turtleShell });
}

/** A flipper, hinged at (0, 0), pointing down and back. */
function flipper(): Graphics {
  return new Graphics()
    .moveTo(5, -2)
    .bezierCurveTo(8, 12, -10, 28, -24, 30)
    .bezierCurveTo(-20, 16, -12, 2, -4, -3)
    .closePath()
    .fill({ color: C.turtle })
    .stroke({ width: 1.5, color: C.turtleShell });
}

/** The crab that drops down the chimney. */
function crabBody(): Graphics {
  const r = T.ROCK_HURT_R + 2;
  const g = new Graphics().ellipse(0, 0, r + 1, r - 2).fill({ color: C.crab }).stroke({ width: 2, color: C.crabDark });
  for (const x of [-6, 6]) g.circle(x, -r + 3, 4).fill({ color: C.eyeWhite }).circle(x, -r + 3.5, 2).fill({ color: C.eye });
  return g.moveTo(-6, 6).quadraticCurveTo(0, 9, 6, 6).stroke({ width: 2, color: C.crabDark, cap: 'round' }).circle(-7, -1, 2).circle(8, 1, 1.5).fill({ color: C.crabDark, alpha: 0.6 });
}

/** A leg pair and a claw of one side (+X), hinged at (0, 0). */
function crabClaw(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 3; i++) g.moveTo(0, i * 4 - 2).quadraticCurveTo(10, i * 7 - 9, 14, i * 9 - 3).stroke({ width: 2.5, color: C.crabDark, cap: 'round' });
  return g.circle(12, -11, 6).fill({ color: C.crab }).stroke({ width: 1.5, color: C.crabDark }).poly([12, -12, 21, -17, 19, -8]).fill({ color: C.crabDark });
}

function shrimp(): Graphics {
  const r = SHRIMP_RADIUS;
  const g = new Graphics();
  for (let i = 0; i < 5; i++) g.circle(-r + 2 + i * 4.2, Math.sin((i / 4) * Math.PI) * -3, r - 3 - i * 0.9).fill({ color: i % 2 ? C.shrimpDark : C.shrimp });
  g.poly([r + 2, 1, r + 8, -4, r + 7, 5]).fill({ color: C.shrimp });
  g.circle(-r + 1, -2, 1.5).fill({ color: C.eye });
  g.moveTo(-r, -3).quadraticCurveTo(-r - 2, -10, -r + 8, -10).stroke({ width: 1, color: C.shrimp });
  for (let i = 0; i < 3; i++) g.moveTo(-4 + i * 4, 3).lineTo(-6 + i * 4, 8).stroke({ width: 1, color: C.shrimpDark });
  return g;
}

/** Spines of the lionfish, round a fish of radius `r` (they reach 4 px past it). Crimson: it hurts. */
function lionFan(r: number): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tip = r + 4;
    g.poly([Math.cos(a - 0.14) * r * 0.55, Math.sin(a - 0.14) * r * 0.55, Math.cos(a) * tip, Math.sin(a) * tip, Math.cos(a + 0.14) * r * 0.55, Math.sin(a + 0.14) * r * 0.55]).fill({ color: C.hazard });
    g.circle(Math.cos(a) * tip, Math.sin(a) * tip, 1.3).fill({ color: C.hazardTip });
  }
  return g;
}

function lionBody(r: number): Graphics {
  const g = new Graphics().ellipse(0, 0, r * 0.82, r * 0.68).fill({ color: C.hazardDark });
  for (const x of [-0.45, -0.1, 0.25]) g.moveTo(x * r, -r * 0.55).quadraticCurveTo((x + 0.12) * r, 0, x * r, r * 0.55).stroke({ width: 2.5, color: C.lionStripe });
  g.circle(r * 0.45, -r * 0.18, r * 0.2).fill({ color: C.eyeWhite }).circle(r * 0.5, -r * 0.16, r * 0.1).fill({ color: C.eye });
  g.moveTo(r * 0.22, -r * 0.45).lineTo(r * 0.68, -r * 0.32).stroke({ width: 2.5, color: C.eye, cap: 'round' });
  return g;
}

function pearl(): Graphics {
  return new Graphics().circle(0, 0, 9).fill({ color: C.pearl }).stroke({ width: 2, color: C.pearlRim }).circle(-3, -3, 2.5).fill({ color: W });
}

function bubble(): Graphics {
  return new Graphics().circle(0, 0, 8).fill({ color: C.bubble, alpha: 0.18 }).stroke({ width: 1.6, color: C.bubble }).circle(-3, -3, 2).fill({ color: W });
}

/** A small arrow pointing toward +X. */
function arrow(): Graphics {
  return new Graphics().poly([12, 0, -7, -9, -2, 0, -7, 9]).fill({ color: W });
}

/** The probe of the depths that brought the hero here, side on; (0, 0) is its middle. */
function probe(): Graphics {
  return new Graphics()
    .ellipse(0, 0, 34, 20)
    .fill({ color: 0x5b6b7e })
    .ellipse(-4, -6, 24, 9)
    .fill({ color: 0x7d8ea3 })
    .roundRect(18, -5, 22, 8, 3)
    .fill({ color: 0x3d4a5a })
    .circle(-16, -2, 9)
    .fill({ color: C.lamp })
    .circle(-18, -4, 3)
    .fill({ color: W })
    .circle(-16, -2, 9)
    .stroke({ width: 3, color: 0x94a3b8 })
    .rect(-6, -20, 5, 7)
    .fill({ color: 0x3d4a5a })
    .moveTo(6, -18)
    .lineTo(13, -3)
    .lineTo(5, 5)
    .lineTo(15, 17)
    .stroke({ width: 2, color: 0x0f172a })
    .roundRect(-12, 15, 34, 5, 2)
    .fill({ color: 0xfb923c });
}

/** The shadow of a ship seen from below, with its keel. */
function hull(): Graphics {
  return new Graphics()
    .moveTo(-260, -40)
    .lineTo(230, -40)
    .bezierCurveTo(200, 30, 90, 62, -40, 62)
    .bezierCurveTo(-160, 62, -230, 20, -260, -40)
    .closePath()
    .fill({ color: 0xffffff })
    .rect(-60, 58, 130, 14)
    .fill({ color: 0xffffff })
    .rect(-10, -90, 40, 52)
    .fill({ color: 0xffffff });
}

export interface LifeTextures {
  probe: Texture;
  hull: Texture;
  clamBowl: Texture;
  clamLid: Texture;
  turtleShell: Texture;
  turtleHead: Texture;
  flipper: Texture;
  crabBody: Texture;
  crabClaw: Texture;
  shrimp: Texture;
  pearl: Texture;
  bubble: Texture;
  arrow: Texture;
  lionFan(r: number): Texture;
  lionBody(r: number): Texture;
}

export function lifeTextures(factory: TextureFactory): LifeTextures {
  const c = R.CLAM_W;
  const t = R.TURTLE.w / 2;
  const square = (half: number) => new Rectangle(-half, -half, half * 2, half * 2);
  return {
    probe: factory.bake('creature/probe', probe, new Rectangle(-37, -23, 80, 46)),
    hull: factory.bake('creature/ship-shadow', hull, new Rectangle(-262, -92, 494, 166)),
    clamBowl: factory.bake('creature/clam-bowl', clamBowl, new Rectangle(-c / 2 - 2, -4, c + 4, R.CLAM_H + 22)),
    clamLid: factory.bake('creature/clam-lid', clamLid, new Rectangle(-3, -27, c + 6, 30)),
    turtleShell: factory.bake('creature/turtle-shell', turtleShell, new Rectangle(-t - 8, -2, t * 2 + 16, R.TURTLE.h * 2.7)),
    turtleHead: factory.bake('creature/turtle-head', turtleHead, new Rectangle(-6, -12, 34, 24)),
    flipper: factory.bake('creature/turtle-flipper', flipper, new Rectangle(-27, -6, 36, 39)),
    crabBody: factory.bake('creature/crab-body', crabBody, square(22)),
    crabClaw: factory.bake('creature/crab-claw', crabClaw, new Rectangle(-3, -20, 26, 40)),
    shrimp: factory.bake('creature/shrimp', shrimp, new Rectangle(-SHRIMP_RADIUS - 5, -13, SHRIMP_RADIUS * 2 + 16, 23)),
    pearl: factory.bake('creature/pearl', pearl, square(11)),
    bubble: factory.bake('creature/bubble', bubble, square(10)),
    arrow: factory.bake('creature/arrow', arrow, square(13)),
    lionFan: (r) => factory.bake(`creature/lionfish-fan-${r}`, () => lionFan(r), square(r + 7)),
    lionBody: (r) => factory.bake(`creature/lionfish-body-${r}`, () => lionBody(r), square(r)),
  };
}
