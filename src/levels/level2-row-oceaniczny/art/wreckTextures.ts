import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { rand } from '../view/backdropLooks';
import type { TextureFactory } from '../../../art/TextureFactory';
import { WRECK_ART, WRECK_SURF } from './trenchPalette';

/**
 * Textures of the wreck's moving parts (plan 10 §3.7, Etap F), atlas `wreck`, keys `wreck/...`.
 * Origin = the anchor of each piece; a drawing in `assets/drawn/wreck/*.svg` with the same frame
 * replaces it. Pieces the view tints or turns are drawn without an "up".
 */
export interface WreckTextures {
  /** Hook: grip ring around (0,0), curl below. */
  hook: Texture;
  /** One chain link, 6×12, centred. */
  link: Texture;
  /** Valve wheel with spokes, radius 17, centred (white-grey, tinted by state). */
  wheel: Texture;
  /** Crawling isopod, facing +X, legs on the +Y side (the surface), centred. */
  isopod: Texture;
  /** Curled isopod ball, radius 13. */
  ball: Texture;
  /** Emergency lamp: a caged shade, hanging point at (0,0). */
  lamp: Texture;
  /** Open book (the captain's log). */
  book: Texture;
  /** Mast / yard segment, 18 wide, 64 long, from (0,0) down along +Y (stretched to length). */
  mast: Texture;
  /** A torn sail hanging from a yard: top edge on (0, 0), 80 wide, 72 long. */
  sail: Texture;
  /** A streamer of weed hanging from (0, 0), 40 long. */
  kelp: Texture;
}

const W = 0xffffff;

function hook(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 13).fill({ color: W, alpha: 0.2 }).stroke({ width: 3, color: W });
  g.arc(0, 21, 9, Math.PI * 1.1, Math.PI * 2.15).stroke({ width: 4, color: WRECK_ART.hook });
  g.rect(-4, -17, 8, 5).fill({ color: WRECK_ART.steel });
  return g;
}

function link(): Graphics {
  return new Graphics().ellipse(0, 0, 3, 5.5).stroke({ width: 2, color: WRECK_ART.steel });
}

function wheel(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 17).stroke({ width: 4, color: W });
  g.circle(0, 0, 20).stroke({ width: 1.2, color: W, alpha: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.moveTo(0, 0).lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
  }
  g.stroke({ width: 2.4, color: W });
  g.circle(0, 0, 4.5).fill({ color: W });
  return g;
}

function isopod(): Graphics {
  const g = new Graphics();
  for (let i = -3; i <= 3; i++) g.moveTo(i * 4, 6).lineTo(i * 4, 17);
  g.stroke({ width: 2, color: WRECK_ART.isoLegs });
  g.ellipse(0, 0, 20, 11).fill({ color: WRECK_ART.isoShell }).stroke({ width: 2, color: WRECK_ART.isoEdge });
  for (let s = -2; s <= 2; s++) g.moveTo(s * 6, -9).lineTo(s * 6, 9);
  g.stroke({ width: 1.4, color: WRECK_ART.isoEdge });
  g.rect(-18, -8, 36, 3).fill({ color: W, alpha: 0.14 });
  g.circle(17, -3, 2.4).fill({ color: WRECK_ART.isoEye });
  g.moveTo(19, -6).lineTo(25, -10).moveTo(19, -4).lineTo(26, -5).stroke({ width: 1, color: WRECK_ART.isoEdge });
  return g;
}

function ball(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 13).fill({ color: WRECK_ART.isoShell }).stroke({ width: 2, color: WRECK_ART.isoEdge });
  for (let s = -1; s <= 1; s++) g.arc(0, 0, 10 - Math.abs(s) * 3, Math.PI * 1.1, Math.PI * 1.9).stroke({ width: 1.4, color: WRECK_ART.isoEdge });
  return g;
}

function lamp(): Graphics {
  const g = new Graphics();
  g.rect(-1, -10, 2, 10).fill({ color: WRECK_ART.steelDark });
  g.roundRect(-8, 0, 16, 12, 4).fill({ color: WRECK_ART.lampShade }).stroke({ width: 1.2, color: WRECK_ART.steelDark });
  g.circle(0, 6, 3.4).fill({ color: W });
  for (const x of [-4, 0, 4]) g.moveTo(x, 1).lineTo(x, 11);
  g.stroke({ width: 0.8, color: WRECK_ART.steelDark, alpha: 0.8 });
  return g;
}

function book(): Graphics {
  const g = new Graphics();
  g.poly([-13, -6, 0, -3, 13, -6, 13, 7, 0, 10, -13, 7]).fill({ color: WRECK_ART.book });
  g.poly([-11, -4, -1, -1, -1, 7, -11, 5]).fill({ color: WRECK_ART.bookPages });
  g.poly([11, -4, 1, -1, 1, 7, 11, 5]).fill({ color: WRECK_ART.bookPages });
  g.moveTo(-9, 0).lineTo(-3, 1.5).moveTo(-9, 3).lineTo(-3, 4.5).moveTo(9, 0).lineTo(3, 1.5).stroke({ width: 0.7, color: WRECK_ART.book, alpha: 0.7 });
  return g;
}

/** A section of the wooden mast (stretched along the pole): grain, iron bands, a green film. */
function mast(): Graphics {
  const g = new Graphics();
  g.rect(-9, 0, 18, 64).fill({ color: WRECK_ART.mast });
  g.rect(-9, 0, 4, 64).fill({ color: W, alpha: 0.12 });
  g.rect(4, 0, 5, 64).fill({ color: WRECK_SURF.woodDark, alpha: 0.6 });
  for (const x of [-5, -1, 2]) g.moveTo(x, 0).lineTo(x + 0.6, 64);
  g.stroke({ width: 0.7, color: WRECK_SURF.woodDark, alpha: 0.55 });
  for (const y of [12, 46]) g.rect(-9.5, y, 19, 1.5).fill({ color: WRECK_SURF.rust, alpha: 0.35 });
  g.ellipse(-3, 30, 4, 9).fill({ color: WRECK_SURF.biofilm, alpha: 0.3 });
  return g;
}

/** What is left of a sail: grey cloth with rents and a ragged hem, hanging from its yard. */
function sail(): Graphics {
  const g = new Graphics();
  const hem: number[] = [];
  for (let i = 0; i <= 10; i++) hem.push(36 - i * 7.2, 40 + rand(i, 7) * 32);
  g.poly([-40, 0, 40, 0, 38, 30, ...hem, -38, 26]).fill({ color: WRECK_SURF.sail, alpha: 0.85 });
  // Folds and a darker, waterlogged lower part.
  for (const x of [-24, -6, 14, 30]) g.poly([x - 1.5, 2, x + 1.5, 2, x + 3, 50, x - 2, 46]).fill({ color: WRECK_SURF.sailDark, alpha: 0.45 });
  g.poly([-38, 26, 38, 30, ...hem]).fill({ color: WRECK_SURF.sailDark, alpha: 0.35 });
  // Rents through which the dark shows.
  for (const [x, y, w, h] of [[-20, 18, 8, 14], [10, 26, 10, 9], [24, 12, 5, 10]] as const) g.poly([x, y, x + w, y + h * 0.3, x + w * 0.6, y + h, x - w * 0.2, y + h * 0.6]).cut();
  g.rect(-40, 0, 80, 3).fill({ color: WRECK_SURF.sailDark, alpha: 0.8 });
  return g;
}

function kelp(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0).bezierCurveTo(4, 10, -4, 20, 1, 30).bezierCurveTo(3, 34, -1, 37, 0, 40).stroke({ width: 2.2, color: WRECK_SURF.kelp, alpha: 0.9, cap: 'round' });
  for (const y of [8, 17, 26, 34]) g.ellipse(y % 2 ? 2.5 : -2.5, y, 3, 1.4).fill({ color: WRECK_SURF.biofilm, alpha: 0.8 });
  return g;
}

export function wreckTextures(factory: TextureFactory): WreckTextures {
  const t = factory.atlas('wreck', [
    { key: 'wreck/hook', build: hook, frame: new Rectangle(-16, -18, 32, 50) },
    { key: 'wreck/link', build: link, frame: new Rectangle(-4, -7, 8, 14) },
    { key: 'wreck/wheel', build: wheel, frame: new Rectangle(-22, -22, 44, 44) },
    { key: 'wreck/isopod', build: isopod, frame: new Rectangle(-24, -14, 52, 34) },
    { key: 'wreck/ball', build: ball, frame: new Rectangle(-15, -15, 30, 30) },
    { key: 'wreck/lamp', build: lamp, frame: new Rectangle(-10, -11, 20, 24) },
    { key: 'wreck/book', build: book, frame: new Rectangle(-15, -8, 30, 20) },
    { key: 'wreck/mast', build: mast, frame: new Rectangle(-10, 0, 20, 64) },
    { key: 'wreck/sail', build: sail, frame: new Rectangle(-40, 0, 80, 73) },
    { key: 'wreck/kelp', build: kelp, frame: new Rectangle(-6, -1, 12, 42) },
  ]);
  const get = (k: string) => t.get(`wreck/${k}`)!;
  return { hook: get('hook'), link: get('link'), wheel: get('wheel'), isopod: get('isopod'), ball: get('ball'), lamp: get('lamp'), book: get('book'), mast: get('mast'), sail: get('sail'), kelp: get('kelp') };
}
