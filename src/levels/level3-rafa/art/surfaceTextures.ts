import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { REEF_ART } from './reefPalette';

/**
 * Rock of the reef (plan 14 §1), keys `reef/...`. Drawn in greys and tinted per place by the view:
 * the body takes the rock colour, the cap the crust colour (the one mark of a hold). Tiles wrap.
 * A drawing in `assets/drawn/reef/*.svg` with the same frame replaces any key.
 */
export const REEF_TILE = 96;
/** The pale, rough top: `above` px over the surface it marks. */
export const CAP = { h: 16, above: 4 } as const;
/** The ragged side of a wall: this wide, `inside` px of it over the rock. */
export const FACE = { w: 16, inside: 12 } as const;

const GREY = { base: 0xc4c4c4, light: 0xf2f2f2, dark: 0x848484, deep: 0x5a5a5a } as const;
const rand = (i: number, s = 0): number => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Porous limestone: pits and pale flecks, all clear of the edges so the tile wraps. */
function rockTile(): Graphics {
  const g = new Graphics().rect(0, 0, REEF_TILE, REEF_TILE).fill({ color: GREY.base });
  for (let i = 0; i < 26; i++) {
    const r = 1.5 + rand(i, 1) * 4;
    const x = 7 + rand(i, 2) * (REEF_TILE - 14);
    const y = 7 + rand(i, 3) * (REEF_TILE - 14);
    g.ellipse(x, y, r, r * 0.75).fill({ color: GREY.dark, alpha: 0.55 });
    g.ellipse(x, y + r * 0.45, r * 0.8, r * 0.35).fill({ color: GREY.light, alpha: 0.35 });
  }
  for (let i = 0; i < 30; i++) g.circle(4 + rand(i, 4) * (REEF_TILE - 8), 4 + rand(i, 5) * (REEF_TILE - 8), 1).fill({ color: GREY.light, alpha: 0.5 });
  return g;
}

/** Wet and smooth: soft hollows and a few short slanting glints, clear of the edges so it tiles. */
function slickTile(): Graphics {
  const t = REEF_TILE;
  const g = new Graphics().rect(0, 0, t, t).fill({ color: GREY.base });
  for (let i = 0; i < 7; i++) g.ellipse(18 + rand(i, 31) * (t - 36), 14 + rand(i, 32) * (t - 28), 10 + rand(i, 33) * 8, 6 + rand(i, 34) * 7).fill({ color: GREY.dark, alpha: 0.28 });
  for (let i = 0; i < 5; i++) {
    const x = 8 + rand(i, 35) * (t - 30);
    const y = 24 + rand(i, 36) * (t - 34);
    const len = 8 + rand(i, 37) * 10;
    g.moveTo(x, y).lineTo(x + len * 0.6, y - len).stroke({ width: 2.4 - (i % 2), color: GREY.light, alpha: 0.75, cap: 'round' });
  }
  return g;
}

/** Depth of a wall: nothing at its face, dark away from it (to the right of x 0). */
function depthStrip(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 32; i++) g.rect(i, 0, 1, 8).fill({ color: 0x000000, alpha: (i / 31) * 0.65 });
  return g;
}

/** A clump of growth on a wall: rounded lumps and a few short stalks. Tinted by the view. */
function growth(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 8; i++) g.circle(rand(i, 41) * 16 - 8, rand(i, 42) * 30 - 15, 3 + rand(i, 43) * 5).fill({ color: i % 3 ? GREY.base : GREY.light });
  for (let i = 0; i < 4; i++) {
    const y = i * 9 - 14;
    g.moveTo(0, y).quadraticCurveTo(9, y - 2, 11 + rand(i, 44) * 4, y - 9).stroke({ width: 2.5, color: GREY.light, cap: 'round' });
  }
  return g;
}

function capStrip(): Graphics {
  const g = new Graphics().rect(0, CAP.above, REEF_TILE, 6).fill({ color: GREY.light });
  for (let i = 0; i < 12; i++) {
    const x = 4 + i * 8;
    g.circle(x, CAP.above + 1, 3 + rand(i, 7) * 1.2).fill({ color: GREY.light });
    g.ellipse(x + 3, CAP.above + 7, 4, 2 + rand(i, 8) * 3).fill({ color: GREY.base, alpha: 0.9 });
  }
  return g;
}

function faceStrip(): Graphics {
  const g = new Graphics().rect(0, 0, FACE.inside, REEF_TILE).fill({ color: GREY.base });
  for (let i = 0; i < 8; i++) {
    const y = 6 + i * 12;
    g.ellipse(FACE.inside - 1, y, 3 + rand(i, 9) * 2.5, 7).fill({ color: GREY.base });
  }
  g.rect(0, 0, 2, REEF_TILE).fill({ color: GREY.deep, alpha: 0.25 });
  return g;
}

/** A small rock ledge of its own size: a rounded belly hanging under the line it is stood on. */
function boulder(w: number, h: number, variant: number): Graphics {
  const pts: number[] = [0, 2, w, 2, w - 1, h * 0.55];
  const n = Math.max(3, Math.round(w / 22));
  for (let i = n; i >= 0; i--) pts.push(3 + ((w - 6) * i) / n, h + (i % 2 ? 6 : 1) + rand(i, variant + 11) * 5);
  pts.push(1, h * 0.55);
  const g = new Graphics().poly(pts).fill({ color: GREY.base });
  g.rect(2, h * 0.55, w - 4, h * 0.25).fill({ color: GREY.dark, alpha: 0.35 });
  for (let i = 0; i < Math.round(w / 14); i++) g.circle(6 + rand(i, variant + 12) * (w - 12), 8 + rand(i, variant + 13) * (h - 8), 1.4 + rand(i, 14) * 1.6).fill({ color: GREY.dark, alpha: 0.6 });
  return g;
}

/** A sea urchin of the size of its hit circle: spikes reach 4 px past it at most. Full colour. */
function urchin(r: number): Graphics {
  const g = new Graphics();
  const n = Math.max(14, Math.round(r / 2));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const half = Math.PI / n;
    g.poly([Math.cos(a - half) * r * 0.72, Math.sin(a - half) * r * 0.72, Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), Math.cos(a + half) * r * 0.72, Math.sin(a + half) * r * 0.72]).fill({ color: REEF_ART.hazard });
    g.circle(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3), 1).fill({ color: REEF_ART.hazardTip });
  }
  g.circle(0, 0, r * 0.8).fill({ color: REEF_ART.hazardDark });
  g.circle(0, 0, r * 0.8).stroke({ width: 2, color: REEF_ART.hazard });
  for (let i = 0; i < 12; i++) {
    const a = rand(i, r) * Math.PI * 2;
    const d = rand(i, r + 1) * r * 0.6;
    g.moveTo(Math.cos(a) * d, Math.sin(a) * d).lineTo(Math.cos(a) * (d + r * 0.22), Math.sin(a) * (d + r * 0.22)).stroke({ width: 1.6, color: REEF_ART.hazard, cap: 'round' });
  }
  return g;
}

/** The foot of an anemone, `w` wide, over its bounce pad (top at y 0). */
function anemoneFoot(w: number): Graphics {
  const g = new Graphics();
  g.roundRect(0, 4, w, 14, 7).fill({ color: REEF_ART.anemoneDark });
  g.roundRect(3, 3, w - 6, 7, 3.5).fill({ color: REEF_ART.anemone, alpha: 0.7 });
  return g;
}

/** One soft tentacle, rooted at (0, 0) and pointing up. */
function tentacle(): Graphics {
  const g = new Graphics();
  g.moveTo(-3.5, 0).quadraticCurveTo(-4, -9, -2.5, -15).arc(0, -15, 2.5, Math.PI, 0).quadraticCurveTo(4, -9, 3.5, 0).closePath().fill({ color: REEF_ART.anemone });
  g.circle(0, -15, 2.6).fill({ color: REEF_ART.anemoneTip });
  return g;
}

export interface ReefSurfaceTextures {
  rock: Texture;
  slick: Texture;
  cap: Texture;
  face: Texture;
  tentacle: Texture;
  depth: Texture;
  growth: Texture;
  boulder(w: number, h: number, variant: number): Texture;
  urchin(r: number): Texture;
  foot(w: number): Texture;
}

export function reefSurfaceTextures(factory: TextureFactory): ReefSurfaceTextures {
  return {
    rock: factory.bake('reef/tile-rock', rockTile, new Rectangle(0, 0, REEF_TILE, REEF_TILE)),
    slick: factory.bake('reef/tile-slick', slickTile, new Rectangle(0, 0, REEF_TILE, REEF_TILE)),
    cap: factory.bake('reef/cap', capStrip, new Rectangle(0, 0, REEF_TILE, CAP.h)),
    face: factory.bake('reef/face', faceStrip, new Rectangle(0, 0, FACE.w, REEF_TILE)),
    tentacle: factory.bake('reef/tentacle', tentacle, new Rectangle(-5, -19, 10, 19)),
    depth: factory.bake('reef/depth', depthStrip, new Rectangle(0, 0, 32, 8)),
    growth: factory.bake('reef/growth', growth, new Rectangle(-16, -24, 36, 48)),
    boulder: (w, h, v) => factory.bake(`reef/boulder-${w}x${h}-${v}`, () => boulder(w, h, v), new Rectangle(0, 0, w, h + 12)),
    urchin: (r) => factory.bake(`reef/urchin-${r}`, () => urchin(r), new Rectangle(-r - 5, -r - 5, (r + 5) * 2, (r + 5) * 2)),
    foot: (w) => factory.bake(`reef/anemone-${w}`, () => anemoneFoot(w), new Rectangle(0, 0, w, 20)),
  };
}
