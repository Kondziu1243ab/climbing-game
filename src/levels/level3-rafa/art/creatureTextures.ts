import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { REEF } from '../../../game/reef/reefConstants';
import { MORAY } from '../../../game/moray/morayConstants';
import { REEF_ART as C } from './reefPalette';

/**
 * Creatures of the reef (plan 14 §3), keys `creature/...`: the pufferfish (no spikes: it never
 * hurts), and the moray as parts for `MorayRig` (a tapered body strip, head, lower jaw, eye).
 */

/** The moray's body strip: head end at x 0, the tail to the right. */
export const MORAY_BODY = { length: 256, height: 48 } as const;

function puffer(big: boolean): Graphics {
  const r = big ? REEF.PUFF_R : REEF.PUFF_CALM_R;
  const k = r / REEF.PUFF_R;
  const g = new Graphics();
  // Tail and side fins.
  g.poly([-r + 2, 0, -r - 14 * k - 3, -11 * k - 2, -r - 14 * k - 3, 11 * k + 2]).fill({ color: C.pufferFin });
  g.ellipse(-r * 0.15, r * 0.52, r * 0.34, r * 0.17).fill({ color: C.pufferFin });
  g.circle(0, 0, r).fill({ color: C.puffer });
  g.ellipse(0, r * 0.36, r * 0.78, r * 0.55).fill({ color: C.pufferBelly });
  for (let i = 0; i < 7; i++) g.circle(-r * 0.6 + i * r * 0.2, -r * (0.55 + 0.12 * (i % 2)), r * 0.07 + 0.5).fill({ color: C.pufferDark, alpha: 0.6 });
  for (const side of [-1, 1]) {
    const x = side * r * 0.36;
    g.circle(x, -r * 0.18, r * 0.24 + 1).fill({ color: C.eyeWhite });
    g.circle(x + r * 0.05, -r * 0.15, r * 0.12 + 0.6).fill({ color: C.eye });
    if (big) g.moveTo(x - side * r * 0.24, -r * 0.55).lineTo(x + side * r * 0.2, -r * 0.42).stroke({ width: 2.5, color: C.pufferDark, cap: 'round' });
  }
  if (big) g.circle(0, r * 0.2, r * 0.11).fill({ color: C.pufferDark });
  else g.ellipse(0, r * 0.3, r * 0.2, r * 0.07).fill({ color: C.pufferDark });
  g.circle(0, 0, r - 0.75).stroke({ width: 1.5, color: C.pufferDark, alpha: 0.7 });
  return g;
}

/** Width of the body along its length (0 = neck, 1 = tip of the tail). */
const girth = (t: number): number => MORAY.HEAD_R * 0.98 * (1 - t ** 1.7) + 1.5;

function morayBody(): Graphics {
  const { length, height } = MORAY_BODY;
  const mid = height / 2;
  const top: number[] = [];
  const bottom: number[] = [];
  const fin: number[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = t * length;
    top.push(x, mid - girth(t));
    bottom.unshift(x, mid + girth(t));
    fin.push(x, mid - girth(t) - 5 * Math.sin(Math.min(1, t * 1.2) * Math.PI) - (i % 2));
  }
  const g = new Graphics();
  for (let i = 32; i >= 0; i--) fin.push((i / 32) * length, mid - girth(i / 32) + 3);
  g.poly(fin).fill({ color: C.morayFin });
  g.poly([...top, ...bottom]).fill({ color: C.moray });
  const belly: number[] = [];
  for (let i = 0; i <= 24; i++) belly.push((i / 32) * length, mid + girth(i / 32) * 0.35);
  for (let i = 24; i >= 0; i--) belly.push((i / 32) * length, mid + girth(i / 32) * 0.92);
  g.poly(belly).fill({ color: C.morayBelly, alpha: 0.75 });
  for (let i = 0; i < 40; i++) {
    const t = ((i * 0.618) % 1) * 0.9;
    const y = mid + ((((i * 0.414) % 1) - 0.65) * girth(t) * 1.3);
    g.circle(6 + t * length, y, 1.2 + (1 - t) * 2.4).fill({ color: C.morayDark, alpha: 0.75 });
  }
  return g;
}

/** Skull and upper jaw, looking toward +X; (0, 0) is the middle of the head. */
function morayHead(): Graphics {
  const R = MORAY.HEAD_R;
  const g = new Graphics();
  g.moveTo(-R * 1.1, -R * 0.95).bezierCurveTo(-R * 0.2, -R * 1.35, R * 0.7, -R * 0.95, R * 1.55, -R * 0.3).lineTo(R * 1.5, -R * 0.02).lineTo(-R * 0.1, R * 0.12).lineTo(-R * 1.1, R * 0.95).closePath().fill({ color: C.moray });
  for (let i = 0; i < 6; i++) g.poly([R * 0.2 + i * R * 0.22, -R * 0.02, R * 0.31 + i * R * 0.22, R * 0.3, R * 0.4 + i * R * 0.22, -R * 0.04]).fill({ color: C.tooth });
  g.circle(R * 1.3, -R * 0.45, 2).fill({ color: C.morayDark });
  for (const [x, y, r] of [[-R * 0.55, -R * 0.55, 3], [-R * 0.1, -R * 0.85, 2], [R * 0.75, -R * 0.55, 2]]) g.circle(x, y, r).fill({ color: C.morayDark, alpha: 0.75 });
  g.circle(R * 0.25, -R * 0.55, 6).fill({ color: C.morayDark });
  return g;
}

/** Lower jaw, hinged at (0, 0). */
function morayJaw(): Graphics {
  const R = MORAY.HEAD_R;
  const g = new Graphics();
  g.moveTo(-R * 0.5, 0).lineTo(R * 1.4, R * 0.1).bezierCurveTo(R * 1.1, R * 0.6, R * 0.2, R * 0.85, -R * 0.6, R * 0.7).closePath().fill({ color: C.moray });
  g.moveTo(-R * 0.3, R * 0.05).lineTo(R * 1.25, R * 0.14).stroke({ width: 3, color: C.mouth });
  for (let i = 0; i < 5; i++) g.poly([R * 0.3 + i * R * 0.22, R * 0.12, R * 0.4 + i * R * 0.22, -R * 0.18, R * 0.48 + i * R * 0.22, R * 0.14]).fill({ color: C.tooth });
  g.ellipse(R * 0.2, R * 0.55, R * 0.6, R * 0.16).fill({ color: C.morayBelly, alpha: 0.6 });
  return g;
}

function morayEye(): Graphics {
  return new Graphics().circle(0, 0, 4.5).fill({ color: C.morayEye }).ellipse(0, 0, 1.3, 3.6).fill({ color: C.eye });
}

/** A burrow: a dark hole in a lumpy collar of rock, its lip worn smooth by the moray. */
function burrow(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.circle(Math.cos(a) * 24, Math.sin(a) * 28, 6 + ((i * 5) % 4)).fill({ color: i % 2 ? C.burrowRock : C.burrowRockDark });
  }
  return g.ellipse(0, 0, 23, 27).fill({ color: C.burrowRim }).ellipse(0, 1, 20, 24).fill({ color: C.burrow }).ellipse(-2, -22, 11, 2).fill({ color: C.tooth, alpha: 0.3 });
}

/** A niche to hide in: a hollow with a pale, overgrown brow and weed hanging from it. */
function niche(w: number, h: number): Graphics {
  const g = new Graphics().roundRect(3, 8, w - 6, h - 8, 30).fill({ color: C.nicheDark, alpha: 0.4 });
  const n = Math.round(w / 7);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = 4 + t * (w - 8);
    const y = 16 - Math.sin(t * Math.PI) * 10;
    g.circle(x, y, 5 + ((i * 7) % 4)).fill({ color: i % 3 ? C.niche : C.nicheDark });
    const len = 8 + ((i * 13) % 17) + (t < 0.2 || t > 0.8 ? h * 0.4 : 0);
    g.moveTo(x, y).quadraticCurveTo(x + (i % 2 ? 4 : -4), y + len * 0.6, x, Math.min(h - 3, y + len)).stroke({ width: 3, color: C.niche, alpha: 0.75, cap: 'round' });
  }
  return g;
}

/** The collar the people of the lab left on it: a band across the neck, its long side upright. */
function collar(): Graphics {
  const h = MORAY.HEAD_R * 2;
  return new Graphics()
    .roundRect(-5, -h / 2, 10, h, 4)
    .fill({ color: C.collarBand })
    .roundRect(-5, -h / 2, 3, h, 2)
    .fill({ color: C.tooth, alpha: 0.35 })
    .circle(0, -h * 0.22, 3.5)
    .fill({ color: C.burrow });
}

/** A soft white dot: lamps, smoke, glows. */
function puff(): Graphics {
  const g = new Graphics();
  for (let i = 8; i >= 1; i--) g.circle(0, 0, i * 4).fill({ color: 0xffffff, alpha: 0.11 });
  return g;
}

/** Cracks running out of one point of the roof. */
function web(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const r = 26 + ((i * 7) % 5) * 5;
    g.moveTo(0, 0)
      .lineTo(Math.cos(a + 0.25) * r * 0.5, Math.sin(a + 0.25) * r * 0.5)
      .lineTo(Math.cos(a) * r, Math.sin(a) * r)
      .stroke({ width: 3, color: 0xffffff, cap: 'round', join: 'round' });
    const side = a - 0.35;
    g.moveTo(Math.cos(a + 0.25) * r * 0.5, Math.sin(a + 0.25) * r * 0.5).lineTo(Math.cos(side) * r * 0.75, Math.sin(side) * r * 0.75).stroke({ width: 1.5, color: 0xffffff, cap: 'round' });
  }
  return g.circle(0, 0, 4).fill({ color: 0xffffff });
}

export interface CreatureTextures {
  collar: Texture;
  /** A soft white dot, radius 32 at scale 1. */
  puff: Texture;
  web: Texture;
  star: Texture;
  puffer: Texture;
  pufferBig: Texture;
  morayBody: Texture;
  morayHead: Texture;
  morayJaw: Texture;
  morayEye: Texture;
  burrow: Texture;
  niche(w: number, h: number): Texture;
  /** A white ring, radius 50 at scale 1. */
  ring: Texture;
  /** A white 16×4 dash of a warning line. */
  dash: Texture;
}

export function creatureTextures(factory: TextureFactory): CreatureTextures {
  const R = MORAY.HEAD_R;
  const P = REEF.PUFF_R;
  return {
    collar: factory.bake('creature/moray-collar', collar, new Rectangle(-6, -R - 1, 12, R * 2 + 2)),
    puff: factory.bake('creature/puff', puff, new Rectangle(-32, -32, 64, 64)),
    web: factory.bake('creature/roof-web', web, new Rectangle(-50, -50, 100, 100)),
    star: factory.bake('creature/star', () => new Graphics().star(0, 0, 5, 7, 3).fill({ color: C.stars }), new Rectangle(-8, -8, 16, 16)),
    puffer: factory.bake('creature/puffer', () => puffer(false), new Rectangle(-34, -18, 52, 36)),
    pufferBig: factory.bake('creature/puffer-big', () => puffer(true), new Rectangle(-P - 20, -P - 2, P * 2 + 24, P * 2 + 4)),
    morayBody: factory.bake('creature/moray-body', morayBody, new Rectangle(0, 0, MORAY_BODY.length, MORAY_BODY.height)),
    morayHead: factory.bake('creature/moray-head', morayHead, new Rectangle(-R * 1.3, -R * 1.45, R * 3, R * 2.6)),
    morayJaw: factory.bake('creature/moray-jaw', morayJaw, new Rectangle(-R * 0.7, -R * 0.3, R * 2.2, R * 1.2)),
    morayEye: factory.bake('creature/moray-eye', morayEye, new Rectangle(-6, -6, 12, 12)),
    burrow: factory.bake('creature/burrow', burrow, new Rectangle(-31, -35, 62, 70)),
    niche: (w, h) => factory.bake(`creature/niche-${w}x${h}`, () => niche(w, h), new Rectangle(-4, -4, w + 8, h + 8)),
    ring: factory.bake('creature/ring', () => new Graphics().circle(0, 0, 50).stroke({ width: 3, color: 0xffffff }), new Rectangle(-53, -53, 106, 106)),
    dash: factory.bake('creature/dash', () => new Graphics().roundRect(-8, -2, 16, 4, 2).fill({ color: 0xffffff }), new Rectangle(-8, -2, 16, 4)),
  };
}
