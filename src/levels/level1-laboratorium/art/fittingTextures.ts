import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { FITTING_PALETTE as P } from './labPalette';
import { seeded } from '../view/atmosphereLooks';

/**
 * Small things hanging on the lab's walls (plan 12, H–I), atlas `fittings`:
 * - `tank/specimen-<kind>`: a specimen tank, 60×84, origin at the middle of its foot;
 * - `backdrop/feeder`: a feeding tube with pellets, 24×72, origin at the middle of its foot;
 * - `backdrop/screen`: a status screen, 9-slice (`SCREEN_SLICE`), the glass in the middle is plain;
 * - `backdrop/outer-porthole`: a porthole onto the black ocean, origin in the middle.
 */
export const SCREEN_SLICE = { x: 16, y: 10 } as const;
export type SpecimenKind = 'empty' | 'cracked' | 'plankton' | 'shadow';
const KINDS: readonly SpecimenKind[] = ['empty', 'cracked', 'plankton', 'shadow'];

export interface FittingTextures {
  tanks: Record<SpecimenKind, Texture>;
  feeder: Texture;
  screen: Texture;
  porthole: Texture;
}

function steel(g: Graphics, x: number, y: number, w: number, h: number, r = 2): Graphics {
  return g.roundRect(x, y, w, h, r).fill({ color: P.steelDark }).roundRect(x, y, w - 1, h - 1.6, r).fill({ color: P.steelLight }).roundRect(x + 1, y + 1.2, w - 2.4, h - 3, r).fill({ color: P.steel });
}

function weed(g: Graphics, x: number, base: number, h: number, lean: number): Graphics {
  g.moveTo(x, base).bezierCurveTo(x + lean, base - h * 0.4, x - lean, base - h * 0.7, x + lean * 0.6, base - h).stroke({ width: 2, color: P.weed, cap: 'round' });
  for (let i = 1; i < 4; i++) g.ellipse(x + (i % 2 ? 2.6 : -2.6), base - (h * i) / 4.2, 2.6, 1.3).fill({ color: P.weed });
  return g;
}

function tank(kind: SpecimenKind): Graphics {
  const g = new Graphics().rect(-25, -72, 50, 64).fill({ color: P.waterDark });
  const level = kind === 'cracked' ? -30 : -64;
  g.rect(-25, level, 50, -8 - level).fill({ color: P.water }).rect(-25, level, 50, 1.6).fill({ color: P.shine, alpha: 0.5 });
  // Sand and stones on the bottom, water weed.
  g.poly([-25, -8, -25, -14, -12, -17, 4, -13, 16, -16, 25, -13, 25, -8]).fill({ color: P.sand });
  g.ellipse(14, -14, 5, 3).ellipse(-17, -14, 3.5, 2.4).fill({ color: P.steelDark });
  if (kind !== 'cracked') {
    weed(g, -16, -15, 30, 5);
    weed(g, 19, -15, 21, -4);
  }
  if (kind === 'plankton') for (let i = 0; i < 14; i++) g.circle(-20 + seeded(i, 61) * 40, -58 + seeded(i, 62) * 38, 0.9 + seeded(i, 63) * 1.1).fill({ color: P.plankton, alpha: 0.85 });
  if (kind === 'shadow') {
    // Something with too many arms, turned away.
    g.ellipse(2, -42, 9, 11).fill({ color: P.waterDark });
    for (let i = 0; i < 5; i++) g.moveTo(-5 + i * 3.5, -34).bezierCurveTo(-9 + i * 4, -26, -2 + i * 3, -24, -8 + i * 5, -18).stroke({ width: 2.4, color: P.waterDark, cap: 'round' });
  }
  if (kind === 'cracked') {
    g.moveTo(8, -56).lineTo(0, -42).lineTo(5, -36).lineTo(-6, -24).moveTo(0, -42).lineTo(-13, -46).moveTo(5, -36).lineTo(16, -32).moveTo(0, -42).lineTo(12, -44);
    g.stroke({ width: 1.1, color: P.shine, alpha: 0.75 });
    g.poly([6, -58, 11, -54, 7, -48, 2, -51]).fill({ color: P.hole });
  }
  // Gloss across the glass, seal, lid and base.
  g.poly([-20, -72, -10, -72, -25, -40, -25, -61]).fill({ color: P.shine, alpha: 0.14 }).poly([-5, -72, -2, -72, -25, -23, -25, -29]).fill({ color: P.shine, alpha: 0.1 });
  g.rect(-26, -73, 52, 66).stroke({ width: 2, color: P.steelDark, alignment: 1 });
  steel(g, -29, -82, 58, 11, 3);
  steel(g, -29, -10, 58, 10, 2);
  return g.rect(-20, -78, 8, 1.6).fill({ color: kind === 'cracked' ? P.warn : P.ok });
}

function feeder(): Graphics {
  const g = new Graphics().rect(-7, -60, 14, 52).fill({ color: P.waterDark }).rect(-7, -38, 14, 30).fill({ color: P.feedDark });
  for (let i = 0; i < 16; i++) g.circle(-5 + (i % 4) * 3.3 + (Math.floor(i / 4) % 2), -11 - Math.floor(i / 4) * 6.4 - seeded(i, 71) * 2, 1.9).fill({ color: i % 3 ? P.feed : P.feedLight });
  g.rect(-5, -58, 2.4, 48).fill({ color: P.shine, alpha: 0.2 });
  steel(g, -10, -68, 20, 10, 2);
  steel(g, -10, -10, 20, 8, 2);
  return g.poly([-4, -2, 4, -2, 6, 3, -6, 3]).fill({ color: P.steelDark });
}

function screen(): Graphics {
  const g = steel(new Graphics(), 0, 0, 48, 26, 4);
  g.roundRect(5, 4, 37, 17, 2.5).fill({ color: P.steelDark }).roundRect(6, 5.2, 35.4, 15.2, 2).fill({ color: P.screen });
  return g.circle(2.9, 13, 1).circle(44.6, 13, 1).fill({ color: P.steelDark });
}

function porthole(): Graphics {
  const g = new Graphics().circle(1, 1.6, 30).fill({ color: P.steelDark }).circle(0, 0, 29).fill({ color: P.steelLight }).circle(0.6, 0.8, 27.6).fill({ color: P.steel });
  g.circle(0, 0, 21).fill({ color: P.steelDark }).circle(0, 0, 19).fill({ color: P.hole }).circle(5, 7, 11).fill({ color: P.waterDark, alpha: 0.35 });
  g.moveTo(Math.cos(3.5) * 14.5, Math.sin(3.5) * 14.5).arc(0, 0, 14.5, 3.5, 4.5).stroke({ width: 3, color: P.shine, alpha: 0.22, cap: 'round' });
  for (let i = 0; i < 8; i++) {
    const x = Math.cos((i / 8) * Math.PI * 2 + 0.39) * 24.5;
    const y = Math.sin((i / 8) * Math.PI * 2 + 0.39) * 24.5;
    g.circle(x + 0.4, y + 0.6, 2.1).fill({ color: P.steelDark }).circle(x, y, 1.6).fill({ color: P.steelLight });
  }
  return g;
}

export function fittingTextures(factory: TextureFactory): FittingTextures {
  const t = factory.atlas('fittings', [
    ...KINDS.map((kind) => ({ key: `tank/specimen-${kind}`, build: () => tank(kind), frame: new Rectangle(-30, -83, 60, 84) })),
    { key: 'backdrop/feeder', build: feeder, frame: new Rectangle(-12, -69, 24, 73) },
    { key: 'backdrop/screen', build: screen, frame: new Rectangle(0, 0, 48, 26) },
    { key: 'backdrop/outer-porthole', build: porthole, frame: new Rectangle(-31, -31, 63, 64) },
  ]);
  const get = (k: string) => t.get(k)!;
  const tanks = {} as Record<SpecimenKind, Texture>;
  for (const kind of KINDS) tanks[kind] = get(`tank/specimen-${kind}`);
  return { tanks, feeder: get('backdrop/feeder'), screen: get('backdrop/screen'), porthole: get('backdrop/outer-porthole') };
}
