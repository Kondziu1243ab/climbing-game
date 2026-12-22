import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { ABYSS_ART, LIGHT_CODE, SURFACE_ART } from './trenchPalette';

/**
 * Textures of the Abyss's living platforms (plan 10 §3.2, Etap D), atlas `abyss`, keys `abyss/...`.
 * Pieces tinted by the view are drawn in white; each key can be replaced by `assets/drawn/abyss/*.svg`
 * with the same frame (origin = anchor). Nothing here depends on "up": the river turns the world.
 */
export interface AbyssTextures {
  /** Jelly bell, 120 wide: top line of the grippy cap at y = 0, dome above, skirt below. */
  bell: Texture;
  /**
   * The river's jelly bell, 120 wide (plan 12 D): the garden jelly's soft bell, taller and glossy,
   * a frill along the whole hem (all of its underside stings). Same anchor as `bell`.
   */
  slickBell: Texture;
  /** One stinging strand hanging down from y = 0, 64 long. */
  strand: Texture;
  /** Cargo container 90×46 with ABYSS convoy marking (own colours). */
  crate: Texture;
  /** Position lamp of a crate (white, tinted). */
  lamp: Texture;
  /** Node of the living ladder: a bright core between two soft bells (white, tinted). */
  node: Texture;
  /** The ladder's stem between two nodes, 108 long from y = 0 down (white, tinted). */
  stem: Texture;
  /** Lure fish facing +X: dark body, teeth; the lure is a separate glow. */
  fish: Texture;
  /** Wooden shelf tile 48×16 (stretched to the shelf). */
  plank: Texture;
  /** Cracks of a shelf, white lines on nothing (tinted orange, additive). */
  crack: Texture;
  /** Anglerfish facing +X, jaw closed, lure and stalk separate (frame centred on the body). */
  angler: Texture;
  /** The lower jaw with teeth, hinged at (0,0), pointing +X. */
  jaw: Texture;
  /** What lives in the den: head and neck facing +X, and its lower jaw; both hinged at (0, 0). */
  denHead: Texture;
  denJaw: Texture;
  /** Falling rock and scrap plate, centred. */
  rock: Texture;
  scrap: Texture;
}

const W = 0xffffff;

function bell(): Graphics {
  const g = new Graphics();
  // Outer dome, inner dome, bright rim along the cap line, frilled skirt.
  g.moveTo(-60, 14).bezierCurveTo(-62, -30, 62, -30, 60, 14).closePath().fill({ color: W, alpha: 0.42 });
  g.moveTo(-44, 12).bezierCurveTo(-46, -18, 46, -18, 44, 12).closePath().fill({ color: W, alpha: 0.3 });
  g.moveTo(-60, 14).bezierCurveTo(-62, -30, 62, -30, 60, 14).stroke({ width: 1.6, color: W, alpha: 0.9 });
  for (let i = -3; i <= 3; i++) g.moveTo(i * 14, 12).quadraticCurveTo(i * 14 + 6, -8, i * 10, -16).stroke({ width: 1, color: W, alpha: 0.35 });
  g.roundRect(-52, -1.5, 104, 3, 1.5).fill({ color: W, alpha: 0.95 });
  for (let i = 0; i < 9; i++) g.circle(-56 + i * 14, 14, 3.6).fill({ color: W, alpha: 0.6 });
  return g;
}

function slickBell(): Graphics {
  const g = new Graphics();
  // The garden jelly's river cousin: the same soft bell, taller and wet all over. Layers of glass,
  // no hard outline.
  g.moveTo(-60, 12).bezierCurveTo(-62, -42, 62, -42, 60, 12).quadraticCurveTo(0, 22, -60, 12).closePath().fill({ color: W, alpha: 0.4 });
  g.moveTo(-50, 11).bezierCurveTo(-52, -32, 52, -32, 50, 11).quadraticCurveTo(0, 18, -50, 11).closePath().fill({ color: W, alpha: 0.16 });
  g.moveTo(-30, 10).bezierCurveTo(-30, -20, 30, -20, 30, 10).quadraticCurveTo(0, 15, -30, 10).closePath().fill({ color: W, alpha: 0.2 });
  // Canals running from the crown to the hem.
  for (let i = -3; i <= 3; i++) g.moveTo(i * 5, -26 + Math.abs(i) * 1.2).quadraticCurveTo(i * 15, -14, i * 16.5, 12);
  g.stroke({ width: 1, color: W, alpha: 0.28 });
  g.moveTo(-59, 9).bezierCurveTo(-60, -41, 60, -41, 59, 9).stroke({ width: 1.2, color: W, alpha: 0.55 });
  // The wet shine sliding off the crown.
  g.moveTo(-43, -8).bezierCurveTo(-39, -20, -28, -25, -15, -27).stroke({ width: 4.5, color: W, alpha: 0.85, cap: 'round' });
  g.circle(-5, -27.5, 2).fill({ color: W, alpha: 0.85 });
  // A soft hem of lappets, each with a short stinging frill.
  for (let i = 0; i < 9; i++) {
    const x = -52 + i * 13;
    const y = 13 + 3 * Math.cos((x / 60) * (Math.PI / 2));
    g.moveTo(x, y).quadraticCurveTo(x + 2, y + 6, x - 1, y + 11).stroke({ width: 2, color: W, alpha: 0.4, cap: 'round' });
    g.ellipse(x, y, 6.6, 4).fill({ color: W, alpha: 0.55 });
  }
  return g;
}

function strand(): Graphics {
  const g = new Graphics();
  // A soft S, thinner and fainter toward its end.
  for (const [k, width, alpha] of [[0, 2.2, 0.9], [1, 1.7, 0.75], [2, 1.2, 0.55]] as const) {
    const y = k * 21;
    const side = k % 2 ? -1 : 1;
    g.moveTo(0, y).bezierCurveTo(side * 4, y + 6, side * 4, y + 15, 0, y + 21).stroke({ width, color: W, alpha, cap: 'round' });
  }
  for (const [x, y] of [[2.6, 9], [-2.6, 31], [2.4, 52]]) g.circle(x, y, 1.4).fill({ color: W, alpha: 0.8 });
  return g;
}

function crate(): Graphics {
  const g = new Graphics();
  g.roundRect(0, 0, 90, 46, 3).fill({ color: ABYSS_ART.crate }).stroke({ width: 2, color: ABYSS_ART.crateEdge });
  for (let x = 10; x < 86; x += 10) g.moveTo(x, 3).lineTo(x, 43);
  g.stroke({ width: 1.2, color: ABYSS_ART.crateEdge, alpha: 0.55 });
  g.rect(4, 17, 82, 12).fill({ color: ABYSS_ART.crateStripe, alpha: 0.85 });
  for (let i = 0; i < 6; i++) g.rect(10 + i * 14, 20, 7, 6).fill({ color: ABYSS_ART.crateEdge, alpha: 0.7 });
  g.rect(0, 0, 90, 5).fill({ color: W, alpha: 0.16 });
  g.rect(0, 41, 90, 5).fill({ color: 0x000000, alpha: 0.3 });
  g.rect(5, 5, 6, 4).fill({ color: ABYSS_ART.crateEdge });
  g.rect(79, 5, 6, 4).fill({ color: ABYSS_ART.crateEdge });
  return g;
}

function lamp(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 3).fill({ color: W });
  g.circle(0, 0, 5).stroke({ width: 1, color: W, alpha: 0.5 });
  return g;
}

function node(): Graphics {
  const g = new Graphics();
  // One member of the colony: two soft swimming bells around a bright core to hold.
  for (const side of [-1, 1]) {
    g.moveTo(side * 3, -9).bezierCurveTo(side * 16, -17, side * 24, -5, side * 19, 6).quadraticCurveTo(side * 11, 9, side * 5, 8).closePath().fill({ color: W, alpha: 0.24 });
    g.moveTo(side * 5, -6).bezierCurveTo(side * 13, -11, side * 18, -3, side * 15, 4).stroke({ width: 1, color: W, alpha: 0.4 });
    g.moveTo(side * 19, 6).quadraticCurveTo(side * 11, 9, side * 5, 8).stroke({ width: 1.6, color: W, alpha: 0.5, cap: 'round' });
  }
  g.ellipse(0, 0, 9, 11).fill({ color: W, alpha: 0.4 });
  g.ellipse(0, 0, 9, 11).stroke({ width: 1.2, color: W, alpha: 0.7 });
  g.ellipse(-1, -2, 4.5, 6).fill({ color: W, alpha: 0.9 });
  return g;
}

/** The living stem between two nodes, 108 long, with small leaves of tissue along it. */
function stem(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0).bezierCurveTo(3, 30, -3, 78, 0, 108).stroke({ width: 4.5, color: W, alpha: 0.28 });
  g.moveTo(0, 0).bezierCurveTo(3, 30, -3, 78, 0, 108).stroke({ width: 1.4, color: W, alpha: 0.8 });
  for (let i = 0; i < 6; i++) {
    const y = 20 + i * 13;
    const side = i % 2 ? -1 : 1;
    g.moveTo(0, y).quadraticCurveTo(side * 9, y - 6, side * 10, y + 5).quadraticCurveTo(side * 4, y + 6, 0, y).fill({ color: W, alpha: 0.4 });
  }
  return g;
}

function fish(): Graphics {
  const g = new Graphics();
  g.poly([-4, 0, -12, -6, -12, 6]).fill({ color: ABYSS_ART.fishBody }).stroke({ width: 1, color: ABYSS_ART.fishEdge });
  g.ellipse(0, 0, 11, 7).fill({ color: ABYSS_ART.fishBody }).stroke({ width: 1.4, color: ABYSS_ART.fishEdge });
  g.moveTo(5, 2).lineTo(8, 5).lineTo(10, 1.5).lineTo(12, 4).stroke({ width: 1.2, color: ABYSS_ART.fishTooth });
  g.circle(5, -2, 1.3).fill({ color: ABYSS_ART.fishTooth });
  // The stalk of the lure arcs up and forward.
  g.moveTo(3, -6).quadraticCurveTo(8, -13, 13, -9).stroke({ width: 1, color: ABYSS_ART.fishEdge });
  return g;
}

function plank(): Graphics {
  const g = new Graphics();
  g.rect(0, 0, 48, 16).fill({ color: ABYSS_ART.plank });
  for (let i = 1; i < 4; i++) g.moveTo(0, i * 4).lineTo(48, i * 4);
  g.stroke({ width: 0.8, color: ABYSS_ART.plankDark, alpha: 0.7 });
  g.rect(0, 0, 48, 2).fill({ color: W, alpha: 0.18 });
  g.rect(0, 13, 48, 3).fill({ color: ABYSS_ART.plankDark, alpha: 0.7 });
  for (const x of [4, 44]) g.circle(x, 6, 1).fill({ color: ABYSS_ART.plankDark });
  return g;
}

function crack(): Graphics {
  const g = new Graphics();
  g.moveTo(10, 0).lineTo(14, 6).lineTo(9, 10).lineTo(12, 16);
  g.moveTo(32, 0).lineTo(29, 5).lineTo(35, 11).lineTo(31, 16);
  g.moveTo(14, 6).lineTo(24, 8).lineTo(29, 5);
  g.stroke({ width: 1.2, color: W });
  return g;
}

function angler(): Graphics {
  const g = new Graphics();
  g.poly([-20, 0, -34, -12, -30, 0, -34, 12]).fill({ color: ABYSS_ART.fishBody }).stroke({ width: 1.4, color: ABYSS_ART.fishEdge });
  g.ellipse(0, 0, 25, 17).fill({ color: ABYSS_ART.fishBody }).stroke({ width: 2, color: ABYSS_ART.fishEdge });
  g.poly([8, -4, 22, -10, 30, -4, 30, 2, 14, 2]).fill({ color: 0x05080e });
  for (let i = 0; i < 3; i++) g.poly([16 + i * 5, -2, 19 + i * 5, -2, 17.5 + i * 5, 3]).fill({ color: ABYSS_ART.fishTooth });
  g.circle(8, -5, 3.5).fill({ color: W });
  g.circle(8.5, -5, 1.4).fill({ color: 0x05080e });
  g.moveTo(-6, -15).lineTo(-2, -22).lineTo(4, -15).stroke({ width: 1.2, color: ABYSS_ART.fishEdge });
  return g;
}

function jaw(): Graphics {
  const g = new Graphics();
  g.poly([0, 0, 16, 3, 18, 9, 2, 8]).fill({ color: 0x05080e }).stroke({ width: 1, color: ABYSS_ART.fishEdge });
  for (let i = 0; i < 3; i++) g.poly([4 + i * 5, 3, 7 + i * 5, 3, 5.5 + i * 5, -1]).fill({ color: ABYSS_ART.fishTooth });
  return g;
}

function denHead(): Graphics {
  const g = new Graphics();
  const { denBody, denLit, denMouth, fishTooth } = ABYSS_ART;
  // Neck running off into the dark, a flat skull, a long upper jaw.
  g.moveTo(-200, -34).bezierCurveTo(-120, -62, -60, -58, -20, -46).bezierCurveTo(20, -44, 62, -30, 88, -10).quadraticCurveTo(92, -2, 82, 0).lineTo(0, 0).bezierCurveTo(-40, 22, -120, 30, -200, 26).closePath().fill({ color: denBody });
  g.moveTo(-200, -34).bezierCurveTo(-120, -62, -60, -58, -20, -46).bezierCurveTo(20, -44, 62, -30, 88, -10).stroke({ width: 3, color: denLit, cap: 'round' });
  g.moveTo(-190, -36).quadraticCurveTo(-120, -84, -40, -52).closePath().fill({ color: denLit, alpha: 0.7 });
  g.poly([0, 0, 82, 0, 70, -8, 10, -8]).fill({ color: denMouth });
  for (let i = 0; i < 7; i++) g.poly([10 + i * 11, -3, 18 + i * 11, -3, 15 + i * 11, 13 - (i % 2) * 4]).fill({ color: fishTooth });
  for (let i = 0; i < 6; i++) g.circle(-150 + i * 24, -18 + (i % 2) * 16, 5 - (i % 3)).fill({ color: denLit, alpha: 0.5 });
  for (const x of [-52, -40, -28]) g.moveTo(x, -8).quadraticCurveTo(x - 7, 2, x, 11).stroke({ width: 2, color: denMouth });
  g.ellipse(22, -27, 8, 6.5).fill({ color: LIGHT_CODE.moray });
  g.ellipse(24, -27, 2.2, 5.5).fill({ color: denMouth });
  g.moveTo(10, -36).lineTo(33, -31).stroke({ width: 3.5, color: denLit, cap: 'round' });
  return g;
}

function denJaw(): Graphics {
  const g = new Graphics();
  const { denBody, denLit, denMouth, fishTooth } = ABYSS_ART;
  g.moveTo(-30, 2).lineTo(76, 2).quadraticCurveTo(84, 8, 72, 16).bezierCurveTo(30, 28, -10, 28, -50, 22).closePath().fill({ color: denBody });
  g.moveTo(74, 15).bezierCurveTo(30, 28, -10, 28, -50, 22).stroke({ width: 2, color: denLit, alpha: 0.6 });
  g.poly([0, 1, 74, 2, 64, 8, 4, 8]).fill({ color: denMouth });
  for (let i = 0; i < 6; i++) g.poly([12 + i * 11, 4, 20 + i * 11, 4, 17 + i * 11, -9 + (i % 2) * 3]).fill({ color: fishTooth });
  return g;
}

function rockShape(w: number): Graphics {
  const g = new Graphics();
  const pts: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = w * (0.78 + 0.22 * ((i * 37) % 5) / 4);
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.poly(pts).fill({ color: SURFACE_ART.rock.base });
  g.poly([-w * 0.4, -w * 0.3, 0, -w * 0.55, w * 0.1, -w * 0.15]).fill({ color: SURFACE_ART.rock.light, alpha: 0.6 });
  return g;
}

function scrapShape(): Graphics {
  const g = new Graphics();
  g.poly([-16, -8, 4, -14, 18, -2, 12, 12, -10, 10]).fill({ color: SURFACE_ART.hull.base }).stroke({ width: 2, color: ABYSS_ART.plankCrack });
  g.circle(-6, -2, 1.6).fill({ color: SURFACE_ART.hull.rivet }).circle(8, 4, 1.6).fill({ color: SURFACE_ART.hull.rivet });
  g.moveTo(-10, 10).lineTo(0, 2).lineTo(6, 8).stroke({ width: 1, color: SURFACE_ART.hull.dark });
  return g;
}

export function abyssTextures(factory: TextureFactory): AbyssTextures {
  const t = factory.atlas('abyss', [
    { key: 'abyss/bell', build: bell, frame: new Rectangle(-64, -28, 128, 52) },
    { key: 'abyss/slickBell', build: slickBell, frame: new Rectangle(-64, -44, 128, 76) },
    { key: 'abyss/strand', build: strand, frame: new Rectangle(-6, 0, 12, 66) },
    { key: 'abyss/crate', build: crate, frame: new Rectangle(0, 0, 90, 46) },
    { key: 'abyss/lamp', build: lamp, frame: new Rectangle(-6, -6, 12, 12) },
    { key: 'abyss/node', build: node, frame: new Rectangle(-24, -18, 48, 32) },
    { key: 'abyss/stem', build: stem, frame: new Rectangle(-12, 0, 24, 108) },
    { key: 'abyss/fish', build: fish, frame: new Rectangle(-14, -16, 30, 26) },
    { key: 'abyss/plank', build: plank, frame: new Rectangle(0, 0, 48, 16) },
    { key: 'abyss/crack', build: crack, frame: new Rectangle(0, 0, 48, 16) },
    { key: 'abyss/angler', build: angler, frame: new Rectangle(-36, -24, 72, 48) },
    { key: 'abyss/jaw', build: jaw, frame: new Rectangle(0, -2, 20, 12) },
    { key: 'abyss/denHead', build: denHead, frame: new Rectangle(-200, -72, 294, 104) },
    { key: 'abyss/denJaw', build: denJaw, frame: new Rectangle(-52, -12, 138, 42) },
    { key: 'abyss/rock', build: () => rockShape(16), frame: new Rectangle(-20, -20, 40, 40) },
    { key: 'abyss/scrap', build: scrapShape, frame: new Rectangle(-18, -16, 38, 30) },
  ]);
  const get = (k: string) => t.get(`abyss/${k}`)!;
  return {
    bell: get('bell'),
    slickBell: get('slickBell'),
    strand: get('strand'),
    crate: get('crate'),
    lamp: get('lamp'),
    node: get('node'),
    stem: get('stem'),
    fish: get('fish'),
    plank: get('plank'),
    crack: get('crack'),
    angler: get('angler'),
    jaw: get('jaw'),
    denHead: get('denHead'),
    denJaw: get('denJaw'),
    rock: get('rock'),
    scrap: get('scrap'),
  };
}
