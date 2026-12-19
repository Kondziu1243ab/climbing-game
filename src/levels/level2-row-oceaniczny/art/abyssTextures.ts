import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { ABYSS_ART, SURFACE_ART } from './trenchPalette';

/**
 * Textures of the Abyss's living platforms (plan 10 §3.2, Etap D), atlas `abyss`, keys `abyss/...`.
 * Pieces tinted by the view are drawn in white; each key can be replaced by `assets/drawn/abyss/*.svg`
 * with the same frame (origin = anchor). Nothing here depends on "up": the river turns the world.
 */
export interface AbyssTextures {
  /** Jelly bell, 120 wide: top line of the grippy cap at y = 0, dome above, skirt below. */
  bell: Texture;
  /**
   * The river's jelly bell, 120 wide (plan 10 follow-up): a taller glassy dome with a bright
   * specular streak and slime drips at the flanks, barbs along the whole underside. Same anchor
   * as `bell` (the top line of the cap at y = 0).
   */
  slickBell: Texture;
  /** One stinging strand hanging down from y = 0, 64 long. */
  strand: Texture;
  /** Cargo container 90×46 with ABYSS convoy marking (own colours). */
  crate: Texture;
  /** Position lamp of a crate (white, tinted). */
  lamp: Texture;
  /** Node of the living ladder, white-blue core (white, tinted). */
  node: Texture;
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
  // Tall glassy dome, inner dome, outline.
  g.moveTo(-60, 14).bezierCurveTo(-64, -40, 64, -40, 60, 14).closePath().fill({ color: W, alpha: 0.5 });
  g.moveTo(-46, 12).bezierCurveTo(-48, -26, 48, -26, 46, 12).closePath().fill({ color: W, alpha: 0.28 });
  g.moveTo(-60, 14).bezierCurveTo(-64, -40, 64, -40, 60, 14).stroke({ width: 2, color: W, alpha: 0.95 });
  // The wet shine: a bright streak and a spot on the upper left.
  g.moveTo(-40, -6).bezierCurveTo(-42, -22, -26, -30, -10, -30).stroke({ width: 4, color: W, alpha: 1 });
  g.circle(-2, -29, 2.4).fill({ color: W });
  // Slime drips at the flanks.
  for (const dx of [-57, 55, 34, -30]) {
    g.moveTo(dx, 12).lineTo(dx, 22).stroke({ width: 2, color: W, alpha: 0.7 });
    g.circle(dx, 26, 3.2).fill({ color: W, alpha: 0.85 });
  }
  // Barbs all along the underside (the whole underside stings).
  for (let x = -54; x <= 54; x += 9) g.poly([x - 4.5, 13, x + 4.5, 13, x, 25]).fill({ color: W, alpha: 0.9 });
  // The cap line: a thin glossy rim, broken in the middle by the shine.
  g.roundRect(-52, -1.2, 40, 2.4, 1.2).fill({ color: W, alpha: 0.8 });
  g.roundRect(12, -1.2, 40, 2.4, 1.2).fill({ color: W, alpha: 0.8 });
  return g;
}

function strand(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0);
  for (let k = 1; k <= 8; k++) g.lineTo(Math.sin(k * 1.3) * 2.2, k * 8);
  g.stroke({ width: 1.8, color: W, alpha: 0.9 });
  for (let k = 2; k <= 8; k += 2) g.circle(Math.sin(k * 1.3) * 2.2, k * 8, 1.5).fill({ color: W });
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
  g.circle(0, 0, 11).fill({ color: W, alpha: 0.35 }).stroke({ width: 1.8, color: W, alpha: 0.9 });
  g.circle(-2, -2, 4.5).fill({ color: W, alpha: 0.9 });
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

function rockShape(w: number): Graphics {
  const g = new Graphics();
  const pts: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = w * (0.78 + 0.22 * ((i * 37) % 5) / 4);
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.poly(pts).fill({ color: SURFACE_ART.rock.base }).stroke({ width: 2, color: SURFACE_ART.rock.rim });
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
    { key: 'abyss/node', build: node, frame: new Rectangle(-13, -13, 26, 26) },
    { key: 'abyss/fish', build: fish, frame: new Rectangle(-14, -16, 30, 26) },
    { key: 'abyss/plank', build: plank, frame: new Rectangle(0, 0, 48, 16) },
    { key: 'abyss/crack', build: crack, frame: new Rectangle(0, 0, 48, 16) },
    { key: 'abyss/angler', build: angler, frame: new Rectangle(-36, -24, 72, 48) },
    { key: 'abyss/jaw', build: jaw, frame: new Rectangle(0, -2, 20, 12) },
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
    fish: get('fish'),
    plank: get('plank'),
    crack: get('crack'),
    angler: get('angler'),
    jaw: get('jaw'),
    rock: get('rock'),
    scrap: get('scrap'),
  };
}
