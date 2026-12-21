import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { WRECK_SURF as C } from './trenchPalette';

/**
 * The upright wreck's rooms (plan 12 B): what the crew left standing against the back wall, and
 * variants for the shell walls. Atlas `wreck-rooms`, keys `wreck/room-...` and `wreck/shell-...`.
 * Origin = the anchor: things that stand have it at the middle of their foot, things that hang at
 * the middle of their top, the rest in the middle. A drawing in `assets/drawn/wreck/*.svg` with the
 * same frame replaces a piece.
 */
export interface RoomTextures {
  /** Engine room: a cylinder with its rod (stands, 70×130), a boiler (stands, 92×150), dials (64×40). */
  piston: Texture;
  boiler: Texture;
  gauges: Texture;
  /** Hold: stacked crates (stand, 84×72), a cargo net (hangs, 80×92), barrels (stand, 64×44). */
  crates: Texture;
  net: Texture;
  barrels: Texture;
  /** Mess and galley: a counter with pots (stands, 104×56), a shelf of plates (84×28), hanging pans. */
  counter: Texture;
  shelf: Texture;
  pans: Texture;
  /** Corridors and stairs: a door (stands, 46×80), a handrail run (100×34), lockers (stand, 56×80). */
  door: Texture;
  rail: Texture;
  lockers: Texture;
  /** Cabins: a two-tier bunk (stands, 74×84), a framed picture, a washbasin. */
  bunk: Texture;
  picture: Texture;
  basin: Texture;
  /** Bridge and captain: the helm (stands, 60×76), a console (stands, 92×58), a window onto the sea. */
  helm: Texture;
  console: Texture;
  window: Texture;
  chart: Texture;
  desk: Texture;
  /** The captain's fish tank with something small and pink left in it. */
  tank: Texture;
  /** Shell walls (40 wide): a frame bracket, a bolted patch, a rust streak, a vent, cables, a gash. */
  shellFrame: Texture;
  shellPatch: Texture;
  shellStreak: Texture;
  shellVent: Texture;
  shellCables: Texture;
  shellGash: Texture;
}

const rivets = (g: Graphics, x0: number, y0: number, x1: number, y1: number, step: number, color: number = C.nail): void => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i <= n; i++) g.circle(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1).fill({ color, alpha: 0.8 });
};

const rust = (g: Graphics, seed: number, x0: number, y0: number, w: number, h: number, n: number): void => {
  for (let i = 0; i < n; i++) g.ellipse(x0 + rand(i, seed) * w, y0 + rand(i, seed + 1) * h, 2 + rand(i, seed + 2) * 5, 1.2 + rand(i, seed + 3) * 2.5).fill({ color: C.rust, alpha: 0.4 });
};

function piston(): Graphics {
  const g = new Graphics();
  g.rect(-35, -12, 70, 12).fill({ color: C.iron });
  g.roundRect(-24, -86, 48, 76, 8).fill({ color: C.ironLight });
  g.rect(-18, -82, 7, 68).fill({ color: C.plateLight, alpha: 0.7 });
  g.rect(12, -82, 8, 68).fill({ color: C.plateDark, alpha: 0.8 });
  for (const y of [-78, -52, -26]) {
    g.rect(-28, y, 56, 8).fill({ color: C.iron });
    rivets(g, -24, y + 4, 24, y + 4, 12);
  }
  g.rect(-6, -116, 12, 32).fill({ color: C.nail });
  g.rect(-4, -116, 3, 32).fill({ color: C.wet, alpha: 0.35 });
  g.roundRect(-20, -130, 40, 16, 4).fill({ color: C.iron });
  rivets(g, -15, -122, 15, -122, 10);
  rust(g, 401, -26, -80, 50, 68, 9);
  return g;
}

function boiler(): Graphics {
  const g = new Graphics();
  for (const x of [-40, 30]) g.rect(x, -16, 10, 16).fill({ color: C.plateDark });
  g.roundRect(-46, -140, 92, 128, 34).fill({ color: C.plate });
  g.roundRect(-38, -134, 22, 116, 11).fill({ color: C.plateLight, alpha: 0.6 });
  g.roundRect(22, -130, 18, 108, 9).fill({ color: C.plateDark, alpha: 0.7 });
  for (const y of [-112, -76, -40]) {
    g.rect(-46, y, 92, 4).fill({ color: C.plateDark });
    rivets(g, -42, y - 4, 42, y - 4, 10);
  }
  // The fire door, long cold.
  g.circle(0, -30, 15).fill({ color: C.iron });
  g.circle(0, -30, 10).fill({ color: C.seam });
  for (const x of [-6, 0, 6]) g.rect(x - 1, -39, 2, 18).fill({ color: C.ironLight });
  g.rect(-5, -150, 10, 12).fill({ color: C.iron });
  rust(g, 411, -40, -130, 80, 110, 14);
  return g;
}

function gauges(): Graphics {
  const g = new Graphics();
  g.roundRect(-32, -20, 64, 40, 3).fill({ color: C.plateDark });
  g.roundRect(-30, -18, 60, 36, 2).fill({ color: C.plate });
  for (const [x, a] of [[-18, -2.4], [2, -0.9], [21, -1.9]] as const) {
    g.circle(x, -4, 9).fill({ color: C.nail });
    g.circle(x, -4, 7).fill({ color: C.siltLight });
    g.moveTo(x, -4).lineTo(x + Math.cos(a) * 6, -4 + Math.sin(a) * 6).stroke({ width: 1.2, color: C.seam });
  }
  for (let x = -24; x <= 24; x += 12) g.rect(x - 3, 9, 6, 5).fill({ color: C.iron });
  rivets(g, -27, -15, -27, 14, 14);
  rivets(g, 27, -15, 27, 14, 14);
  return g;
}

function crateBox(g: Graphics, x: number, y: number, w: number, h: number): void {
  g.rect(x, y, w, h).fill({ color: C.woodDark });
  g.rect(x + 2, y + 2, w - 4, h - 4).fill({ color: C.wood });
  g.rect(x + 2, y + 2, w - 4, 2).fill({ color: C.woodLight, alpha: 0.7 });
  g.moveTo(x + 3, y + 3).lineTo(x + w - 3, y + h - 3).stroke({ width: 3, color: C.woodDark });
  for (const [cx, cy] of [[x + 3, y + 3], [x + w - 4, y + 3], [x + 3, y + h - 4], [x + w - 4, y + h - 4]] as const) g.circle(cx, cy, 1).fill({ color: C.nail });
}

function crates(): Graphics {
  const g = new Graphics();
  crateBox(g, -42, -34, 40, 34);
  crateBox(g, 1, -38, 41, 38);
  crateBox(g, -30, -68, 36, 34);
  g.rect(10, -26, 22, 8).fill({ color: C.cargoStencil, alpha: 0.55 });
  return g;
}

function net(): Graphics {
  const g = new Graphics();
  g.rect(-40, 0, 80, 4).fill({ color: C.iron });
  // A sagging net: two crossing families of ropes.
  for (let i = -4; i <= 4; i++) {
    const x = i * 9;
    g.moveTo(x, 4).quadraticCurveTo(x * 0.7 + 14, 50, x * 0.55, 84 - Math.abs(i) * 4).stroke({ width: 1.4, color: C.silt });
  }
  for (const y of [20, 38, 56, 72]) g.moveTo(-36 + y * 0.2, y - 6).quadraticCurveTo(0, y + 14, 36 - y * 0.2, y - 6).stroke({ width: 1.4, color: C.silt, alpha: 0.85 });
  // Something caught in it.
  g.ellipse(4, 68, 14, 10).fill({ color: C.cargoDark });
  g.ellipse(1, 65, 7, 4).fill({ color: C.cargo });
  return g;
}

function barrels(): Graphics {
  const g = new Graphics();
  const one = (x: number, y: number): void => {
    g.roundRect(x, y - 24, 20, 24, 5).fill({ color: C.barrel });
    g.rect(x + 3, y - 22, 3, 20).fill({ color: C.woodLight, alpha: 0.35 });
    for (const dy of [-19, -6]) g.rect(x, y + dy, 20, 3).fill({ color: C.hoop });
  };
  one(-31, 0);
  one(-9, 0);
  one(13, 0);
  one(-20, -22);
  rust(g, 421, -30, -22, 60, 22, 6);
  return g;
}

function counter(): Graphics {
  const g = new Graphics();
  g.rect(-50, -30, 100, 30).fill({ color: C.woodDark });
  for (const x of [-48, -16, 16]) {
    g.rect(x, -27, 30, 25).fill({ color: C.wood });
    g.rect(x + 24, -17, 3, 6).fill({ color: C.nail });
  }
  g.rect(-52, -35, 104, 6).fill({ color: C.nail });
  g.rect(-52, -35, 104, 2).fill({ color: C.wet, alpha: 0.35 });
  // Pots left on the top.
  g.roundRect(-40, -52, 22, 17, 3).fill({ color: C.ironLight });
  g.rect(-43, -54, 28, 3).fill({ color: C.iron });
  g.roundRect(-6, -46, 16, 11, 3).fill({ color: C.iron });
  g.rect(10, -43, 12, 2.4).fill({ color: C.iron });
  g.ellipse(36, -37, 10, 3).fill({ color: C.siltLight });
  rust(g, 431, -46, -26, 92, 22, 7);
  return g;
}

function shelf(): Graphics {
  const g = new Graphics();
  g.rect(-42, 9, 84, 4).fill({ color: C.woodDark });
  g.rect(-42, 9, 84, 1.4).fill({ color: C.woodLight });
  for (const x of [-38, 35]) g.poly([x, 13, x + 3, 13, x + 3, 19]).fill({ color: C.iron });
  // Plates on edge, a jug, a gap where one is gone.
  for (const x of [-34, -27, -20, -13]) {
    g.ellipse(x, -1, 3, 10).fill({ color: C.siltLight });
    g.ellipse(x, -1, 1.4, 6).fill({ color: C.silt });
  }
  g.roundRect(2, -9, 13, 18, 4).fill({ color: C.cargo });
  g.moveTo(15, -5).quadraticCurveTo(22, -1, 15, 4).stroke({ width: 2, color: C.cargo });
  g.ellipse(32, 6, 9, 3).fill({ color: C.siltLight });
  g.rect(-42, -13, 84, 2).fill({ color: C.iron });
  return g;
}

function pans(): Graphics {
  const g = new Graphics();
  g.rect(-30, 0, 60, 3).fill({ color: C.iron });
  for (const [x, len, r] of [[-20, 12, 8], [-1, 16, 10], [20, 10, 6]] as const) {
    g.moveTo(x, 3).lineTo(x, 3 + len).stroke({ width: 1.6, color: C.ironLight });
    g.circle(x, 3 + len + r, r).fill({ color: C.iron });
    g.circle(x, 3 + len + r, r * 0.6).fill({ color: C.plateDark });
  }
  return g;
}

function door(): Graphics {
  const g = new Graphics();
  g.roundRect(-23, -80, 46, 80, 6).fill({ color: C.plateDark });
  g.roundRect(-19, -76, 38, 74, 5).fill({ color: C.plate });
  g.rect(-19, -54, 38, 3).fill({ color: C.plateLight, alpha: 0.6 });
  g.circle(0, -62, 8).fill({ color: C.nail });
  g.circle(0, -62, 5.5).fill({ color: C.seam });
  g.moveTo(-3, -65).quadraticCurveTo(1, -67, 3, -64).stroke({ width: 1, color: C.wet, alpha: 0.5 });
  g.rect(8, -38, 6, 3).fill({ color: C.nail });
  for (const y of [-68, -18]) g.rect(-21, y, 5, 8).fill({ color: C.iron });
  rivets(g, -15, -46, 15, -46, 10);
  rivets(g, -15, -8, 15, -8, 10);
  rust(g, 441, -18, -40, 36, 36, 8);
  return g;
}

function rail(): Graphics {
  const g = new Graphics();
  for (const x of [-44, -14, 16, 46]) g.rect(x - 2, -30, 4, 30).fill({ color: C.iron });
  g.rect(-50, -34, 100, 5).fill({ color: C.wood });
  g.rect(-50, -34, 100, 1.6).fill({ color: C.woodLight });
  g.rect(-48, -17, 96, 2).fill({ color: C.iron });
  return g;
}

function lockers(): Graphics {
  const g = new Graphics();
  g.rect(-28, -80, 56, 80).fill({ color: C.plateDark });
  for (const x of [-26, 1]) {
    g.rect(x, -77, 25, 72).fill({ color: C.cargo });
    g.rect(x + 2, -75, 3, 68).fill({ color: C.plateLight, alpha: 0.35 });
    for (const y of [-68, -63, -58]) g.rect(x + 7, y, 11, 1.6).fill({ color: C.seam });
    g.rect(x + 18, -42, 3, 7).fill({ color: C.nail });
  }
  // One door left open.
  g.poly([26, -77, 33, -72, 33, -8, 26, -5]).fill({ color: C.cargoDark });
  rust(g, 451, -26, -40, 50, 36, 8);
  return g;
}

function bunk(): Graphics {
  const g = new Graphics();
  for (const x of [-37, 33]) g.rect(x, -84, 4, 84).fill({ color: C.ironLight });
  for (const y of [-58, -18]) {
    g.rect(-35, y, 70, 5).fill({ color: C.iron });
    g.roundRect(-33, y - 9, 66, 10, 4).fill({ color: C.silt });
    g.roundRect(-31, y - 13, 18, 8, 3).fill({ color: C.siltLight });
  }
  // A blanket slid half off the lower one.
  g.poly([-4, -26, 30, -26, 26, -2, 10, -6]).fill({ color: C.cargoDark, alpha: 0.95 });
  for (let y = -50; y <= -26; y += 8) g.rect(20, y, 14, 2).fill({ color: C.iron });
  return g;
}

function picture(): Graphics {
  const g = new Graphics();
  g.rect(-18, -14, 36, 28).fill({ color: C.woodDark });
  g.rect(-15, -11, 30, 22).fill({ color: C.deepWater });
  g.poly([-15, 6, -5, -2, 4, 4, 15, -4, 15, 11, -15, 11]).fill({ color: C.cargoDark });
  g.poly([-7, 1, 6, 1, 3, 6, -4, 6]).fill({ color: C.siltLight });
  g.moveTo(0, 1).lineTo(0, -7).lineTo(6, -1).closePath().fill({ color: C.siltLight, alpha: 0.8 });
  g.rect(-18, -14, 36, 2).fill({ color: C.woodLight, alpha: 0.6 });
  g.moveTo(-10, -11).lineTo(2, 11).stroke({ width: 0.8, color: C.wet, alpha: 0.35 });
  return g;
}

function basin(): Graphics {
  const g = new Graphics();
  g.rect(-12, -26, 24, 18).fill({ color: C.nail });
  g.rect(-9, -23, 18, 12).fill({ color: C.deepWater });
  g.moveTo(-6, -22).lineTo(3, -12).moveTo(3, -23).lineTo(-2, -17).stroke({ width: 0.8, color: C.wet, alpha: 0.5 });
  g.poly([-16, 2, 16, 2, 11, 14, -11, 14]).fill({ color: C.siltLight });
  g.rect(-17, 0, 34, 3).fill({ color: C.anemone });
  g.moveTo(0, -6).lineTo(0, -1).stroke({ width: 3, color: C.iron });
  g.moveTo(0, 14).lineTo(0, 22).lineTo(10, 22).stroke({ width: 3, color: C.iron });
  return g;
}

function helm(): Graphics {
  const g = new Graphics();
  g.poly([-14, 0, -8, -34, 8, -34, 14, 0]).fill({ color: C.woodDark });
  g.rect(-18, -4, 36, 4).fill({ color: C.iron });
  g.rect(-5, -30, 3, 24).fill({ color: C.woodLight, alpha: 0.5 });
  const cy = -50;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.moveTo(0, cy).lineTo(Math.cos(a) * 26, cy + Math.sin(a) * 26).stroke({ width: 3, color: C.wood, cap: 'round' });
  }
  g.circle(0, cy, 19).stroke({ width: 5, color: C.wood });
  g.circle(0, cy, 19).stroke({ width: 1.2, color: C.woodLight, alpha: 0.7 });
  g.circle(0, cy, 6).fill({ color: C.sheenGold, alpha: 0.8 });
  return g;
}

function consoleDesk(): Graphics {
  const g = new Graphics();
  g.poly([-46, 0, -46, -34, -38, -46, 38, -46, 46, -34, 46, 0]).fill({ color: C.plate });
  g.poly([-46, -34, -38, -46, 38, -46, 46, -34]).fill({ color: C.plateLight });
  g.rect(-30, -28, 30, 18).fill({ color: C.seam });
  g.moveTo(-27, -19).lineTo(-20, -23).lineTo(-15, -15).lineTo(-8, -21).lineTo(-3, -18).stroke({ width: 1, color: C.verdigris });
  for (const x of [10, 21, 32]) {
    g.circle(x, -24, 4.5).fill({ color: C.nail });
    g.circle(x, -24, 2.6).fill({ color: C.seam });
  }
  for (let x = 8; x <= 34; x += 8) g.rect(x, -14, 4, 5).fill({ color: C.iron });
  // A lever left at full speed.
  g.moveTo(-36, -44).lineTo(-30, -58).stroke({ width: 3, color: C.ironLight });
  g.circle(-30, -58, 4).fill({ color: C.ringStripe });
  rust(g, 461, -42, -12, 84, 10, 7);
  return g;
}

function window(): Graphics {
  const g = new Graphics();
  g.roundRect(-45, -30, 90, 60, 8).fill({ color: C.nail });
  g.roundRect(-40, -25, 80, 50, 5).fill({ color: C.deepWater });
  g.rect(-40, 4, 80, 21).fill({ color: C.seam, alpha: 0.45 });
  g.rect(-1.5, -25, 3, 50).fill({ color: C.nail });
  g.moveTo(-30, -25).lineTo(-12, -2).lineTo(-20, 8).lineTo(-6, 25).moveTo(-12, -2).lineTo(-2, -8).stroke({ width: 1, color: C.wet, alpha: 0.5 });
  rivets(g, -42, -27, 42, -27, 14, C.seam);
  rivets(g, -42, 27, 42, 27, 14, C.seam);
  return g;
}

function chart(): Graphics {
  const g = new Graphics();
  g.rect(-30, -22, 60, 44).fill({ color: C.woodDark });
  g.rect(-27, -19, 54, 38).fill({ color: C.siltLight });
  g.poly([-27, 4, -14, -4, -6, 2, 4, -12, 16, -8, 27, -14, 27, 19, -27, 19]).fill({ color: C.silt });
  g.moveTo(-20, 12).quadraticCurveTo(-4, -2, 8, 6).quadraticCurveTo(16, 10, 20, -6).stroke({ width: 1.2, color: C.ringStripe });
  g.circle(20, -6, 2.4).fill({ color: C.ringStripe });
  for (const x of [-26, 26]) g.circle(x, -18, 1.6).fill({ color: C.nail });
  return g;
}

function desk(): Graphics {
  const g = new Graphics();
  g.rect(-24, -28, 48, 5).fill({ color: C.wood });
  g.rect(-24, -28, 48, 1.6).fill({ color: C.woodLight });
  g.rect(-22, -23, 4, 23).fill({ color: C.woodDark });
  g.rect(2, -23, 20, 23).fill({ color: C.woodDark });
  for (const y of [-19, -9]) g.rect(6, y, 12, 1.6).fill({ color: C.nail });
  g.rect(-16, -32, 14, 4).fill({ color: C.siltLight });
  g.roundRect(8, -40, 6, 12, 2).fill({ color: C.glass });
  return g;
}

function tank(): Graphics {
  const g = new Graphics();
  g.rect(-22, -18, 44, 34).fill({ color: C.iron });
  g.rect(-19, -15, 38, 28).fill({ color: C.deepWater });
  g.poly([-19, 7, -6, 4, 6, 9, 19, 5, 19, 13, -19, 13]).fill({ color: C.silt });
  for (const x of [-14, 12]) g.moveTo(x, 10).quadraticCurveTo(x + 4, 2, x, -6).stroke({ width: 2, color: C.kelp });
  // The little one left behind.
  g.ellipse(1, -2, 6, 7).fill({ color: C.anemoneCore });
  for (const x of [-4, -1, 3, 6]) g.moveTo(x, 3).quadraticCurveTo(x - 1, 8, x + (x > 0 ? 2 : -2), 9).stroke({ width: 1.6, color: C.anemoneCore });
  g.circle(-1, -3, 1.2).fill({ color: C.seam }).circle(4, -3, 1.2).fill({ color: C.seam });
  g.rect(-22, -20, 44, 4).fill({ color: C.ironLight });
  g.moveTo(-15, -13).lineTo(-15, 4).stroke({ width: 1.4, color: C.wet, alpha: 0.35 });
  return g;
}

function shellFrame(): Graphics {
  const g = new Graphics();
  g.rect(0, -8, 40, 16).fill({ color: C.iron });
  g.rect(0, -8, 40, 4).fill({ color: C.ironLight });
  g.rect(0, 5, 40, 3).fill({ color: C.seam });
  g.poly([0, 8, 18, 8, 0, 22]).fill({ color: C.plateDark });
  g.poly([40, 8, 22, 8, 40, 22]).fill({ color: C.plateDark });
  for (let x = 5; x < 40; x += 10) g.circle(x, 0, 1.8).fill({ color: C.nail });
  rust(g, 471, 2, -4, 36, 8, 4);
  return g;
}

function shellPatch(): Graphics {
  const g = new Graphics();
  g.poly([-15, -28, 16, -25, 14, 27, -16, 24]).fill({ color: C.rustDark });
  g.poly([-15, -28, 16, -25, 14, 27, -16, 24]).stroke({ width: 1.2, color: C.seam });
  g.poly([-12, -24, 12, -22, 8, -4, -13, -8]).fill({ color: C.rust, alpha: 0.45 });
  rivets(g, -12, -24, 12, -22, 8);
  rivets(g, -13, 20, 11, 23, 8);
  rivets(g, -12, -18, -13, 16, 11);
  rivets(g, 12, -16, 11, 18, 11);
  return g;
}

function shellStreak(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 4; i++) {
    const x = -7 + i * 4 + rand(i, 481) * 3;
    g.moveTo(x, 0).quadraticCurveTo(x + (rand(i, 482) - 0.5) * 5, 30, x, 50 + rand(i, 483) * 38).stroke({ width: 1.5 + rand(i, 484) * 2.5, color: C.rust, alpha: 0.45, cap: 'round' });
  }
  g.ellipse(0, 1, 9, 3).fill({ color: C.rustDark });
  return g;
}

function shellVent(): Graphics {
  const g = new Graphics();
  g.roundRect(-15, -20, 30, 40, 3).fill({ color: C.iron });
  g.rect(-12, -17, 24, 34).fill({ color: C.seam });
  for (let y = -14; y <= 12; y += 7) g.poly([-12, y, 12, y, 11, y + 3, -11, y + 3]).fill({ color: C.ironLight });
  rivets(g, -13, -18, 13, -18, 13);
  rivets(g, -13, 18, 13, 18, 13);
  return g;
}

function shellCables(): Graphics {
  const g = new Graphics();
  for (const [x, color, w] of [[-6, C.seam, 3.5], [-1, C.iron, 2.5], [5, C.seam, 2]] as const) g.moveTo(x, 0).bezierCurveTo(x + 6, 36, x - 5, 80, x + 1, 128).stroke({ width: w, color });
  for (const y of [8, 66, 122]) g.rect(-10, y - 3, 20, 5).fill({ color: C.ironLight });
  return g;
}

function shellGash(): Graphics {
  const g = new Graphics();
  const hole = [-3, -46, 7, -28, 2, -18, 13, -2, 5, 9, 10, 26, -1, 46, -6, 24, -13, 14, -7, -4, -12, -20, -5, -30];
  g.poly(hole.map((v, i) => v * (i % 2 ? 1.06 : 1.3))).fill({ color: C.rustDark });
  g.poly(hole).fill({ color: C.deepWater });
  g.poly(hole.map((v) => v * 0.55)).fill({ color: C.seam, alpha: 0.5 });
  g.poly(hole).stroke({ width: 1.3, color: C.rust });
  g.poly([13, -2, 2, 1, 5, 9]).fill({ color: C.plateLight });
  g.poly([-13, 14, -3, 12, -6, 24]).fill({ color: C.plate });
  return g;
}

export function roomTextures(factory: TextureFactory): RoomTextures {
  /** Standing: the anchor is the middle of its foot. */
  const stands = (w: number, h: number): Rectangle => new Rectangle(-w / 2, -h, w, h);
  const hangs = (w: number, h: number): Rectangle => new Rectangle(-w / 2, -1, w, h);
  const mid = (w: number, h: number): Rectangle => new Rectangle(-w / 2, -h / 2, w, h);
  const t = factory.atlas('wreck-rooms', [
    { key: 'wreck/room-piston', build: piston, frame: stands(72, 132) },
    { key: 'wreck/room-boiler', build: boiler, frame: stands(94, 152) },
    { key: 'wreck/room-gauges', build: gauges, frame: mid(66, 42) },
    { key: 'wreck/room-crates', build: crates, frame: stands(86, 70) },
    { key: 'wreck/room-net', build: net, frame: hangs(84, 94) },
    { key: 'wreck/room-barrels', build: barrels, frame: stands(68, 48) },
    { key: 'wreck/room-counter', build: counter, frame: stands(106, 58) },
    { key: 'wreck/room-shelf', build: shelf, frame: mid(88, 40) },
    { key: 'wreck/room-pans', build: pans, frame: hangs(64, 40) },
    { key: 'wreck/room-door', build: door, frame: stands(48, 82) },
    { key: 'wreck/room-rail', build: rail, frame: stands(102, 36) },
    { key: 'wreck/room-lockers', build: lockers, frame: new Rectangle(-29, -81, 63, 81) },
    { key: 'wreck/room-bunk', build: bunk, frame: stands(76, 86) },
    { key: 'wreck/room-picture', build: picture, frame: mid(38, 30) },
    { key: 'wreck/room-basin', build: basin, frame: new Rectangle(-18, -27, 36, 51) },
    { key: 'wreck/room-helm', build: helm, frame: stands(62, 82) },
    { key: 'wreck/room-console', build: consoleDesk, frame: stands(94, 64) },
    { key: 'wreck/room-window', build: window, frame: mid(92, 62) },
    { key: 'wreck/room-chart', build: chart, frame: mid(62, 46) },
    { key: 'wreck/room-desk', build: desk, frame: stands(50, 42) },
    { key: 'wreck/room-tank', build: tank, frame: mid(46, 42) },
    { key: 'wreck/shell-frame', build: shellFrame, frame: new Rectangle(0, -9, 40, 32) },
    { key: 'wreck/shell-patch', build: shellPatch, frame: mid(36, 60) },
    { key: 'wreck/shell-streak', build: shellStreak, frame: hangs(24, 92) },
    { key: 'wreck/shell-vent', build: shellVent, frame: mid(32, 42) },
    { key: 'wreck/shell-cables', build: shellCables, frame: hangs(24, 130) },
    { key: 'wreck/shell-gash', build: shellGash, frame: mid(36, 100) },
  ]);
  const room = (k: string) => t.get(`wreck/room-${k}`)!;
  const shell = (k: string) => t.get(`wreck/shell-${k}`)!;
  return {
    piston: room('piston'),
    boiler: room('boiler'),
    gauges: room('gauges'),
    crates: room('crates'),
    net: room('net'),
    barrels: room('barrels'),
    counter: room('counter'),
    shelf: room('shelf'),
    pans: room('pans'),
    door: room('door'),
    rail: room('rail'),
    lockers: room('lockers'),
    bunk: room('bunk'),
    picture: room('picture'),
    basin: room('basin'),
    helm: room('helm'),
    console: room('console'),
    window: room('window'),
    chart: room('chart'),
    desk: room('desk'),
    tank: room('tank'),
    shellFrame: shell('frame'),
    shellPatch: shell('patch'),
    shellStreak: shell('streak'),
    shellVent: shell('vent'),
    shellCables: shell('cables'),
    shellGash: shell('gash'),
  };
}
