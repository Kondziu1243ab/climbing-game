import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { SURFACE_ART } from './trenchPalette';

/**
 * Surface textures of Level 2 (plan 10 §3.1, Etap B), atlas `trench-surfaces`, keys `trench/...`.
 * Bodies are 9-slice (`TRENCH_SLICE` px borders carry the pattern, the middle stays plain so a
 * stretched wall never smears); details are small sprites scattered by the view. A drawing in
 * `assets/drawn/trench/*.svg` with the same frame replaces any key.
 */
export const TRENCH_TILE = 48;
export const TRENCH_SLICE = 14;

export type TrenchMaterial = 'rock' | 'obsidian' | 'hull' | 'hazard';

export interface TrenchSurfaceTextures {
  body: Record<TrenchMaterial, Texture>;
  /** Cluster of barnacles / pores on a rock edge. */
  barnacle: Texture;
  /** A crack across a rock face. */
  crack: Texture;
  /** A row of rivets, 40×6. */
  rivets: Texture;
  /** A vertical rust streak, 8×44. */
  rust: Texture;
  /** A diagonal glint on obsidian, 32 long. */
  glint: Texture;
}

const T = TRENCH_TILE;
const tile = new Rectangle(0, 0, T, T);

function slab(m: { base: number; light: number; dark: number }, rim: number, rimAlpha: number, r: number): Graphics {
  const g = new Graphics();
  g.roundRect(0, 0, T, T, r).fill({ color: m.base });
  g.roundRect(5, 5, T - 10, T - 11, r - 1).fill({ color: m.light, alpha: 0.3 });
  g.rect(4, T - 6, T - 8, 4).fill({ color: m.dark, alpha: 0.75 });
  g.roundRect(0.75, 0.75, T - 1.5, T - 1.5, r).stroke({ width: 1.5, color: rim, alpha: rimAlpha, alignment: 1 });
  return g;
}

function rock(): Graphics {
  const m = SURFACE_ART.rock;
  const g = slab(m, m.rim, 0.5, 7);
  // Pores and a ragged lower edge in the corners only (the middle stays plain).
  for (const [x, y] of [[8, 9], [T - 9, 10], [9, T - 11], [T - 10, T - 9]]) g.circle(x, y, 1.6).fill({ color: m.dark, alpha: 0.8 });
  g.poly([2, T - 2, 8, T - 9, 14, T - 2]).fill({ color: m.dark, alpha: 0.5 });
  g.poly([T - 14, T - 2, T - 8, T - 8, T - 2, T - 2]).fill({ color: m.dark, alpha: 0.5 });
  return g;
}

function obsidian(): Graphics {
  const m = SURFACE_ART.obsidian;
  const g = slab(m, m.glint, 0.55, 6);
  g.poly([4, 14, 9, 4, 15, 4, 10, 14]).fill({ color: m.glint, alpha: 0.28 });
  g.poly([T - 15, T - 5, T - 10, T - 15, T - 5, T - 15, T - 9, T - 5]).fill({ color: m.glint, alpha: 0.2 });
  return g;
}

function hull(): Graphics {
  const m = SURFACE_ART.hull;
  const g = slab(m, m.rim, 0.6, 3);
  for (const [x, y] of [[7, 7], [T - 7, 7], [7, T - 8], [T - 7, T - 8]]) g.circle(x, y, 1.7).fill({ color: m.rivet, alpha: 0.7 });
  g.rect(3, 12, 8, 2).fill({ color: m.rust, alpha: 0.55 });
  g.rect(T - 11, T - 14, 8, 2).fill({ color: m.rust, alpha: 0.55 });
  return g;
}

function hazard(): Graphics {
  const m = SURFACE_ART.hazard;
  const g = slab(m, m.rim, 0.85, 4);
  for (let i = 0; i < 4; i++) g.poly([4 + i * 11, 10, 9 + i * 11, 2, 14 + i * 11, 10]).fill({ color: m.spike, alpha: 0.8 });
  return g;
}

function barnacle(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 5; i++) {
    const x = -10 + rand(i, 3) * 20;
    const y = -4 + rand(i, 7) * 8;
    const r = 2 + rand(i, 11) * 2.4;
    g.circle(x, y, r).fill({ color: SURFACE_ART.barnacle, alpha: 0.7 }).stroke({ width: 0.8, color: SURFACE_ART.rock.dark, alpha: 0.8 });
    g.circle(x, y, r * 0.4).fill({ color: SURFACE_ART.rock.dark });
  }
  return g;
}

function crack(): Graphics {
  const g = new Graphics();
  g.moveTo(-14, -6).lineTo(-6, -1).lineTo(-9, 4).lineTo(0, 7).lineTo(8, 2).lineTo(15, 6);
  g.moveTo(-6, -1).lineTo(2, -5).stroke({ width: 1.2, color: SURFACE_ART.rock.dark, alpha: 0.9 });
  return g;
}

function rivets(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 5; i++) g.circle(4 + i * 8, 3, 1.7).fill({ color: SURFACE_ART.hull.rivet, alpha: 0.75 }).circle(4.5 + i * 8, 3.5, 0.7).fill({ color: SURFACE_ART.hull.dark });
  return g;
}

function rust(): Graphics {
  const g = new Graphics();
  g.poly([1, 0, 7, 0, 6, 26, 4, 44, 2, 26]).fill({ color: SURFACE_ART.hull.rust, alpha: 0.5 });
  return g;
}

function glint(): Graphics {
  return new Graphics().poly([0, 2, 28, 0, 32, 2, 4, 4]).fill({ color: SURFACE_ART.obsidian.glint, alpha: 0.5 });
}

export function trenchSurfaceTextures(factory: TextureFactory): TrenchSurfaceTextures {
  const t = factory.atlas('trench-surfaces', [
    { key: 'trench/rock', build: rock, frame: tile },
    { key: 'trench/obsidian', build: obsidian, frame: tile },
    { key: 'trench/hull-plate', build: hull, frame: tile },
    { key: 'trench/hazard', build: hazard, frame: tile },
    { key: 'trench/barnacle', build: barnacle, frame: new Rectangle(-14, -8, 28, 16) },
    { key: 'trench/crack', build: crack, frame: new Rectangle(-16, -8, 32, 16) },
    { key: 'trench/rivets', build: rivets, frame: new Rectangle(0, 0, 40, 6) },
    { key: 'trench/rust', build: rust, frame: new Rectangle(0, 0, 8, 44) },
    { key: 'trench/glint', build: glint, frame: new Rectangle(0, 0, 32, 6) },
  ]);
  const get = (k: string) => t.get(`trench/${k}`)!;
  return {
    body: { rock: get('rock'), obsidian: get('obsidian'), hull: get('hull-plate'), hazard: get('hazard') },
    barnacle: get('barnacle'),
    crack: get('crack'),
    rivets: get('rivets'),
    rust: get('rust'),
    glint: get('glint'),
  };
}
