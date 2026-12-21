import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { SURFACE_ART } from './trenchPalette';

/**
 * The rock of the Abyss (plan 12 C), keys `trench/...`. Two stones that never look alike: what holds
 * is porous, mottled rock with a pale rough crust on top; what does not is smooth black basalt. No
 * outlines. Small pieces are drawn for their own size (the outline ragged just around the collider),
 * big ones tile a plain face and hang a ragged strip along their open sides. Origin = the top-left
 * corner of the collider (tiles and strips: their own corner).
 */
export const BASALT_TILE = { w: 128, h: 256 } as const;
export const POROUS_TILE = 96;
/** The strip along an open face: 16 wide, `x` 0..12 inside the rock, the rest juts into the open. */
export const FACE_STRIP = { w: 16, h: 128, inside: 12 } as const;
/** The crust along the top of a grippy shelf: 96×12, `y` 0 is the collider's top. */
export const CRUST_STRIP = { w: 96, h: 12, above: 3 } as const;
export const BOULDER_VARIANTS = 3;

const R = SURFACE_ART.rock;
const B = SURFACE_ART.basalt;

export interface RockTextures {
  basalt: Texture;
  porous: Texture;
  face: Texture;
  crust: Texture;
  /** A faint vein of mineral, about 30×90, centred. */
  vein: Texture;
  /** A grippy rock of this size (one of `BOULDER_VARIANTS` shapes). */
  boulder(w: number, h: number, variant: number): Texture;
  /** A slick basalt column of this size. */
  column(w: number, h: number): Texture;
}

/** Points along a side, pushed out (positive) by up to `out` and pulled in by up to `into`. */
function ragged(points: number[], x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, step: number, into: number, out: number, seed: number): void {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i < n; i++) {
    const d = -into + rand(i, seed) * (into + out);
    points.push(x0 + ((x1 - x0) * i) / n + nx * d, y0 + ((y1 - y0) * i) / n + ny * d);
  }
}

function boulder(w: number, h: number, variant: number): Graphics {
  const g = new Graphics();
  const seed = 500 + variant * 17 + w * 3 + h;
  const outline: number[] = [];
  ragged(outline, 0, 0, w, 0, 0, -1, 11, 0.5, 1.5, seed);
  ragged(outline, w, 0, w, h, 1, 0, 8, 1, 4, seed + 1);
  ragged(outline, w, h, 0, h, 0, 1, 9, 1, 6, seed + 2);
  ragged(outline, 0, h, 0, 0, -1, 0, 8, 1, 4, seed + 3);
  g.poly(outline).fill({ color: R.base });
  for (let i = 0; i < Math.round((w * h) / 300) + 2; i++) {
    g.ellipse(4 + rand(i, seed + 4) * (w - 8), 4 + rand(i, seed + 5) * Math.max(2, h - 8), 3 + rand(i, seed + 6) * 7, 2 + rand(i, seed + 7) * 4).fill({ color: R.light, alpha: 0.28 });
  }
  for (let i = 0; i < Math.round((w * h) / 110) + 3; i++) {
    g.circle(3 + rand(i, seed + 8) * (w - 6), 6 + rand(i, seed + 9) * Math.max(1, h - 9), 0.6 + rand(i, seed + 10) * 1.7).fill({ color: R.dark, alpha: 0.85 });
  }
  // The underside falls into shade; the top carries a pale crust, rough to hold.
  g.poly([0, h - 5, w * 0.4, h - 7, w, h - 4, w, h + 1, 0, h + 1]).fill({ color: R.dark, alpha: 0.7 });
  const crust: number[] = outline.slice(0, (Math.max(1, Math.round(w / 11)) + 0) * 2);
  crust.push(w, 0);
  for (let x = w; x >= 0; x -= 7) crust.push(x, 4 + rand(x, seed + 11) * 3);
  g.poly(crust).fill({ color: R.crust });
  for (let x = 3, i = 0; x < w - 2; x += 5 + rand(i, seed + 12) * 4, i++) g.circle(x, 1 + rand(i, seed + 13) * 2.4, 0.8 + rand(i, seed + 14) * 1.1).fill({ color: R.grain, alpha: 0.85 });
  return g;
}

function column(w: number, h: number): Graphics {
  const g = new Graphics();
  const seed = 700 + w * 5 + h;
  const outline: number[] = [0, 0, w, 0];
  ragged(outline, w, 2, w, h, 1, 0, 26, 2, 4, seed);
  ragged(outline, w, h, 0, h, 0, 1, 9, 0, 9, seed + 1);
  ragged(outline, 0, h, 0, 2, -1, 0, 26, 2, 4, seed + 2);
  g.poly(outline).fill({ color: B.base });
  // Long smooth facets: nothing to hold on to.
  g.poly([w * 0.12, 0, w * 0.34, 0, w * 0.3, h - 6, w * 0.16, h]).fill({ color: B.facet });
  g.poly([w * 0.66, 0, w * 0.82, 0, w * 0.86, h - 2, w * 0.68, h - 10]).fill({ color: B.facet, alpha: 0.6 });
  g.moveTo(w * 0.2, 3).lineTo(w * 0.22, h * 0.62).stroke({ width: 1.4, color: B.sheen, alpha: 0.8 });
  g.moveTo(w * 0.5, 0).lineTo(w * 0.47, h * 0.4).lineTo(w * 0.52, h).stroke({ width: 1, color: B.seam });
  return g;
}

function basalt(): Graphics {
  const g = new Graphics();
  const { w, h } = BASALT_TILE;
  g.rect(0, 0, w, h).fill({ color: B.base });
  // Columns with joints that meet themselves at the tile's ends.
  for (const [i, x] of [10, 34, 57, 85, 108].entries()) {
    const mid = x + (rand(i, 601) - 0.5) * 12;
    g.poly([x + 3, 0, x + 12, 0, mid + 11, h / 2, x + 12, h, x + 3, h, mid + 3, h / 2]).fill({ color: B.facet, alpha: 0.35 + rand(i, 602) * 0.4 });
    g.moveTo(x, 0).lineTo(mid, h / 2).lineTo(x, h).stroke({ width: 1.2, color: B.seam, alpha: 0.9 });
    const at = 30 + rand(i, 603) * (h - 60);
    g.moveTo(x - 6, at).lineTo(x + 14, at + 4).stroke({ width: 1, color: B.seam, alpha: 0.7 });
  }
  return g;
}

function porous(): Graphics {
  const g = new Graphics();
  const s = POROUS_TILE;
  g.rect(0, 0, s, s).fill({ color: R.base });
  for (let i = 0; i < 14; i++) g.ellipse(12 + rand(i, 611) * (s - 24), 12 + rand(i, 612) * (s - 24), 4 + rand(i, 613) * 8, 3 + rand(i, 614) * 5).fill({ color: R.light, alpha: 0.25 });
  for (let i = 0; i < 40; i++) g.circle(4 + rand(i, 615) * (s - 8), 4 + rand(i, 616) * (s - 8), 0.7 + rand(i, 617) * 1.8).fill({ color: R.dark, alpha: 0.85 });
  return g;
}

function face(): Graphics {
  const g = new Graphics();
  const { h, inside } = FACE_STRIP;
  const profile = [inside, 0];
  for (let y = 12, i = 0; y < h; y += 14, i++) profile.push(inside - 3 + rand(i, 621) * 7, y);
  profile.push(inside, h);
  g.poly([0, 0, ...profile, 0, h]).fill({ color: B.base });
  g.poly([...profile, inside - 5, h, inside - 6, h / 2, inside - 5, 0]).fill({ color: B.facet, alpha: 0.9 });
  g.moveTo(inside - 6, 8).lineTo(inside - 5, h * 0.4).moveTo(inside - 7, h * 0.55).lineTo(inside - 6, h - 12).stroke({ width: 1, color: B.sheen, alpha: 0.7 });
  return g;
}

function crust(): Graphics {
  const g = new Graphics();
  const { w, above } = CRUST_STRIP;
  const top = [0, above];
  for (let x = 8, i = 0; x < w; x += 9, i++) top.push(x, above - rand(i, 631) * 2.4);
  top.push(w, above, w, above + 5);
  for (let x = w - 8, i = 0; x > 0; x -= 8, i++) top.push(x, above + 4 + rand(i, 632) * 4);
  top.push(0, above + 5);
  g.poly(top).fill({ color: R.crust });
  for (let x = 4, i = 0; x < w - 3; x += 6, i++) g.circle(x, above + 0.5 + rand(i, 633) * 3, 0.8 + rand(i, 634)).fill({ color: R.grain, alpha: 0.85 });
  return g;
}

function vein(): Graphics {
  const g = new Graphics();
  g.moveTo(-8, -45).lineTo(2, -22).lineTo(-3, -4).lineTo(9, 18).lineTo(4, 45).stroke({ width: 1.6, color: B.vein, alpha: 0.55, cap: 'round' });
  g.moveTo(-3, -4).lineTo(-13, 9).moveTo(9, 18).lineTo(15, 24).stroke({ width: 1, color: B.vein, alpha: 0.4, cap: 'round' });
  g.circle(2, -22, 1.6).fill({ color: B.vein, alpha: 0.7 });
  return g;
}

export function rockTextures(factory: TextureFactory): RockTextures {
  return {
    // Own textures: `TilingSprite` switches its whole source to `repeat` sampling.
    basalt: factory.bake('trench/basalt-wall', basalt, new Rectangle(0, 0, BASALT_TILE.w, BASALT_TILE.h)),
    porous: factory.bake('trench/porous-wall', porous, new Rectangle(0, 0, POROUS_TILE, POROUS_TILE)),
    face: factory.bake('trench/basalt-face', face, new Rectangle(0, 0, FACE_STRIP.w, FACE_STRIP.h)),
    crust: factory.bake('trench/rock-crust', crust, new Rectangle(0, 0, CRUST_STRIP.w, CRUST_STRIP.h)),
    vein: factory.bake('trench/vein', vein, new Rectangle(-16, -47, 32, 94)),
    boulder: (w, h, variant) => factory.bake(`trench/boulder-${w}x${h}-${variant}`, () => boulder(w, h, variant), new Rectangle(-6, -4, w + 12, h + 12)),
    column: (w, h) => factory.bake(`trench/column-${w}x${h}`, () => column(w, h), new Rectangle(-7, -2, w + 14, h + 13)),
  };
}
