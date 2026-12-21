import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { WRECK_SURF as C } from './trenchPalette';

/**
 * The sunken ship's surfaces (wreck redesign 2026-12-19: it must read as a wreck, not a factory).
 *
 * - Tiles (own textures, not in the atlas: `TilingSprite` switches its source to `repeat`):
 *   `wreck/plating` (64×64): the shell's overlapping strakes, rivet lines, rust runs, growth;
 *   `wreck/planks` (96×24): a weathered wooden deck (top 8 px) on a rusted steel beam.
 * - Slick surfaces (plan 11 A): `wreck/slime` (64×64 tile: a slimed container wall) and
 *   `wreck/engine` (the oily engine block, drawn at the block's own size). Wet slanted glints mean
 *   "you will not hold on to this".
 * - Pieces (atlas `wreck-surfaces`): rusticles, anemones, sponges, sea fans, silt, a torn plate end,
 *   a breach in the shell, and the crew's things (barrel, life ring, bottles, cargo, chair).
 *
 * Origin = the anchor of each piece (a growth stands on (0, 0), a rusticle hangs from it). A drawing
 * in `assets/drawn/wreck/*.svg` with the same frame replaces any key.
 */
export const PLATING_TILE = 64;
export const SLIME_TILE = 64;
/** The frame of the engine block drawing (the block's size on the map). */
export const ENGINE_FRAME = { w: 170, h: 290 } as const;
export const PLANK_TILE = { w: 96, h: 24 } as const;
/** Height of the wooden planking on top of a deck tile. */
export const PLANK_TOP = 8;

export interface WreckSurfaceTextures {
  plating: Texture;
  planks: Texture;
  slime: Texture;
  engine: Texture;
  rusticle: Texture;
  anemone: Texture;
  sponge: Texture;
  fan: Texture;
  silt: Texture;
  tear: Texture;
  breach: Texture;
  barrel: Texture;
  ring: Texture;
  bottles: Texture;
  cargo: Texture;
  chair: Texture;
  /** Pieces of the ship that fall when it shakes (centred, ~36 across: the hurt circle is r 15). */
  debris: Texture[];
  /** A fallen ceiling plate (plan 11 B), drawn `PLATE_W` wide and stretched to the piece. */
  plate: Texture;
  /** The crack along a ceiling before a plate drops (white, tinted by the view). */
  ceilingCrack: Texture;
  /** A torn pipe stub pointing +X from its mouth at (0, 0). */
  pipe: Texture;
}

function plating(): Graphics {
  const T = PLATING_TILE;
  const g = new Graphics();
  g.rect(0, 0, T, T).fill({ color: C.plate });
  // One strake per tile, overlapping the one below: light lip under the seam, shadow above it, a
  // rivet row along the seam. No butt joints in view (a wall shows only 40 px across): long plates.
  g.rect(0, 2, T, 6).fill({ color: C.plateLight, alpha: 0.35 });
  g.rect(0, T - 6, T, 5).fill({ color: C.plateDark, alpha: 0.7 });
  g.rect(0, T - 1.2, T, 1.2).fill({ color: C.seam });
  for (let x = 4; x < T; x += 10) g.circle(x, 6, 1.3).fill({ color: C.plateDark }).circle(x - 0.4, 5.6, 0.6).fill({ color: C.plateLight });
  g.rect(0, T / 2 - 3, T, 6).fill({ color: C.plateLight, alpha: 0.06 });
  // Corrosion: thin rust runs down from the rivet lines, a few blooms, a faint green film.
  for (let i = 0; i < 6; i++) {
    const x = 3 + rand(i, 41) * (T - 6);
    const y = 7 + rand(i, 42) * 10;
    const len = 14 + rand(i, 43) * 30;
    g.poly([x - 1.4, y, x + 1.4, y, x + 0.5, y + len, x - 0.4, y + len * 0.8]).fill({ color: C.rust, alpha: 0.28 + rand(i, 44) * 0.2 });
  }
  for (let i = 0; i < 3; i++) g.ellipse(rand(i, 45) * T, rand(i, 46) * T, 3 + rand(i, 47) * 3, 2 + rand(i, 48) * 2).fill({ color: C.rust, alpha: 0.25 });
  for (let i = 0; i < 4; i++) {
    const x = rand(i, 51) * T;
    const y = rand(i, 52) * T;
    g.ellipse(x, y, 5 + rand(i, 53) * 6, 3 + rand(i, 54) * 3).fill({ color: C.verdigris, alpha: 0.12 });
  }
  for (let i = 0; i < 14; i++) g.circle(rand(i, 61) * T, rand(i, 62) * T, 0.7 + rand(i, 63) * 0.9).fill({ color: C.plateDark, alpha: 0.8 });
  return g;
}

function planks(): Graphics {
  const { w, h } = PLANK_TILE;
  const g = new Graphics();
  // The steel deck beam: rusted, with a flange line and pits.
  g.rect(0, 0, w, h).fill({ color: C.plate });
  g.rect(0, PLANK_TOP, w, 3).fill({ color: C.rustDark, alpha: 0.8 });
  g.rect(0, h - 4, w, 4).fill({ color: C.plateDark, alpha: 0.85 });
  for (let i = 0; i < 9; i++) {
    const x = rand(i, 71) * w;
    g.ellipse(x, PLANK_TOP + 4 + rand(i, 72) * 8, 3 + rand(i, 73) * 5, 2 + rand(i, 74) * 2).fill({ color: C.rust, alpha: 0.3 + rand(i, 75) * 0.35 });
  }
  for (let x = 6; x < w; x += 16) g.circle(x, PLANK_TOP + 6, 1.2).fill({ color: C.plateDark });
  // The wooden planking on top: three planks, ends staggered, grain, nail heads, a worn top.
  g.rect(0, 0, w, PLANK_TOP).fill({ color: C.wood });
  g.rect(0, 0, w, 1.6).fill({ color: C.woodLight, alpha: 0.8 });
  g.rect(0, PLANK_TOP - 1.4, w, 1.4).fill({ color: C.woodDark });
  for (const [x, shade] of [[0, 0], [34, 0.18], [70, -0.12]] as const) {
    g.rect(x, 0, 1.3, PLANK_TOP).fill({ color: C.woodDark });
    if (shade > 0) g.rect(x + 1.3, 1.6, 30, PLANK_TOP - 3).fill({ color: C.woodLight, alpha: shade });
    if (shade < 0) g.rect(x + 1.3, 1.6, 24, PLANK_TOP - 3).fill({ color: C.woodDark, alpha: -shade * 2 });
    g.circle(x + 4, 4, 0.8).fill({ color: C.nail });
  }
  for (let i = 0; i < 6; i++) {
    const x = rand(i, 81) * w;
    const y = 2.6 + rand(i, 82) * 3;
    g.moveTo(x, y).lineTo(x + 8 + rand(i, 83) * 12, y + (rand(i, 84) - 0.5));
  }
  g.stroke({ width: 0.6, color: C.woodDark, alpha: 0.6 });
  return g;
}

/** An iron rusticle hanging from (0, 0): 12 wide, 40 long; the view scales it. */
function rusticle(): Graphics {
  const g = new Graphics();
  g.poly([-6, 0, 6, 0, 4, 10, 2.5, 22, 1, 38, -0.5, 26, -3, 14, -4.5, 6]).fill({ color: C.rust });
  g.poly([-6, 0, -1, 0, -1.6, 14, -0.5, 30, -3, 14, -4.5, 6]).fill({ color: C.rustLight, alpha: 0.55 });
  g.poly([2, 0, 6, 0, 4, 10, 2.5, 22, 1.4, 18]).fill({ color: C.rustDark, alpha: 0.7 });
  g.ellipse(0, 1, 7, 2.2).fill({ color: C.rustDark, alpha: 0.6 });
  return g;
}

/** A plumose anemone standing on (0, 0): a stalk and a white feathery crown. */
function anemone(): Graphics {
  const g = new Graphics();
  g.poly([-2.5, 0, 2.5, 0, 2, -9, -2, -9]).fill({ color: C.anemone, alpha: 0.85 });
  g.rect(-2, -9, 1.2, 9).fill({ color: C.anemoneCore, alpha: 0.4 });
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (Math.PI * (i + 0.5)) / 9;
    g.ellipse(Math.cos(a) * 4.5, -11 + Math.sin(a) * 4.5, 2.4, 1.3).fill({ color: C.anemone, alpha: 0.9 });
  }
  g.ellipse(0, -11, 3.5, 2).fill({ color: C.anemoneCore, alpha: 0.7 });
  return g;
}

/** Orange tube sponges standing on (0, 0). */
function sponge(): Graphics {
  const g = new Graphics();
  for (const [x, h, w] of [[-5, 10, 3.6], [0, 14, 4.2], [5, 8, 3.2]] as const) {
    g.roundRect(x - w / 2, -h, w, h, 1.6).fill({ color: C.sponge });
    g.ellipse(x, -h + 0.8, w / 2 - 0.5, 0.9).fill({ color: C.rustDark, alpha: 0.8 });
    g.rect(x - w / 2, -h, 1, h).fill({ color: C.anemone, alpha: 0.25 });
  }
  return g;
}

/** A red sea fan (gorgonian) branching up from (0, 0). */
function fan(): Graphics {
  const g = new Graphics();
  const branch = (x: number, y: number, a: number, len: number, depth: number): void => {
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    g.moveTo(x, y).lineTo(ex, ey);
    if (depth > 0) {
      branch(ex, ey, a - 0.45, len * 0.72, depth - 1);
      branch(ex, ey, a + 0.4, len * 0.7, depth - 1);
    }
  };
  branch(0, 0, -Math.PI / 2, 6, 3);
  g.stroke({ width: 1.1, color: C.fan, alpha: 0.95, cap: 'round' });
  return g;
}

/** A drift of silt lying on (0, 0): 60 wide, up to 8 high. */
function silt(): Graphics {
  const g = new Graphics();
  g.poly([-30, 0, -22, -3, -10, -6, 4, -8, 16, -5, 30, 0]).fill({ color: C.silt });
  g.poly([-18, -3.5, -8, -5.6, 4, -7.4, 12, -5.4, 2, -5.4]).fill({ color: C.siltLight, alpha: 0.6 });
  for (let i = 0; i < 5; i++) g.circle(-20 + rand(i, 91) * 40, -1.5 - rand(i, 92) * 2.5, 0.8).fill({ color: C.plateDark, alpha: 0.6 });
  return g;
}

/** A torn plate end: a jagged, rust-edged break 12 wide, 24 high, the free side on the right. */
function tear(): Graphics {
  const g = new Graphics();
  g.poly([0, 0, 6, 0, 9, 4, 5, 8, 11, 12, 6, 16, 10, 20, 4, 24, 0, 24]).fill({ color: C.rustDark, alpha: 0.9 });
  g.poly([0, 1, 4, 1, 6, 4, 3, 8, 8, 12, 4, 16, 7, 20, 2, 23, 0, 23]).fill({ color: C.rust, alpha: 0.7 });
  return g;
}

/** A hole torn in the shell: bent plate edges around a glimpse of open water. 40×56, centred. */
function breach(): Graphics {
  const g = new Graphics();
  const hole = [-14, -24, -2, -27, 10, -20, 16, -6, 12, 8, 15, 20, 2, 27, -10, 22, -16, 10, -12, -4, -17, -14];
  g.poly(hole.map((v, i) => v * (i % 2 ? 1.04 : 1.18))).fill({ color: C.rustDark });
  g.poly(hole).fill({ color: C.deepWater });
  g.poly(hole.map((v) => v * 0.6)).fill({ color: C.deepWater, alpha: 0.6 });
  // Plate tongues bent in at the rim.
  g.poly([-14, -24, -6, -16, -2, -27]).fill({ color: C.plateLight });
  g.poly([16, -6, 6, -2, 12, 8]).fill({ color: C.plate });
  g.poly([-10, 22, -4, 13, 2, 27]).fill({ color: C.plateLight, alpha: 0.8 });
  g.poly(hole).stroke({ width: 1.4, color: C.rust, alpha: 0.9 });
  return g;
}

/** A barrel lying on its side on (0, 0): 26 long, 18 high. */
function barrel(): Graphics {
  const g = new Graphics();
  g.roundRect(-13, -18, 26, 18, 6).fill({ color: C.barrel });
  g.rect(-13, -15, 26, 4).fill({ color: C.woodLight, alpha: 0.25 });
  for (const x of [-7, 7]) g.rect(x - 1.2, -18, 2.4, 18).fill({ color: C.hoop });
  g.ellipse(-12.5, -9, 3, 8.5).fill({ color: C.woodDark });
  g.ellipse(-12.5, -9, 1.8, 6.5).fill({ color: C.barrel, alpha: 0.7 });
  g.ellipse(4, -2, 6, 1.6).fill({ color: C.rust, alpha: 0.5 });
  return g;
}

/** A life ring leaning on (0, 0): white and red, the paint flaking. 20 across. */
function ring(): Graphics {
  const g = new Graphics();
  g.circle(0, -10, 10).fill({ color: C.ring });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3;
    g.moveTo(0, -10).arc(0, -10, 10, a, a + 0.6).closePath().fill({ color: C.ringStripe });
  }
  g.circle(0, -10, 5).fill({ color: C.plateDark });
  g.circle(0, -10, 5).stroke({ width: 1, color: C.woodDark, alpha: 0.6 });
  g.circle(0, -10, 10).stroke({ width: 1, color: C.woodDark, alpha: 0.6 });
  g.circle(4, -15, 1.5).fill({ color: C.silt }).circle(-6, -4, 1.2).fill({ color: C.silt });
  return g;
}

/** Old bottles, one fallen over, on (0, 0). */
function bottles(): Graphics {
  const g = new Graphics();
  g.roundRect(-8, -14, 6, 14, 2).fill({ color: C.glass, alpha: 0.9 });
  g.rect(-6.4, -19, 2.8, 6).fill({ color: C.glass, alpha: 0.9 });
  g.roundRect(-1, -10, 5, 10, 2).fill({ color: C.glass, alpha: 0.75 });
  g.rect(0.4, -14, 2.2, 5).fill({ color: C.glass, alpha: 0.75 });
  g.roundRect(4, -5, 12, 5, 2).fill({ color: C.glass, alpha: 0.85 });
  g.rect(15, -4, 4, 2.4).fill({ color: C.glass, alpha: 0.85 });
  g.rect(-7.4, -13, 1.2, 10).fill({ color: C.anemone, alpha: 0.4 });
  return g;
}

/** A convoy cargo box on (0, 0), stencilled, half sunk in silt: 34×22. */
function cargo(): Graphics {
  const g = new Graphics();
  g.rect(-17, -22, 34, 22).fill({ color: C.cargo });
  g.rect(-17, -22, 34, 3).fill({ color: C.plateLight, alpha: 0.4 });
  for (const x of [-17, 14]) g.rect(x, -22, 3, 22).fill({ color: C.plateDark, alpha: 0.6 });
  g.rect(-9, -15, 18, 6).fill({ color: C.cargoStencil, alpha: 0.55 });
  g.rect(-7, -13, 14, 2).fill({ color: C.cargo });
  g.ellipse(6, -3, 9, 3).fill({ color: C.rust, alpha: 0.45 });
  return g;
}

/** A broken chair tipped over on (0, 0). */
function chair(): Graphics {
  const g = new Graphics();
  g.rect(-12, -9, 18, 3).fill({ color: C.wood });
  g.poly([4, -9, 7, -9, 12, -24, 9, -24]).fill({ color: C.wood });
  g.rect(-10, -6, 2, 6).fill({ color: C.woodDark });
  g.poly([2, -6, 4, -6, 7, 0, 5, 0]).fill({ color: C.woodDark });
  g.rect(-12, -9, 18, 1).fill({ color: C.woodLight, alpha: 0.6 });
  return g;
}

/** A torn length of I-beam with a lightening hole and rivets. */
function debrisGirder(): Graphics {
  const g = new Graphics();
  g.poly([-20, -8, 14, -10, 20, -4, 16, 0, 19, 6, -18, 9, -15, 2]).fill({ color: C.plate });
  g.rect(-19, -9, 34, 3).fill({ color: C.plateLight, alpha: 0.6 });
  g.rect(-18, 5, 36, 3).fill({ color: C.plateDark });
  g.circle(-2, 0, 3.6).fill({ color: C.seam });
  for (const x of [-13, 9]) g.circle(x, -1, 1.2).fill({ color: C.nail });
  g.poly([14, -10, 20, -4, 16, 0, 19, 6, 16, 7, 13, 0]).fill({ color: C.rust, alpha: 0.9 });
  g.ellipse(-8, 4, 5, 2).fill({ color: C.rust, alpha: 0.5 });
  return g;
}

/** A porthole ripped out with its ring, the glass cracked. */
function debrisPorthole(): Graphics {
  const g = new Graphics();
  g.poly([-16, -14, 12, -17, 18, 10, -14, 16]).fill({ color: C.plate });
  g.poly([-16, -14, 12, -17, 13, -12, -12, -10]).fill({ color: C.plateLight, alpha: 0.5 });
  g.circle(0, 0, 10).fill({ color: C.nail });
  g.circle(0, 0, 7.5).fill({ color: C.deepWater });
  g.moveTo(-5, -5).lineTo(1, 0).lineTo(-2, 6).moveTo(1, 0).lineTo(6, -3).stroke({ width: 0.9, color: C.anemone, alpha: 0.7 });
  for (let i = 0; i < 6; i++) g.circle(Math.cos(i) * 8.8, Math.sin(i) * 8.8, 0.9).fill({ color: C.plateDark });
  g.poly([18, 10, 10, 13, 14, 4]).fill({ color: C.rust });
  return g;
}

/** Deck planks still nailed together, splintered at one end. */
function debrisPlanks(): Graphics {
  const g = new Graphics();
  for (const [y, l, r] of [[-9, -18, 14], [-3, -16, 19], [3, -19, 12]] as const) {
    g.poly([l, y, r, y, r + 3, y + 2, r, y + 5, l, y + 5]).fill({ color: C.wood });
    g.rect(l, y, r - l, 1).fill({ color: C.woodLight, alpha: 0.7 });
    g.rect(l, y + 4, r - l, 1).fill({ color: C.woodDark });
  }
  g.rect(-12, -10, 3, 19).fill({ color: C.rustDark });
  g.rect(6, -10, 3, 19).fill({ color: C.rustDark, alpha: 0.85 });
  g.poly([12, 3, 18, 5, 13, 6, 19, 8, 12, 8]).fill({ color: C.woodLight });
  return g;
}

/** A bent ventilation cowl: the trumpet mouth and a stub of its pipe. */
function debrisVent(): Graphics {
  const g = new Graphics();
  g.poly([-4, 18, 4, 18, 5, 2, -5, 2]).fill({ color: C.plate });
  g.poly([-5, 4, 5, 4, 14, -8, 12, -16, -2, -16, -12, -10]).fill({ color: C.rust });
  g.ellipse(4, -13, 9, 4.5).fill({ color: C.rustDark });
  g.ellipse(4, -13, 6.5, 2.8).fill({ color: C.seam });
  g.poly([-12, -10, -2, -16, -1, -12, -8, -7]).fill({ color: C.rustLight, alpha: 0.6 });
  g.rect(-5, 14, 10, 4).fill({ color: C.plateDark });
  return g;
}

/** A ceiling lamp torn off with a stub of cable. */
function debrisLamp(): Graphics {
  const g = new Graphics();
  g.moveTo(0, -16).quadraticCurveTo(6, -10, 0, -6).stroke({ width: 1.6, color: C.seam });
  g.poly([-12, 4, -8, -6, 8, -6, 12, 4]).fill({ color: C.plate });
  g.rect(-8, -7, 16, 2).fill({ color: C.plateLight, alpha: 0.6 });
  g.ellipse(0, 5, 10, 4).fill({ color: C.glass, alpha: 0.8 });
  g.moveTo(-6, 4).lineTo(-6, 9).moveTo(-1, 4).lineTo(-1, 10).moveTo(4, 4).lineTo(4, 9).stroke({ width: 1, color: C.plateDark });
  g.ellipse(-3, 4, 4, 1.4).fill({ color: C.anemone, alpha: 0.4 });
  return g;
}

/** A slick glint: a thin wet stroke slanting up to the right. */
function glint(g: Graphics, x: number, y: number, len: number, alpha: number): void {
  g.moveTo(x, y).lineTo(x + len * 0.55, y - len).stroke({ width: 1.6, color: C.wet, alpha, cap: 'round' });
}

/** A corrugated container wall under a skin of slime, dripping. Repeats both ways. */
function slime(): Graphics {
  const T = SLIME_TILE;
  const g = new Graphics();
  g.rect(0, 0, T, T).fill({ color: C.cargoDark });
  // Corrugation: ridges every 16 px.
  for (let x = 0; x < T; x += 16) {
    g.rect(x + 2, 0, 5, T).fill({ color: C.cargo, alpha: 0.75 });
    g.rect(x + 3, 0, 1.2, T).fill({ color: C.wet, alpha: 0.16 });
    g.rect(x + 11, 0, 3, T).fill({ color: C.seam, alpha: 0.6 });
  }
  // Slime: a few dull, see-through runs with a wet highlight (never leafy: nothing here to hold).
  for (let i = 0; i < 4; i++) {
    const x = 6 + rand(i, 101) * (T - 12);
    const y = 4 + rand(i, 102) * (T - 36);
    const len = 14 + rand(i, 104) * 18;
    g.ellipse(x, y, 3.4, 2).fill({ color: C.slime, alpha: 0.4 });
    g.poly([x - 1.6, y, x + 1.6, y, x + 0.6, y + len, x - 0.6, y + len]).fill({ color: C.slime, alpha: 0.35 });
    g.circle(x, y + len, 1.3).fill({ color: C.slime, alpha: 0.6 });
    g.circle(x - 0.6, y + len - 0.5, 0.6).fill({ color: C.wet, alpha: 0.8 });
  }
  glint(g, 8, 30, 14, 0.6);
  glint(g, 36, 58, 18, 0.5);
  glint(g, 50, 20, 10, 0.45);
  return g;
}

/**
 * The engine block of the sunken ship, black with oil: cylinder heads on top, a ribbed crankcase,
 * a flywheel, bolted flanges, an iridescent film and drips. Frame `ENGINE_FRAME`.
 */
function engine(): Graphics {
  const { w, h } = ENGINE_FRAME;
  const g = new Graphics();
  g.rect(0, 0, w, h).fill({ color: C.oil });
  // Cylinder heads.
  for (const x of [12, 66, 120]) {
    g.roundRect(x, 10, 38, 70, 7).fill({ color: C.iron });
    for (let y = 20; y < 74; y += 9) g.rect(x + 2, y, 34, 3).fill({ color: C.oil, alpha: 0.85 });
    g.roundRect(x + 6, 4, 26, 12, 3).fill({ color: C.ironLight });
    for (const bx of [x + 10, x + 28]) g.circle(bx, 10, 2).fill({ color: C.seam });
  }
  // Manifold pipe across them.
  g.moveTo(0, 96).lineTo(w - 30, 96).quadraticCurveTo(w - 8, 96, w - 8, 122).lineTo(w - 8, h).stroke({ width: 13, color: C.iron });
  g.moveTo(0, 92).lineTo(w - 30, 92).quadraticCurveTo(w - 4, 92, w - 4, 122).stroke({ width: 2, color: C.ironLight, alpha: 0.7 });
  for (const x of [34, 88]) g.rect(x, 88, 8, 17).fill({ color: C.ironLight });
  // Crankcase with a bolted inspection hatch.
  g.roundRect(8, 116, 130, 80, 10).fill({ color: C.iron });
  g.roundRect(20, 128, 66, 56, 8).fill({ color: C.oil, alpha: 0.6 });
  g.roundRect(20, 128, 66, 56, 8).stroke({ width: 2.5, color: C.ironLight, alpha: 0.8 });
  for (const [x, y] of [[27, 135], [79, 135], [27, 177], [79, 177], [53, 135], [53, 177]]) g.circle(x, y, 2.4).fill({ color: C.ironLight });
  // Flywheel.
  g.circle(116, 222, 40).fill({ color: C.iron });
  g.circle(116, 222, 31).fill({ color: C.oil });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    g.moveTo(116, 222).lineTo(116 + Math.cos(a) * 31, 222 + Math.sin(a) * 31).stroke({ width: 6, color: C.iron });
  }
  g.circle(116, 222, 9).fill({ color: C.ironLight });
  g.circle(116, 222, 40).stroke({ width: 2, color: C.ironLight, alpha: 0.6 });
  // Bed frame and feet.
  g.rect(6, 268, w - 12, 16).fill({ color: C.iron });
  for (let x = 16; x < w - 10; x += 24) g.circle(x, 276, 3).fill({ color: C.seam });
  // Oil: iridescent film, pooled drips, wet glints. This is what says "slick".
  for (let i = 0; i < 14; i++) {
    const x = 10 + rand(i, 111) * (w - 20);
    const y = 10 + rand(i, 112) * (h - 30);
    const rx = 8 + rand(i, 113) * 16;
    const color = [C.sheenViolet, C.sheenTeal, C.sheenGold][i % 3];
    g.ellipse(x, y, rx, rx * 0.34).fill({ color, alpha: 0.14 });
    g.ellipse(x + 2, y + 2, rx * 0.6, rx * 0.2).fill({ color, alpha: 0.18 });
  }
  for (let i = 0; i < 11; i++) {
    const x = 6 + rand(i, 121) * (w - 12);
    const y = rand(i, 122) * (h - 40);
    const len = 14 + rand(i, 123) * 34;
    g.poly([x - 2.2, y, x + 2.2, y, x + 1, y + len, x - 1, y + len]).fill({ color: C.seam, alpha: 0.9 });
    g.circle(x, y + len, 2.4).fill({ color: C.oil });
    g.circle(x - 0.8, y + len - 0.8, 0.9).fill({ color: C.wet, alpha: 0.8 });
  }
  for (const [x, y, len, a] of [[14, 70, 22, 0.55], [78, 60, 14, 0.4], [30, 168, 26, 0.45], [128, 160, 18, 0.5], [44, 254, 20, 0.35], [148, 40, 12, 0.45]] as const) glint(g, x, y, len, a);
  g.rect(0.75, 0.75, w - 1.5, h - 1.5).stroke({ width: 1.5, color: C.sheenTeal, alpha: 0.55 });
  return g;
}

export const PLATE_W = 150;

/** A rusted deck plate torn off the ceiling: riveted, bent at one corner, a broken stiffener below. */
function plate(): Graphics {
  const g = new Graphics();
  const h = PLATE_W / 2;
  g.poly([-h, -8, h - 14, -10, h, -5, h - 4, 8, -h + 8, 10, -h - 1, 3]).fill({ color: C.rust }).stroke({ width: 1.5, color: C.seam });
  g.rect(-h + 2, -7, PLATE_W - 18, 3).fill({ color: C.rustLight, alpha: 0.7 });
  g.rect(-h + 8, 3, PLATE_W - 24, 5).fill({ color: C.ironLight });
  for (let x = -h + 8; x < h - 6; x += 17) g.circle(x, -1.5, 2).fill({ color: C.seam }).circle(x - 0.6, -2.1, 0.9).fill({ color: C.rustLight });
  g.moveTo(-18, -9).lineTo(-8, -1).lineTo(-14, 9).stroke({ width: 1.5, color: C.seam });
  g.moveTo(34, -10).lineTo(30, -2).lineTo(39, 4).stroke({ width: 1.2, color: C.seam });
  return g;
}

/** A jagged crack, 128 px wide (the view stretches it over the plate). */
function ceilingCrack(): Graphics {
  const g = new Graphics();
  g.moveTo(-64, 0);
  for (let i = 1; i <= 12; i++) g.lineTo(-64 + (i * 128) / 12, i % 2 ? 4 : -3);
  g.stroke({ width: 2.5, color: 0xffffff });
  for (const [x, y] of [[-32, 4], [10, -3], [42, 4]] as const) g.moveTo(x, y).lineTo(x + 6, y + (y > 0 ? 5 : -5));
  g.stroke({ width: 1.2, color: 0xffffff });
  return g;
}

/** A burst pipe: flange against the wall, the mouth torn open at (0, 0). */
function pipe(): Graphics {
  const g = new Graphics();
  g.rect(-30, -13, 6, 26).fill({ color: C.ironLight });
  g.rect(-25, -9, 23, 18).fill({ color: C.iron }).stroke({ width: 1.2, color: C.seam });
  g.rect(-25, -7, 23, 3).fill({ color: C.ironLight });
  g.rect(-13, -11, 4, 22).fill({ color: C.rust });
  g.poly([-2, -10, 4, -12, 1, -5, 6, -2, 0, 2, 5, 8, -2, 10]).fill({ color: C.ironLight });
  g.ellipse(-1, 0, 2.5, 7).fill({ color: C.seam });
  return g;
}

export function wreckSurfaceTextures(factory: TextureFactory): WreckSurfaceTextures {
  const t = factory.atlas('wreck-surfaces', [
    { key: 'wreck/engine', build: engine, frame: new Rectangle(0, 0, ENGINE_FRAME.w, ENGINE_FRAME.h) },
    { key: 'wreck/rusticle', build: rusticle, frame: new Rectangle(-7, -1, 14, 40) },
    { key: 'wreck/anemone', build: anemone, frame: new Rectangle(-8, -16, 16, 17) },
    { key: 'wreck/sponge', build: sponge, frame: new Rectangle(-8, -15, 16, 16) },
    { key: 'wreck/fan', build: fan, frame: new Rectangle(-12, -18, 24, 19) },
    { key: 'wreck/silt', build: silt, frame: new Rectangle(-30, -9, 60, 10) },
    { key: 'wreck/tear', build: tear, frame: new Rectangle(0, 0, 12, 24) },
    { key: 'wreck/breach', build: breach, frame: new Rectangle(-22, -30, 44, 60) },
    { key: 'wreck/barrel', build: barrel, frame: new Rectangle(-16, -19, 32, 20) },
    { key: 'wreck/ring', build: ring, frame: new Rectangle(-11, -21, 22, 22) },
    { key: 'wreck/bottles', build: bottles, frame: new Rectangle(-9, -20, 29, 21) },
    { key: 'wreck/cargo', build: cargo, frame: new Rectangle(-18, -23, 36, 24) },
    { key: 'wreck/chair', build: chair, frame: new Rectangle(-13, -25, 26, 26) },
    { key: 'wreck/debris-girder', build: debrisGirder, frame: new Rectangle(-21, -11, 42, 21) },
    { key: 'wreck/debris-porthole', build: debrisPorthole, frame: new Rectangle(-17, -18, 36, 35) },
    { key: 'wreck/debris-planks', build: debrisPlanks, frame: new Rectangle(-20, -11, 40, 20) },
    { key: 'wreck/debris-vent', build: debrisVent, frame: new Rectangle(-13, -18, 28, 37) },
    { key: 'wreck/debris-lamp', build: debrisLamp, frame: new Rectangle(-13, -17, 26, 27) },
    { key: 'wreck/plate', build: plate, frame: new Rectangle(-77, -12, 154, 24) },
    { key: 'wreck/ceiling-crack', build: ceilingCrack, frame: new Rectangle(-66, -10, 132, 20) },
    { key: 'wreck/pipe', build: pipe, frame: new Rectangle(-31, -14, 39, 28) },
  ]);
  const get = (k: string) => t.get(`wreck/${k}`)!;
  return {
    // Own textures: `TilingSprite` switches its whole source to `repeat` sampling.
    plating: factory.bake('wreck/plating', plating, new Rectangle(0, 0, PLATING_TILE, PLATING_TILE)),
    planks: factory.bake('wreck/planks', planks, new Rectangle(0, 0, PLANK_TILE.w, PLANK_TILE.h)),
    slime: factory.bake('wreck/slime', slime, new Rectangle(0, 0, SLIME_TILE, SLIME_TILE)),
    engine: get('engine'),
    rusticle: get('rusticle'),
    anemone: get('anemone'),
    sponge: get('sponge'),
    fan: get('fan'),
    silt: get('silt'),
    tear: get('tear'),
    breach: get('breach'),
    barrel: get('barrel'),
    ring: get('ring'),
    bottles: get('bottles'),
    cargo: get('cargo'),
    chair: get('chair'),
    debris: ['girder', 'porthole', 'planks', 'vent', 'lamp'].map((k) => get(`debris-${k}`)),
    plate: get('plate'),
    ceilingCrack: get('ceiling-crack'),
    pipe: get('pipe'),
  };
}
