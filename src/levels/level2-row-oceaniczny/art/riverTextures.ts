import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { RIVER_ART, SURFACE_ART } from './trenchPalette';

/**
 * The brine river (plan 12 D), keys `trench/river-*`. Everything is drawn as the player sees it,
 * with the world turned: x along the way, y down (the view turns it −90° into the world). Mounds
 * stand on y = 0, hanging rocks hang from y = 0, the brine's surface line is at `BRINE_TILE.line`.
 */
export const BRINE_TILE = { w: 192, h: 44, line: 8 } as const;
export const BANK_VARIANTS = 3;

export interface RiverTextures {
  /** Far, dim rocks standing on the bed. */
  mounds: Texture[];
  /** Far, dim rocks hanging from the ceiling. */
  hanging: Texture[];
  /** Stones lying in the brine, about 60 wide, standing on y = 0. */
  pebbles: Texture;
  /** The heavy brine: murky fill under a wavy line (tiles along x). */
  brine: Texture;
  /** Only the bright line of the surface (tiles along x), drawn over the darkness. */
  shine: Texture;
  /** A thin cracked slab of rock of this size, top-left at the origin. */
  slab(len: number, thick: number): Texture;
  /** A broken-off piece of a slab, centred, about 24 wide. */
  shard: Texture;
}

const MOUND = { w: 260, h: 110 } as const;

/** Side of a rock mass: peak heights along the width, closed on y = 0; `dir` −1 stands, 1 hangs. */
function mass(variant: number, dir: 1 | -1): Graphics {
  const g = new Graphics();
  const seed = 800 + variant * 31 + (dir > 0 ? 7 : 0);
  const n = 13;
  const y: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const arch = Math.sin(u * Math.PI) ** 0.7;
    y.push(dir * MOUND.h * arch * (0.45 + 0.5 * rand(i, seed)));
  }
  const x = (i: number): number => -MOUND.w / 2 + (MOUND.w * i) / n;
  const outline = [-MOUND.w / 2, 0];
  for (let i = 0; i <= n; i++) outline.push(x(i), y[i]);
  outline.push(MOUND.w / 2, 0);
  g.poly(outline).fill({ color: RIVER_ART.bank });
  // Facets turned to the faint light, and cracks: rock, not a paper cut-out.
  for (let i = 1; i < n - 1; i += 2) {
    g.poly([x(i), y[i], x(i + 1), y[i + 1], x(i + 0.7), y[i + 1] * 0.35, x(i - 0.2), y[i] * 0.45]).fill({ color: RIVER_ART.bankLit, alpha: 0.35 + 0.4 * rand(i, seed + 1) });
  }
  for (let i = 2; i < n; i += 3) g.moveTo(x(i), y[i] * 0.9).lineTo(x(i + 0.3), y[i] * 0.5).lineTo(x(i - 0.1), y[i] * 0.15);
  g.stroke({ width: 1.2, color: RIVER_ART.bankDark });
  return g;
}

function pebbles(): Graphics {
  const g = new Graphics();
  for (const [i, x] of [-24, -9, 7, 22].entries()) {
    const w = 7 + rand(i, 841) * 6;
    const h = 5 + rand(i, 842) * 5;
    g.poly([x - w, 0, x - w * 0.8, -h * 0.7, x - w * 0.2, -h, x + w * 0.6, -h * 0.8, x + w, 0]).fill({ color: SURFACE_ART.rock.dark });
    g.poly([x - w * 0.8, -h * 0.7, x - w * 0.2, -h, x + w * 0.6, -h * 0.8, x, -h * 0.5]).fill({ color: SURFACE_ART.rock.base });
  }
  return g;
}

/** The surface line's height at `x`; it meets itself at the tile's ends. */
const wave = (x: number): number => BRINE_TILE.line + 2.4 * Math.sin((x / BRINE_TILE.w) * Math.PI * 4) + 1.2 * Math.sin((x / BRINE_TILE.w) * Math.PI * 10);

function surfaceLine(g: Graphics, dy: number): Graphics {
  g.moveTo(0, wave(0) + dy);
  for (let x = 6; x <= BRINE_TILE.w; x += 6) g.lineTo(x, wave(x) + dy);
  return g;
}

function brine(): Graphics {
  const g = new Graphics();
  const { w, h } = BRINE_TILE;
  // Three depths, each murkier: a heavy layer lying in the bed.
  for (const [dy, alpha] of [[0, 0.3], [8, 0.3], [18, 0.35]] as const) {
    const pts: number[] = [];
    for (let x = 0; x <= w; x += 6) pts.push(x, wave(x) + dy);
    g.poly([...pts, w, h, 0, h]).fill({ color: RIVER_ART.brine, alpha });
  }
  for (let i = 0; i < 5; i++) {
    const x = 14 + rand(i, 851) * (w - 60);
    g.roundRect(x, BRINE_TILE.line + 9 + rand(i, 852) * 16, 14 + rand(i, 853) * 22, 1.6, 0.8).fill({ color: RIVER_ART.brineLight, alpha: 0.35 });
  }
  return g;
}

function shine(): Graphics {
  const g = new Graphics();
  surfaceLine(g, 1).stroke({ width: 5, color: RIVER_ART.brineLight, alpha: 0.18 });
  surfaceLine(g, 0).stroke({ width: 1.6, color: RIVER_ART.brineLight, alpha: 0.75 });
  return g;
}

function slab(len: number, thick: number): Graphics {
  const g = new Graphics();
  const R = SURFACE_ART.rock;
  const seed = 870 + len + thick;
  const top: number[] = [];
  for (let x = 0, i = 0; x < len; x += 10, i++) top.push(x, rand(i, seed) * 1.4 - 0.7);
  top.push(len, 0);
  const under: number[] = [];
  for (let x = len - 4, i = 0; x > 0; x -= 9, i++) under.push(x, thick - 1.5 + rand(i, seed + 1) * 5 * Math.sin((x / len) * Math.PI));
  g.poly([...top, ...under]).fill({ color: R.base });
  g.poly([3, thick * 0.6, len - 3, thick * 0.6, ...under]).fill({ color: R.dark, alpha: 0.75 });
  g.poly([...top, len - 2, 4, len * 0.6, 3.2, len * 0.3, 4.6, 2, 3.6]).fill({ color: R.crust });
  // Old cracks right through: the slab says it will not hold for long.
  for (const u of [0.24, 0.53, 0.79]) {
    const x = len * u;
    g.moveTo(x, 0).lineTo(x + 3, thick * 0.35).lineTo(x - 2, thick * 0.65).lineTo(x + 1, thick).stroke({ width: 1.5, color: R.dark });
  }
  return g;
}

function shard(): Graphics {
  const g = new Graphics();
  g.poly([-12, -5, 9, -7, 13, 1, 4, 7, -9, 5]).fill({ color: SURFACE_ART.rock.base });
  g.poly([-12, -5, 9, -7, 10, -4, -10, -2]).fill({ color: SURFACE_ART.rock.crust });
  return g;
}

export function riverTextures(factory: TextureFactory): RiverTextures {
  const { w, h } = MOUND;
  const t = factory.atlas('river', [
    ...Array.from({ length: BANK_VARIANTS }, (_, i) => ({ key: `trench/river-mound-${i}`, build: () => mass(i, -1), frame: new Rectangle(-w / 2 - 2, -h - 2, w + 4, h + 4) })),
    ...Array.from({ length: BANK_VARIANTS }, (_, i) => ({ key: `trench/river-hanging-${i}`, build: () => mass(i, 1), frame: new Rectangle(-w / 2 - 2, -2, w + 4, h + 4) })),
    { key: 'trench/river-pebbles', build: pebbles, frame: new Rectangle(-40, -12, 80, 13) },
    { key: 'trench/river-shard', build: shard, frame: new Rectangle(-14, -9, 28, 18) },
  ]);
  const get = (k: string): Texture => t.get(`trench/river-${k}`)!;
  const tile = new Rectangle(0, 0, BRINE_TILE.w, BRINE_TILE.h);
  return {
    mounds: Array.from({ length: BANK_VARIANTS }, (_, i) => get(`mound-${i}`)),
    hanging: Array.from({ length: BANK_VARIANTS }, (_, i) => get(`hanging-${i}`)),
    pebbles: get('pebbles'),
    shard: get('shard'),
    // Own textures: they tile.
    brine: factory.bake('trench/river-brine', brine, tile),
    shine: factory.bake('trench/river-shine', shine, tile),
    slab: (len, thick) => factory.bake(`trench/river-slab-${len}x${thick}`, () => slab(len, thick), new Rectangle(-1, -2, len + 2, thick + 8)),
  };
}
