import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, SHAFT_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Ventilation-shaft hazards (plan 03, K6), atlas `shaft`: lock clamps and the closing bulkheads of
 * the chase. Keys `shaft/<piece>`; every piece can later be swapped for a drawn asset.
 */
export interface ShaftTextures {
  /** Clamp bolt body, 9-sliced to the bolt length and height (face on the right). */
  bolt: Texture;
  /** Wall rail the bolts run in (9-sliced in height), with a lamp housing at the top. */
  rail: Texture;
  /** One 10 px repeat of the yellow-black bolt face (stacked down the face). */
  face: Texture;
  /** Vertical dash of the closing-path outline (white, tinted). */
  dash: Texture;
  /** Bulkhead wing: a heavy plate 9-sliced across, hazard edge on the right (mirrored for the left). */
  wing: Texture;
  /** Soft vertical gradient (white at the bottom → clear at the top), tinted and stretched. */
  glowBand: Texture;
  /** Plain white block for flat fills (tinted and stretched). */
  block: Texture;
}

export const BOLT_SLICE = 8;
export const RAIL_SLICE = 10;
export const WING_SLICE = 14;
export const WING_H = 30;
export const FACE_REPEAT = 10;
export const GLOW_BAND_H = 64;

const W = 0xffffff;

function bolt(): Graphics {
  const p = SHAFT_PALETTE;
  const g = new Graphics().roundRect(0, 0, 40, 32, 3).fill({ color: p.bolt });
  // Machined grooves along the bolt and a bright top edge.
  for (const y of [8, 16, 24]) g.rect(4, y, 28, 1.5).fill({ color: p.plateDark, alpha: 0.6 });
  g.rect(0, 1, 40, 2).fill({ color: p.boltLight, alpha: 0.55 });
  g.rect(0, 29, 40, 3).fill({ color: p.plateDark, alpha: 0.7 });
  return g;
}

function rail(): Graphics {
  const p = SHAFT_PALETTE;
  const g = new Graphics().rect(0, 0, 12, 32).fill({ color: p.plateDark }).rect(9, 0, 3, 32).fill({ color: p.plateLight, alpha: 0.5 });
  g.circle(6, 6, 1.6).circle(6, 26, 1.6).fill({ color: p.rivet });
  return g;
}

function face(): Graphics {
  return new Graphics()
    .rect(0, 0, 12, 5)
    .fill({ color: HAZARD_PALETTE.stripeA })
    .rect(0, 5, 12, 5)
    .fill({ color: HAZARD_PALETTE.stripeB });
}

function wing(): Graphics {
  const p = SHAFT_PALETTE;
  const g = new Graphics().rect(0, 0, 60, WING_H).fill({ color: p.plate });
  g.rect(0, 0, 60, 3).fill({ color: p.plateLight, alpha: 0.7 });
  g.rect(0, WING_H - 4, 60, 4).fill({ color: p.plateDark });
  // Ribs and rivets in the middle (stretched), the hazard edge at the leading (right) end.
  g.rect(20, 6, 3, WING_H - 12).rect(36, 6, 3, WING_H - 12).fill({ color: p.plateDark, alpha: 0.7 });
  g.circle(6, 8, 1.5).circle(6, WING_H - 9, 1.5).fill({ color: p.rivet });
  for (let y = 0; y < WING_H; y += 10) {
    g.poly([46, y, 52, y, 60, y + 5, 60, y + 10, 46, y + 10]).fill({ color: HAZARD_PALETTE.stripeA });
  }
  g.rect(58, 0, 2, WING_H).fill({ color: p.seam, alpha: 0.9 });
  return g;
}

function glowBand(): Graphics {
  const g = new Graphics();
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const k = i / steps;
    g.rect(0, GLOW_BAND_H - (i + 1) * (GLOW_BAND_H / steps), 8, GLOW_BAND_H / steps).fill({ color: W, alpha: (1 - k) * (1 - k) });
  }
  return g;
}

export function shaftTextures(factory: TextureFactory): ShaftTextures {
  const t = factory.atlas('shaft', [
    { key: 'shaft/clamp/bolt', build: bolt, frame: new Rectangle(0, 0, 40, 32) },
    { key: 'shaft/clamp/rail', build: rail, frame: new Rectangle(0, 0, 12, 32) },
    { key: 'shaft/clamp/face', build: face, frame: new Rectangle(0, 0, 12, FACE_REPEAT) },
    { key: 'shaft/clamp/dash', build: () => new Graphics().rect(0, 0, 3, 6).fill({ color: W }), frame: new Rectangle(0, 0, 3, 10) },
    { key: 'shaft/bulkhead/wing', build: wing, frame: new Rectangle(0, 0, 60, WING_H) },
    { key: 'shaft/glow-band', build: glowBand, frame: new Rectangle(0, 0, 8, GLOW_BAND_H) },
    { key: 'shaft/block', build: () => new Graphics().rect(0, 0, 4, 4).fill({ color: W }), frame: new Rectangle(0, 0, 4, 4) },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    bolt: get('shaft/clamp/bolt'),
    rail: get('shaft/clamp/rail'),
    face: get('shaft/clamp/face'),
    dash: get('shaft/clamp/dash'),
    wing: get('shaft/bulkhead/wing'),
    glowBand: get('shaft/glow-band'),
    block: get('shaft/block'),
  };
}
