import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { rand } from '../view/backdropLooks';
import { WRECK_SURF as C } from './trenchPalette';

/**
 * What is left standing on the main deck (plan 12 E), atlas `wreck-deck`, keys `wreck/deck-*`, and
 * the wreck's loose tables (`wreck/table-WxH`). Deck pieces stand on (0, 0), the middle of their foot.
 */
export interface DeckTextures {
  /** The deckhouse behind the hatch, 250×210: windows, a torn roof, a door hanging open. */
  house: Texture;
  /** The bent funnel, 90×150. */
  funnel: Texture;
  /** One bay of railing, 60×40, and one that is torn off. */
  rail: Texture;
  railTorn: Texture;
  /** The capstan with rope still on it, 56×48. */
  capstan: Texture;
  /** A coil of rope on the planks, 46×16. */
  coil: Texture;
  /** A davit arm with torn falls, 60×120. */
  davit: Texture;
  /** A snapped line hanging from (0, 0), 110 long. */
  line: Texture;
  /** A table that slides about: top-left corner at the origin, legs under it. */
  table(w: number, h: number): Texture;
}

const rust = (g: Graphics, seed: number, x: number, y: number, w: number, h: number, n: number): void => {
  for (let i = 0; i < n; i++) g.ellipse(x + rand(i, seed) * w, y + rand(i, seed + 1) * h, 3 + rand(i, seed + 2) * 8, 2 + rand(i, seed + 3) * 4).fill({ color: C.rust, alpha: 0.4 });
};

function house(): Graphics {
  const g = new Graphics();
  // Walls; the roof is gone on the right, torn down in steps.
  g.poly([-120, 0, -120, -176, -112, -182, 14, -186, 30, -150, 52, -158, 66, -112, 92, -120, 104, -70, 118, -62, 122, 0]).fill({ color: C.plate });
  for (const y of [-40, -84, -128]) g.moveTo(-120, y).lineTo(y < -100 ? 58 : 100, y);
  g.stroke({ width: 1.4, color: C.seam, alpha: 0.8 });
  g.poly([-120, -176, -112, -182, 14, -186, 20, -172, -120, -166]).fill({ color: C.plateLight });
  // Bridge windows: two whole, one smashed.
  for (const [i, x] of [-104, -66, -28].entries()) {
    g.roundRect(x, -158, 28, 24, 3).fill({ color: i === 2 ? C.seam : C.deepWater }).stroke({ width: 2.4, color: C.plateDark });
    if (i < 2) g.moveTo(x + 5, -138).lineTo(x + 14, -154).stroke({ width: 1.6, color: C.plateLight, alpha: 0.6 });
  }
  g.poly([-28, -158, -16, -146, -22, -136]).fill({ color: C.deepWater });
  // A door hanging open and the dark behind it.
  g.roundRect(-92, -72, 34, 72, 4).fill({ color: C.seam });
  g.poly([-58, -72, -44, -66, -46, 4, -58, 0]).fill({ color: C.plateLight }).stroke({ width: 1.2, color: C.plateDark });
  g.circle(28, -58, 13).fill({ color: C.deepWater }).stroke({ width: 3.4, color: C.plateDark });
  // Bare frames where the plating fell away.
  for (const x of [44, 78, 104]) g.moveTo(x, 0).lineTo(x + 4, -100 - rand(x, 901) * 60).stroke({ width: 3, color: C.plateDark });
  rust(g, 902, -116, -170, 210, 160, 22);
  for (const [x, len] of [[-100, 26], [-10, 34], [60, 30]]) g.rect(x, -128, 3, len).fill({ color: C.rustDark, alpha: 0.6 });
  return g;
}

function funnel(): Graphics {
  const g = new Graphics();
  g.poly([-26, 0, -18, -128, 24, -136, 30, 0]).fill({ color: C.plate });
  g.poly([-26, 0, -18, -128, -8, -130, -12, 0]).fill({ color: C.plateLight, alpha: 0.6 });
  g.poly([16, 0, 14, -134, 24, -136, 30, 0]).fill({ color: C.plateDark, alpha: 0.7 });
  g.poly([-20, -96, 26, -102, 26, -80, -21, -74]).fill({ color: C.ringStripe, alpha: 0.5 });
  g.ellipse(3, -132, 22, 6).fill({ color: C.seam }).stroke({ width: 2, color: C.plateLight });
  rust(g, 911, -20, -124, 44, 110, 10);
  return g;
}

function rail(torn: boolean): Graphics {
  const g = new Graphics();
  if (torn) {
    g.moveTo(-28, 0).lineTo(-30, -36).moveTo(-30, -34).quadraticCurveTo(-8, -34, 4, -14).moveTo(-29, -18).quadraticCurveTo(-14, -18, -8, -4).moveTo(28, 0).lineTo(34, -18);
  } else {
    g.moveTo(-28, 0).lineTo(-28, -37).moveTo(0, 0).lineTo(0, -36);
    for (const y of [-36, -24, -12]) g.moveTo(-30, y).quadraticCurveTo(0, y + 1.5, 30, y);
  }
  g.stroke({ width: 2.6, color: C.plateLight, cap: 'round' });
  g.circle(-29, torn ? -36 : -38, 2.6).fill({ color: C.nail });
  // Weed and rust have taken hold.
  for (let i = 0; i < 4; i++) g.circle(-28 + rand(i, 921) * 26, -36 + rand(i, 922) * 6, 1.8).fill({ color: C.rust, alpha: 0.8 });
  return g;
}

function capstan(): Graphics {
  const g = new Graphics();
  g.roundRect(-25, -7, 50, 7, 2).fill({ color: C.plateDark });
  g.poly([-20, -7, -11, -16, -11, -30, -17, -37, 17, -37, 11, -30, 11, -16, 20, -7]).fill({ color: C.plate });
  for (let i = 0; i < 4; i++) g.roundRect(-13, -28 + i * 4, 26, 3.4, 1.7).fill({ color: i % 2 ? C.wood : C.woodLight });
  g.roundRect(-18, -44, 36, 8, 4).fill({ color: C.plateLight });
  for (const x of [-10, 0, 10]) g.rect(x - 2, -42, 4, 4).fill({ color: C.seam });
  g.moveTo(12, -16).quadraticCurveTo(22, -14, 27, -1).stroke({ width: 3, color: C.wood, cap: 'round' });
  rust(g, 931, -18, -40, 32, 32, 6);
  return g;
}

function coil(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 3; i++) g.ellipse(0, -4 - i * 3, 20 - i * 2, 4).stroke({ width: 3, color: i % 2 ? C.wood : C.woodLight });
  g.moveTo(18, -3).quadraticCurveTo(26, 0, 23, -1).stroke({ width: 3, color: C.wood, cap: 'round' });
  return g;
}

function davit(): Graphics {
  const g = new Graphics();
  g.moveTo(-14, 0).lineTo(-14, -78).quadraticCurveTo(-13, -110, 16, -110).stroke({ width: 6, color: C.plate, cap: 'round' });
  g.moveTo(-16, -4).lineTo(-16, -78).stroke({ width: 1.6, color: C.plateLight, alpha: 0.7 });
  g.rect(-22, -6, 17, 6).fill({ color: C.plateDark });
  g.moveTo(15, -108).quadraticCurveTo(19, -80, 14, -58).moveTo(11, -108).quadraticCurveTo(9, -90, 12, -76).stroke({ width: 1.6, color: C.woodLight });
  g.circle(14, -56, 4).stroke({ width: 2, color: C.wood });
  return g;
}

function line(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0).bezierCurveTo(6, 34, -7, 66, 3, 100).stroke({ width: 2, color: C.wood });
  g.moveTo(3, 100).lineTo(-1, 109).moveTo(3, 100).lineTo(4, 110).moveTo(3, 100).lineTo(8, 107).stroke({ width: 1, color: C.woodLight });
  return g;
}

function table(w: number, h: number): Graphics {
  const g = new Graphics();
  const top = Math.min(h, 9);
  // The iron frame and splayed legs under a thick wooden top.
  g.rect(5, top, w - 10, Math.max(2, h - top)).fill({ color: C.woodDark });
  for (const [x, lean] of [[13, -4], [w - 13, 4]]) g.moveTo(x, top).lineTo(x + lean, h + 11).stroke({ width: 4, color: C.plate, cap: 'round' });
  g.moveTo(13, h + 1).lineTo(w - 13, h + 1).stroke({ width: 1.6, color: C.plate });
  g.roundRect(0, 0, w, top, 2).fill({ color: C.wood });
  g.rect(1, 0, w - 2, 2.4).fill({ color: C.woodLight });
  for (let x = 14, i = 0; x < w - 8; x += 17 + rand(i, 941) * 9, i++) g.moveTo(x, 3).lineTo(x + 5, 5.5);
  g.stroke({ width: 1, color: C.woodDark, alpha: 0.7 });
  for (const x of [5, w - 5]) g.rect(x - 3, 0, 6, top).fill({ color: C.rustDark }).circle(x, top / 2, 1.2).fill({ color: C.nail });
  return g;
}

export function deckTextures(factory: TextureFactory): DeckTextures {
  const t = factory.atlas('wreck-deck', [
    { key: 'wreck/deck-house', build: house, frame: new Rectangle(-126, -190, 252, 196) },
    { key: 'wreck/deck-funnel', build: funnel, frame: new Rectangle(-32, -142, 66, 144) },
    { key: 'wreck/deck-rail', build: () => rail(false), frame: new Rectangle(-33, -42, 66, 44) },
    { key: 'wreck/deck-railTorn', build: () => rail(true), frame: new Rectangle(-34, -42, 72, 44) },
    { key: 'wreck/deck-capstan', build: capstan, frame: new Rectangle(-28, -46, 58, 48) },
    { key: 'wreck/deck-coil', build: coil, frame: new Rectangle(-25, -18, 52, 20) },
    { key: 'wreck/deck-davit', build: davit, frame: new Rectangle(-25, -116, 50, 118) },
    { key: 'wreck/deck-line', build: line, frame: new Rectangle(-10, 0, 22, 112) },
  ]);
  const get = (k: string): Texture => t.get(`wreck/deck-${k}`)!;
  return {
    house: get('house'), funnel: get('funnel'), rail: get('rail'), railTorn: get('railTorn'),
    capstan: get('capstan'), coil: get('coil'), davit: get('davit'), line: get('line'),
    table: (w, h) => factory.bake(`wreck/table-${w}x${h}`, () => table(w, h), new Rectangle(-1, -1, w + 2, h + 15)),
  };
}
