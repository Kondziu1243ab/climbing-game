import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';

/**
 * Silhouettes and small lights of Level 2's backdrop (plan 10 §3, Etap C), atlas `trench-backdrop`,
 * keys `trench/...`. White pieces: the view tints them with the zone's colours. Origin = centre of
 * the drawing (the anchor), so a hand-drawn replacement in `assets/drawn/` keeps the same place.
 */
export interface TrenchBackdropTextures {
  /** Long, jagged skyline of a fault wall. */
  ridge: Texture;
  /** Tall thin rock spire. */
  spire: Texture;
  /** Cluster of boulders. */
  boulder: Texture;
  /** Far hull of a sunken ship, lying askew. */
  hull: Texture;
  /** Hull ribs: a row of arches. */
  rib: Texture;
  /** A hanging chain. */
  chain: Texture;
  /** The explorer of the depths: a small probe with a lamp, lamp at the right end. */
  probe: Texture;
  /** The same probe, large, for the finale: it carries the hero away (lamp at the right end). */
  rescue: Texture;
  /** A far, tiny fish. */
  fish: Texture;
  /** Far animals passing by, heading right. */
  whale: Texture;
  bigfish: Texture;
  /** Soft glow, for far lights and snow. */
  soft: Texture;
}

const W = 0xffffff;
/** Grey of a tinted silhouette: the same colour, in shade. */
const SHADE = 0x8a8a8a;

/** A jagged skyline `w` wide: a band that rises and falls, seeded so it is the same every run. */
function skyline(w: number, h: number, seed: number, steps: number, spike: number): Graphics {
  const pts: number[] = [-w / 2, h / 2];
  for (let i = 0; i <= steps; i++) {
    const x = -w / 2 + (w * i) / steps;
    const lift = rand(i, seed) ** 1.6;
    pts.push(x, h / 2 - h * (0.18 + 0.82 * lift * spike));
  }
  pts.push(w / 2, h / 2);
  const g = new Graphics().poly(pts).fill({ color: W });
  // Faces turned away from the light and cracks running down: rock, not a paper cut-out.
  for (let i = 1; i < steps; i++) {
    const [x, y] = [pts[2 + i * 2], pts[3 + i * 2]];
    const nx = pts[4 + i * 2];
    const ny = pts[5 + i * 2];
    g.poly([x, y, nx, ny, nx - 4, ny + (h / 2 - ny) * 0.8, x + 3, y + (h / 2 - y) * (0.4 + 0.4 * rand(i, seed + 1))]).fill({ color: SHADE, alpha: 0.35 + 0.35 * rand(i, seed + 2) });
  }
  return g;
}

/** A leaning pinnacle on `y = 150`: ragged sides, one face in shade, ledges across it. */
function pinnacle(g: Graphics, x: number, top: number, half: number, seed: number): void {
  const left: number[] = [];
  const right: number[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const y = top + (150 - top) * u;
    const w = half * (0.12 + 0.88 * u ** 1.4);
    const cx = x + Math.sin(u * 3 + seed) * half * 0.22 * (1 - u);
    left.push(cx - w * (0.8 + 0.4 * rand(i, seed)), y);
    right.unshift(cx + w * (0.8 + 0.4 * rand(i, seed + 1)), y + 4);
  }
  g.poly([...left, ...right]).fill({ color: W });
  const middle: number[] = [];
  for (let i = n; i >= 0; i--) middle.push(x + (rand(i, seed + 2) - 0.4) * half * 0.35, top + ((150 - top) * i) / n);
  g.poly([...right.slice(-2), ...right.slice(0, -2).reverse().reduce<number[]>((all, _v, i, a) => (i % 2 ? [...all, a[i], a[i - 1]] : all), []), ...middle]).fill({ color: SHADE, alpha: 0.5 });
  for (let i = 3; i < n; i += 2) g.moveTo(left[i * 2] + 2, left[i * 2 + 1]).lineTo(x, left[i * 2 + 1] + 6 + rand(i, seed + 3) * 6).stroke({ width: 1.6, color: SHADE, alpha: 0.7 });
}

function spire(): Graphics {
  const g = new Graphics();
  pinnacle(g, -34, 62, 18, 23);
  pinnacle(g, 36, 84, 18, 29);
  pinnacle(g, 0, -148, 30, 11);
  return g;
}

function boulders(): Graphics {
  const g = new Graphics();
  g.poly([-70, 45, -58, 5, -30, -22, 6, -26, 36, -6, 46, 45]).fill({ color: W });
  g.poly([28, 45, 38, 14, 62, 2, 78, 20, 80, 45]).fill({ color: W, alpha: 0.85 });
  g.poly([-96, 45, -88, 22, -72, 14, -62, 45]).fill({ color: W, alpha: 0.7 });
  g.poly([6, -26, 36, -6, 46, 45, 14, 45, 20, 8]).fill({ color: SHADE, alpha: 0.6 });
  g.poly([62, 2, 78, 20, 80, 45, 62, 45]).fill({ color: SHADE, alpha: 0.6 });
  g.moveTo(-30, -22).lineTo(-22, 8).lineTo(-34, 30).stroke({ width: 1.8, color: SHADE });
  return g;
}

/** A hull seen from the side: a bow, a deck line, a few gaps where the plating is gone. */
function hull(): Graphics {
  const g = new Graphics();
  g.poly([-170, -10, -150, 36, 120, 44, 178, -4, 150, -30, -150, -32]).fill({ color: W });
  // Superstructure and a broken mast.
  g.rect(-60, -62, 90, 32).fill({ color: W, alpha: 0.9 });
  g.rect(-4, -118, 5, 90).fill({ color: W, alpha: 0.9 });
  // Holes torn in the plating: cut out by drawing the hole as a gap.
  g.poly([-40, -2, -20, -2, -26, 22, -48, 20]).cut();
  g.poly([60, 4, 84, 2, 78, 26, 56, 24]).cut();
  // The belly in shade, strakes, portholes, bent rails.
  g.poly([-158, 16, 158, 16, 120, 44, -150, 36]).fill({ color: SHADE, alpha: 0.55 });
  for (const y of [-14, 6]) g.moveTo(-160, y).lineTo(166, y - 2);
  g.stroke({ width: 1.6, color: SHADE });
  for (let i = 0; i < 9; i++) g.circle(-130 + i * 30, -21, 3).fill({ color: SHADE });
  for (const x of [-50, -24, 2]) g.rect(x, -54, 16, 11).fill({ color: SHADE });
  g.moveTo(40, -30).lineTo(40, -46).lineTo(140, -44).moveTo(74, -30).lineTo(74, -45).moveTo(108, -30).lineTo(110, -44).stroke({ width: 2, color: W, alpha: 0.8 });
  return g;
}

/**
 * The ship's ribcage seen from inside: a keel along the bottom, curved frames rising from it and
 * bending outwards, some broken off, one stringer still holding a few of them together.
 */
function ribs(): Graphics {
  const g = new Graphics();
  // Keel, sagging a little.
  g.moveTo(-120, 112).quadraticCurveTo(0, 122, 120, 108).stroke({ width: 9, color: W });
  for (let i = 0; i < 7; i++) {
    const x = -105 + i * 35;
    const broken = rand(i, 17) < 0.35;
    const h = broken ? 40 + rand(i, 18) * 50 : 150;
    const bend = 26 + i * 2;
    // A frame: thick at the keel, thinner up the curve.
    const top = 112 - h;
    const cx = x - bend * 0.15;
    const ex = x - bend * (h / 150);
    g.moveTo(x - 5, 112).quadraticCurveTo(cx - 5, 112 - h * 0.6, ex - 2, top).lineTo(ex + 3, top + (broken ? 6 : 0)).quadraticCurveTo(cx + 5, 112 - h * 0.6, x + 5, 112).fill({ color: W, alpha: broken ? 0.75 : 0.95 });
  }
  // A stringer across the frames, snapped at one end.
  g.moveTo(-116, 30).quadraticCurveTo(-30, 24, 60, 34).stroke({ width: 4, color: W, alpha: 0.8 });
  return g;
}

function chain(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 12; i++) g.roundRect(-3, -130 + i * 22, 6, 17, 3).fill({ color: W });
  return g;
}

function probe(): Graphics {
  // A rounded body, a dome with a lamp glass at the right end, two thrusters.
  const g = new Graphics();
  g.roundRect(-12, -5, 22, 10, 5).fill({ color: W, alpha: 0.7 });
  g.circle(10, 0, 4.5).fill({ color: W });
  g.rect(-15, -5, 4, 3).fill({ color: W, alpha: 0.5 });
  g.rect(-15, 2, 4, 3).fill({ color: W, alpha: 0.5 });
  return g;
}

function rescueProbe(): Graphics {
  // A fat rounded body with a flat back to sit on, a lamp dome at the right end, a fin, two thrusters.
  const g = new Graphics();
  g.roundRect(-62, -22, 124, 44, 20).fill({ color: W, alpha: 0.9 });
  g.roundRect(-58, 4, 116, 14, 7).fill({ color: W, alpha: 0.35 });
  g.rect(-44, -26, 66, 6).fill({ color: W, alpha: 0.7 });
  g.rect(-12, -22, 6, 44).fill({ color: W, alpha: 0.45 });
  g.poly([-56, -22, -74, -40, -40, -22]).fill({ color: W, alpha: 0.75 });
  g.rect(-76, -14, 14, 9).fill({ color: W, alpha: 0.6 });
  g.rect(-76, 5, 14, 9).fill({ color: W, alpha: 0.6 });
  g.circle(46, -2, 15).fill({ color: W, alpha: 0.55 });
  g.circle(54, 0, 8).fill({ color: W });
  return g;
}

function fish(): Graphics {
  const g = new Graphics();
  g.poly([-5, 0, 0, -2.5, 5, 0, 0, 2.5]).fill({ color: W });
  g.poly([-5, 0, -9, -3, -9, 3]).fill({ color: W, alpha: 0.7 });
  return g;
}

function whale(): Graphics {
  return new Graphics()
    .moveTo(130, 4)
    .bezierCurveTo(118, -38, 40, -44, -30, -28)
    .quadraticCurveTo(-80, -14, -104, -6)
    .lineTo(-138, -34)
    .quadraticCurveTo(-128, -6, -116, 0)
    .quadraticCurveTo(-130, 8, -138, 30)
    .lineTo(-102, 6)
    .bezierCurveTo(-40, 28, 40, 44, 96, 32)
    .quadraticCurveTo(124, 24, 130, 4)
    .fill({ color: W })
    .poly([40, 28, 4, 58, 16, 30])
    .fill({ color: SHADE });
}

function bigfish(): Graphics {
  return new Graphics()
    .moveTo(80, 0)
    .bezierCurveTo(50, -26, -20, -24, -52, -5)
    .lineTo(-82, -26)
    .lineTo(-72, 0)
    .lineTo(-82, 24)
    .lineTo(-52, 5)
    .bezierCurveTo(-20, 22, 50, 22, 80, 0)
    .fill({ color: W })
    .poly([8, -17, -18, -34, -12, -16])
    .fill({ color: W });
}

function soft(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 10; i++) g.circle(0, 0, 32 - i * 3.1).fill({ color: W, alpha: 0.045 + i * 0.012 });
  return g;
}

export function trenchBackdropTextures(factory: TextureFactory): TrenchBackdropTextures {
  const t = factory.atlas('trench-backdrop', [
    { key: 'trench/ridge', build: () => skyline(520, 170, 3, 26, 1), frame: new Rectangle(-260, -85, 520, 170) },
    { key: 'trench/spire', build: spire, frame: new Rectangle(-56, -152, 112, 304) },
    { key: 'trench/boulder', build: boulders, frame: new Rectangle(-100, -30, 184, 80) },
    { key: 'trench/hull', build: hull, frame: new Rectangle(-180, -120, 360, 168) },
    { key: 'trench/rib', build: ribs, frame: new Rectangle(-122, -44, 244, 168) },
    { key: 'trench/chain', build: chain, frame: new Rectangle(-4, -131, 8, 266) },
    { key: 'trench/probe', build: probe, frame: new Rectangle(-16, -6, 32, 12) },
    { key: 'trench/rescue', build: rescueProbe, frame: new Rectangle(-80, -42, 160, 84) },
    { key: 'trench/fish', build: fish, frame: new Rectangle(-10, -4, 20, 8) },
    { key: 'trench/whale', build: whale, frame: new Rectangle(-140, -46, 272, 108) },
    { key: 'trench/bigfish', build: bigfish, frame: new Rectangle(-84, -36, 168, 62) },
    { key: 'trench/soft', build: soft, frame: new Rectangle(-33, -33, 66, 66) },
  ]);
  const get = (k: string) => t.get(`trench/${k}`)!;
  return {
    ridge: get('ridge'),
    spire: get('spire'),
    boulder: get('boulder'),
    hull: get('hull'),
    rib: get('rib'),
    chain: get('chain'),
    probe: get('probe'),
    rescue: get('rescue'),
    fish: get('fish'),
    whale: get('whale'), bigfish: get('bigfish'), soft: get('soft'),
  };
}

/** Vertical water gradient strip: opaque white on top, fading to nothing at the bottom. */
export function trenchGradientTexture(factory: TextureFactory): Texture {
  return factory.bake(
    'trench/gradient',
    () => {
      const g = new Graphics();
      const steps = 32;
      for (let i = 0; i < steps; i++) g.rect(0, (256 * i) / steps, 4, 256 / steps + 1).fill({ color: W, alpha: 1 - i / (steps - 1) });
      return g;
    },
    new Rectangle(0, 0, 4, 256),
  );
}
