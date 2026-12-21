import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { WRECK_SURF as C } from './trenchPalette';

/**
 * The lying wreck (plan 11 D): what is left of the cabins once the ship rolls onto its side, atlas
 * `wreck-lying`, keys `wreck/lying-...`. Every piece is drawn as it is seen then: +y is down (the
 * new gravity). Origin = the anchor of each piece; a drawing in `assets/drawn/wreck/*.svg` with
 * the same frame replaces it.
 */
export interface LyingTextures {
  /** A cabin door lying on its side, 64×34, centred. */
  door: Texture;
  /** A bunk standing on its end against the old floor, 24×68, centred. */
  bunk: Texture;
  /** A table still bolted to the old floor, now sticking out sideways, 40×48, centred. */
  table: Texture;
  /** A run of old pipe, 128 long from (0, 0) along +x. */
  pipe: Texture;
  /** A torn cable hanging from (0, 0), 60 long. */
  cable: Texture;
  /** A lifeboat hanging from a bent davit, about 190×80, centred. */
  lifeboat: Texture;
  /** The funnel broken off and lying, about 220×110, centred. */
  funnel: Texture;
  /** An anchor hanging from (0, 0), 84 long. */
  anchor: Texture;
  /** A bent warning plate, 34×18, centred. */
  sign: Texture;
  /** A mattress sagging below (0, 0) (its top middle). */
  mattress: Texture;
  /** Table legs and a crossbar hanging below (0, 0). */
  legs: Texture;
  /** A crate hanging in straps below (0, 0). */
  crate: Texture;
  /** A door hanging by one hinge below (0, 0). */
  hatch: Texture;
  /** A porthole in the hull, radius 13, centred. */
  porthole: Texture;
  /** A torn plate bent down from the edge of a breach at (0, 0), toward +x. */
  tongue: Texture;
}

function door(): Graphics {
  const g = new Graphics();
  g.rect(-32, -17, 64, 34).fill({ color: C.plateDark });
  g.rect(-29, -14, 58, 28).fill({ color: C.woodDark });
  g.rect(-28, -13, 56, 3).fill({ color: C.woodLight, alpha: 0.5 });
  for (const y of [-6, 2, 9]) g.rect(-27, y, 54, 1).fill({ color: C.wood, alpha: 0.6 });
  // The round window sits at what used to be the top of the door.
  g.circle(17, 0, 7).fill({ color: C.nail });
  g.circle(17, 0, 5).fill({ color: C.deepWater });
  g.moveTo(14, -3).lineTo(18, 1).lineTo(15, 4).stroke({ width: 0.8, color: C.anemone, alpha: 0.6 });
  g.rect(-8, -14, 3, 7).fill({ color: C.nail });
  for (const x of [-30, 27]) for (const y of [-15, 12]) g.rect(x, y, 3, 3).fill({ color: C.ironLight });
  for (let i = 0; i < 5; i++) g.ellipse(-24 + rand(i, 201) * 40, -10 + rand(i, 202) * 20, 3 + rand(i, 203) * 4, 2).fill({ color: C.rust, alpha: 0.35 });
  return g;
}

function bunk(): Graphics {
  const g = new Graphics();
  for (const x of [-11, 8]) g.rect(x, -34, 3, 68).fill({ color: C.ironLight });
  for (let y = -30; y <= 28; y += 8) g.rect(-9, y, 18, 2).fill({ color: C.iron });
  for (const y of [-34, 31]) g.rect(-12, y, 24, 3).fill({ color: C.iron });
  // What is left of the bedding, slumped to the new floor.
  g.poly([-9, 8, 9, 14, 10, 31, -10, 31]).fill({ color: C.silt });
  g.poly([-9, 8, 9, 14, 8, 19, -9, 14]).fill({ color: C.siltLight, alpha: 0.7 });
  g.ellipse(-2, 26, 7, 4).fill({ color: C.plateDark, alpha: 0.35 });
  return g;
}

function table(): Graphics {
  const g = new Graphics();
  // The top, seen edge-on and upright; the legs still hold it to the old floor on the right.
  g.rect(-16, -22, 6, 44).fill({ color: C.wood });
  g.rect(-16, -22, 2, 44).fill({ color: C.woodLight, alpha: 0.7 });
  for (const y of [-14, 12]) g.rect(-10, y, 27, 3).fill({ color: C.ironLight });
  g.moveTo(-10, -12).lineTo(16, 12).stroke({ width: 1.6, color: C.iron });
  g.rect(16, -20, 3, 40).fill({ color: C.iron });
  return g;
}

function pipe(): Graphics {
  const g = new Graphics();
  g.rect(0, -5, 128, 10).fill({ color: C.iron });
  g.rect(0, -4, 128, 2.4).fill({ color: C.ironLight });
  g.rect(0, 3, 128, 2).fill({ color: C.plateDark });
  for (const x of [6, 66, 118]) g.rect(x, -8, 5, 16).fill({ color: C.ironLight, alpha: 0.9 });
  for (let i = 0; i < 6; i++) g.ellipse(10 + rand(i, 211) * 108, -2 + rand(i, 212) * 5, 3 + rand(i, 213) * 6, 2).fill({ color: C.rust, alpha: 0.55 });
  return g;
}

function cable(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0).bezierCurveTo(5, 14, -6, 30, 1, 52).stroke({ width: 2, color: C.seam, cap: 'round' });
  g.moveTo(1, 1).bezierCurveTo(6, 14, -5, 30, 2, 50).stroke({ width: 0.7, color: C.ironLight });
  g.rect(-2, 51, 6, 7).fill({ color: C.rust });
  for (const x of [-1.5, 1, 3.5]) g.rect(x, 57, 0.8, 3).fill({ color: C.nail });
  return g;
}

function lifeboat(): Graphics {
  const g = new Graphics();
  // The davit arm it hangs from, bent over.
  g.moveTo(-70, -40).quadraticCurveTo(-66, -20, -52, -12).stroke({ width: 7, color: C.iron, cap: 'round' });
  g.moveTo(-52, -12).lineTo(-52, -4).moveTo(62, -40).lineTo(62, -4).stroke({ width: 1.4, color: C.seam });
  const hull = [-90, -8, 92, -8, 82, 14, 58, 30, -50, 30, -74, 16];
  g.poly(hull).fill({ color: C.ring, alpha: 0.85 });
  for (const y of [0, 9, 18]) g.moveTo(-82 + y * 0.6, y).lineTo(86 - y * 0.8, y).stroke({ width: 1, color: C.woodDark, alpha: 0.7 });
  g.rect(-90, -12, 182, 5).fill({ color: C.ringStripe });
  // Stove in: a hole with splintered edges.
  g.poly([6, 6, 22, 2, 30, 16, 16, 24, 8, 16]).fill({ color: C.seam });
  g.poly([6, 6, 16, 12, 8, 16]).fill({ color: C.wood });
  for (let i = 0; i < 9; i++) g.ellipse(-70 + rand(i, 221) * 140, -2 + rand(i, 222) * 26, 4 + rand(i, 223) * 8, 2 + rand(i, 224) * 3).fill({ color: C.rust, alpha: 0.3 });
  g.moveTo(40, -10).lineTo(96, 24).stroke({ width: 3, color: C.wood });
  g.ellipse(97, 25, 8, 4).fill({ color: C.woodLight });
  return g;
}

function funnel(): Graphics {
  const g = new Graphics();
  g.poly([-108, -38, 80, -50, 108, -30, 104, 42, 72, 54, -104, 44, -112, 4]).fill({ color: C.plate });
  g.poly([-108, -38, 80, -50, 86, -40, -108, -26]).fill({ color: C.plateLight, alpha: 0.7 });
  g.poly([-108, 30, 100, 36, 72, 54, -104, 44]).fill({ color: C.plateDark, alpha: 0.8 });
  // The company band and the black rim of the mouth.
  g.poly([36, -47, 62, -49, 58, 53, 34, 52]).fill({ color: C.ringStripe, alpha: 0.75 });
  g.ellipse(92, 6, 17, 52).fill({ color: C.seam });
  g.ellipse(92, 6, 11, 40).fill({ color: C.deepWater, alpha: 0.6 });
  g.ellipse(92, 6, 17, 52).stroke({ width: 4, color: C.ironLight });
  for (const x of [-84, -40, 6]) {
    g.moveTo(x, -40).lineTo(x + 3, 48).stroke({ width: 2, color: C.seam, alpha: 0.7 });
    for (let y = -32; y < 44; y += 12) g.circle(x + 5, y, 1.5).fill({ color: C.nail, alpha: 0.7 });
  }
  // Torn base on the left.
  g.poly([-112, 4, -96, -8, -108, -38, -88, -30, -92, 16, -104, 44]).fill({ color: C.rustDark });
  for (let i = 0; i < 12; i++) g.ellipse(-90 + rand(i, 231) * 170, -30 + rand(i, 232) * 70, 5 + rand(i, 233) * 10, 3 + rand(i, 234) * 4).fill({ color: C.rust, alpha: 0.35 });
  return g;
}

function anchor(): Graphics {
  const g = new Graphics();
  for (let y = 4; y < 30; y += 7) g.ellipse(0, y, 2.6, 4.4).stroke({ width: 1.8, color: C.ironLight });
  g.circle(0, 34, 6).stroke({ width: 4, color: C.iron });
  g.rect(-3, 38, 6, 38).fill({ color: C.iron });
  g.rect(-17, 45, 34, 5).fill({ color: C.iron });
  g.moveTo(-24, 62).quadraticCurveTo(-18, 80, 0, 80).quadraticCurveTo(18, 80, 24, 62).stroke({ width: 6, color: C.iron, cap: 'round' });
  g.poly([-28, 66, -24, 56, -18, 64]).fill({ color: C.iron }).poly([28, 66, 24, 56, 18, 64]).fill({ color: C.iron });
  g.rect(-2, 40, 1.6, 34).fill({ color: C.ironLight, alpha: 0.7 });
  g.ellipse(6, 70, 6, 4).fill({ color: C.rust, alpha: 0.7 });
  return g;
}

function sign(): Graphics {
  const g = new Graphics();
  g.poly([-16, -8, 15, -9, 17, 7, -14, 9]).fill({ color: C.sheenGold, alpha: 0.75 });
  for (let x = -12; x < 14; x += 9) g.poly([x, -8, x + 4, -8, x - 2, 8, x - 6, 8]).fill({ color: C.seam, alpha: 0.85 });
  g.circle(-12, -5, 1.2).fill({ color: C.nail }).circle(12, 5, 1.2).fill({ color: C.nail });
  return g;
}

function mattress(): Graphics {
  const g = new Graphics();
  g.moveTo(-26, 0).bezierCurveTo(-30, 16, -8, 20, 4, 14).bezierCurveTo(16, 8, 26, 14, 22, 0).closePath().fill({ color: C.silt });
  for (const x of [-18, -8, 2, 12]) g.moveTo(x, 1).lineTo(x - 2, 12).stroke({ width: 1.4, color: C.cargoDark, alpha: 0.6 });
  g.moveTo(-26, 0).bezierCurveTo(-30, 16, -8, 20, 4, 14).stroke({ width: 1, color: C.plateDark });
  return g;
}

function legs(): Graphics {
  const g = new Graphics();
  for (const x of [-16, 13]) {
    g.rect(x, 0, 3, 22).fill({ color: C.ironLight });
    g.rect(x - 1.5, 22, 6, 3).fill({ color: C.iron });
  }
  g.moveTo(-14, 6).lineTo(14, 18).moveTo(14, 6).lineTo(-14, 18).stroke({ width: 1.4, color: C.iron });
  return g;
}

function crate(): Graphics {
  const g = new Graphics();
  g.moveTo(-14, 0).lineTo(-13, 12).moveTo(14, 0).lineTo(13, 12).stroke({ width: 1.6, color: C.silt });
  g.rect(-16, 10, 32, 22).fill({ color: C.cargo });
  g.rect(-16, 10, 32, 3).fill({ color: C.plateLight, alpha: 0.45 });
  g.moveTo(-16, 10).lineTo(16, 32).moveTo(16, 10).lineTo(-16, 32).stroke({ width: 2.4, color: C.cargoDark });
  g.rect(-6, 17, 12, 6).fill({ color: C.cargoStencil, alpha: 0.6 });
  return g;
}

function hatch(): Graphics {
  const g = new Graphics();
  g.rect(-2, -2, 6, 6).fill({ color: C.ironLight });
  const panel = [0, 2, 20, 6, 10, 46, -10, 42];
  g.poly(panel).fill({ color: C.woodDark });
  g.poly(panel).stroke({ width: 2, color: C.iron });
  g.circle(6, 14, 4.5).fill({ color: C.nail });
  g.circle(6, 14, 3).fill({ color: C.deepWater });
  g.moveTo(-3, 30).lineTo(12, 33).stroke({ width: 1, color: C.wood });
  return g;
}

function porthole(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 13).fill({ color: C.ironLight });
  g.circle(0, 0, 9).fill({ color: C.deepWater });
  for (let i = 0; i < 8; i++) g.circle(Math.cos((i * Math.PI) / 4) * 11, Math.sin((i * Math.PI) / 4) * 11, 1).fill({ color: C.seam });
  g.moveTo(-5, -4).quadraticCurveTo(-1, -8, 4, -6).stroke({ width: 1.2, color: C.wet, alpha: 0.45 });
  g.circle(0, 0, 13).stroke({ width: 1.2, color: C.rust, alpha: 0.7 });
  return g;
}

function tongue(): Graphics {
  const g = new Graphics();
  g.poly([0, -2, 14, 4, 24, 16, 20, 30, 14, 18, 9, 24, 6, 12, 0, 8]).fill({ color: C.rustDark });
  g.poly([0, -2, 14, 4, 22, 15, 12, 10, 0, 3]).fill({ color: C.rust, alpha: 0.85 });
  g.moveTo(0, -2).lineTo(14, 4).lineTo(24, 16).stroke({ width: 1.2, color: C.rustLight, alpha: 0.8 });
  return g;
}

export function lyingTextures(factory: TextureFactory): LyingTextures {
  const t = factory.atlas('wreck-lying', [
    { key: 'wreck/lying-door', build: door, frame: new Rectangle(-33, -18, 66, 36) },
    { key: 'wreck/lying-bunk', build: bunk, frame: new Rectangle(-13, -35, 26, 70) },
    { key: 'wreck/lying-table', build: table, frame: new Rectangle(-17, -23, 37, 46) },
    { key: 'wreck/lying-pipe', build: pipe, frame: new Rectangle(0, -9, 128, 18) },
    { key: 'wreck/lying-cable', build: cable, frame: new Rectangle(-6, -1, 13, 62) },
    { key: 'wreck/lying-lifeboat', build: lifeboat, frame: new Rectangle(-94, -44, 200, 76) },
    { key: 'wreck/lying-funnel', build: funnel, frame: new Rectangle(-115, -53, 228, 110) },
    { key: 'wreck/lying-anchor', build: anchor, frame: new Rectangle(-29, -1, 58, 85) },
    { key: 'wreck/lying-sign', build: sign, frame: new Rectangle(-17, -10, 35, 20) },
    { key: 'wreck/lying-mattress', build: mattress, frame: new Rectangle(-29, -1, 56, 20) },
    { key: 'wreck/lying-legs', build: legs, frame: new Rectangle(-18, 0, 36, 26) },
    { key: 'wreck/lying-crate', build: crate, frame: new Rectangle(-17, -1, 34, 34) },
    { key: 'wreck/lying-hatch', build: hatch, frame: new Rectangle(-11, -3, 33, 50) },
    { key: 'wreck/lying-porthole', build: porthole, frame: new Rectangle(-14, -14, 28, 28) },
    { key: 'wreck/lying-tongue', build: tongue, frame: new Rectangle(-1, -3, 27, 34) },
  ]);
  const get = (k: string) => t.get(`wreck/lying-${k}`)!;
  return {
    door: get('door'),
    bunk: get('bunk'),
    table: get('table'),
    pipe: get('pipe'),
    cable: get('cable'),
    lifeboat: get('lifeboat'),
    funnel: get('funnel'),
    anchor: get('anchor'),
    sign: get('sign'),
    mattress: get('mattress'),
    legs: get('legs'),
    crate: get('crate'),
    hatch: get('hatch'),
    porthole: get('porthole'),
    tongue: get('tongue'),
  };
}
