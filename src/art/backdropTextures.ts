import { Container, Graphics, Rectangle, Text, type Texture } from 'pixi.js';
import { UI_PALETTE } from './palette';
import type { TextureFactory } from './TextureFactory';

/**
 * Background pieces of the lab (plan 03, J2, §3.1), atlas `backdrop`. Drawn in white with shading
 * in alpha, so one piece serves every section: the view tints each layer with the section palette
 * (`far` / `mid` / `structure`), blended at section borders. Keys `backdrop/<piece>`.
 * Signs carry text, so each is baked on its own (`backdrop/sign/<text>`).
 */
export const BIG_WINDOW_SLICE = 22;
export const PIPE_SLICE = 10;
export const CATWALK_SLICE = 6;

export interface BackdropTextures {
  /** Alpha 1 at the top to 0 at the bottom (water gradient). */
  gradient: Texture;
  truss: Texture;
  bigWindow: Texture;
  caustic: Texture;
  catwalk: Texture;
  aquarium: Texture;
  centrifuge: Texture;
  pipe: Texture;
  flange: Texture;
  /** Wall grate (vent slots), 28×12. */
  grate: Texture;
}

const W = 0xffffff;

function truss(): Graphics {
  // Two legs and X-bracing: a tower seen through the water.
  const g = new Graphics();
  const h = 600;
  g.rect(-50, -h / 2, 7, h).rect(43, -h / 2, 7, h);
  for (let y = -h / 2; y < h / 2; y += 60) {
    g.rect(-50, y, 100, 4);
    g.moveTo(-44, y + 4).lineTo(44, y + 60).moveTo(44, y + 4).lineTo(-44, y + 60);
  }
  g.fill({ color: W, alpha: 0.9 });
  g.stroke({ width: 3, color: W, alpha: 0.7 });
  return g;
}

function bigWindow(): Graphics {
  const s = 64;
  return new Graphics()
    .rect(0, 0, s, s)
    .fill({ color: W, alpha: 0.06 })
    .rect(0, 0, s, s)
    .stroke({ width: 10, color: W, alpha: 0.85, alignment: 1 })
    .rect(12, 12, s - 24, s - 24)
    .stroke({ width: 2, color: W, alpha: 0.4 });
}

function caustic(): Graphics {
  // A soft, wavy band of light (stacked translucent ellipses).
  const g = new Graphics();
  for (let i = 0; i < 5; i++) g.ellipse(0, 0, 78 - i * 12, 10 - i * 1.6).fill({ color: W, alpha: 0.08 });
  return g;
}

function catwalk(): Graphics {
  // Deck, a railing and posts; 9-sliced in width.
  const g = new Graphics().rect(0, 22, 48, 8).fill({ color: W, alpha: 0.95 }).rect(0, 4, 48, 3).fill({ color: W, alpha: 0.8 });
  for (const x of [6, 24, 42]) g.rect(x - 1.5, 4, 3, 18);
  g.fill({ color: W, alpha: 0.7 });
  g.moveTo(0, 13).lineTo(48, 13).stroke({ width: 1.5, color: W, alpha: 0.5 });
  return g;
}

function aquarium(): Graphics {
  // Tall tank in a chrome frame, water band, a fish shadow and kelp.
  const w = 90;
  const h = 300;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 8)
    .fill({ color: W, alpha: 0.18 })
    .rect(-w / 2 + 6, -h / 2 + 30, w - 12, h - 36)
    .fill({ color: W, alpha: 0.12 })
    .roundRect(-w / 2, -h / 2, w, h, 8)
    .stroke({ width: 5, color: W, alpha: 0.85, alignment: 1 })
    .rect(-w / 2, -h / 2 + 26, w, 4)
    .fill({ color: W, alpha: 0.6 });
  g.ellipse(-6, -20, 15, 6).fill({ color: W, alpha: 0.35 }).poly([8, -20, 18, -27, 18, -13]).fill({ color: W, alpha: 0.35 });
  g.moveTo(-28, h / 2 - 8).bezierCurveTo(-36, 60, -18, 40, -26, 0).moveTo(24, h / 2 - 8).bezierCurveTo(32, 80, 16, 70, 26, 30);
  g.stroke({ width: 3, color: W, alpha: 0.3, cap: 'round' });
  return g;
}

function centrifuge(): Graphics {
  return new Graphics()
    .roundRect(-22, -10, 44, 40, 5)
    .fill({ color: W, alpha: 0.75 })
    .ellipse(0, -12, 20, 7)
    .fill({ color: W, alpha: 0.95 })
    .ellipse(0, -12, 13, 4)
    .fill({ color: W, alpha: 0.4 })
    .rect(-14, 4, 28, 8)
    .fill({ color: W, alpha: 0.35 });
}

function pipe(): Graphics {
  // Vertical pipe, shaded across, 9-sliced in length (caps at the ends).
  return new Graphics()
    .rect(2, 0, 14, 40)
    .fill({ color: W, alpha: 0.75 })
    .rect(4, 0, 4, 40)
    .fill({ color: W, alpha: 0.3 })
    .rect(0, 0, 18, 6)
    .rect(0, 34, 18, 6)
    .fill({ color: W, alpha: 0.95 });
}

function flange(): Graphics {
  return new Graphics().roundRect(-11, -4, 22, 8, 2).fill({ color: W }).circle(-7, 0, 1.3).circle(7, 0, 1.3).fill({ color: W, alpha: 0.2 });
}

function gradient(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 32; i++) g.rect(0, i * 4, 8, 4).fill({ color: W, alpha: 1 - i / 31 });
  return g;
}

export function backdropTextures(factory: TextureFactory): BackdropTextures {
  const t = factory.atlas('backdrop', [
    { key: 'backdrop/gradient', build: gradient, frame: new Rectangle(0, 0, 8, 128) },
    { key: 'backdrop/truss', build: truss, frame: new Rectangle(-52, -300, 104, 600) },
    { key: 'backdrop/big-window', build: bigWindow, frame: new Rectangle(0, 0, 64, 64) },
    { key: 'backdrop/caustic', build: caustic, frame: new Rectangle(-80, -11, 160, 22) },
    { key: 'backdrop/catwalk', build: catwalk, frame: new Rectangle(0, 0, 48, 32) },
    { key: 'backdrop/aquarium', build: aquarium, frame: new Rectangle(-46, -151, 92, 302) },
    { key: 'backdrop/centrifuge', build: centrifuge, frame: new Rectangle(-23, -20, 46, 51) },
    { key: 'backdrop/pipe', build: pipe, frame: new Rectangle(0, 0, 18, 40) },
    { key: 'backdrop/flange', build: flange, frame: new Rectangle(-12, -5, 24, 10) },
    {
      key: 'backdrop/grate',
      build: () => {
        const g = new Graphics().roundRect(-14, -6, 28, 12, 2).fill({ color: W, alpha: 0.5 });
        for (let x = -10; x <= 10; x += 5) g.rect(x - 1.2, -3.5, 2.4, 7);
        return g.fill({ color: 0x000000, alpha: 0.75 });
      },
      frame: new Rectangle(-15, -7, 30, 14),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    gradient: get('backdrop/gradient'),
    truss: get('backdrop/truss'),
    bigWindow: get('backdrop/big-window'),
    caustic: get('backdrop/caustic'),
    catwalk: get('backdrop/catwalk'),
    aquarium: get('backdrop/aquarium'),
    centrifuge: get('backdrop/centrifuge'),
    pipe: get('backdrop/pipe'),
    flange: get('backdrop/flange'),
    grate: get('backdrop/grate'),
  };
}

const SIGN_FONT = 'system-ui, -apple-system, sans-serif';

/** A wall sign with stencil-like text (own texture per text). Origin at its centre. */
export function signTexture(factory: TextureFactory, text: string): Texture {
  const key = `backdrop/sign/${text}`;
  if (factory.has(key)) return factory.bake(key, () => new Container());
  const label = new Text({ text, style: { fontFamily: SIGN_FONT, fontSize: 11, fontWeight: '800', fill: UI_PALETTE.text, letterSpacing: 2 } });
  const w = Math.ceil(label.width) + 20;
  label.destroy();
  const h = 22;
  return factory.bake(
    key,
    () => {
      const c = new Container();
      const plate = new Graphics()
        .roundRect(-w / 2, -h / 2, w, h, 3)
        .fill({ color: UI_PALETTE.panel, alpha: 0.7 })
        .stroke({ width: 1.5, color: UI_PALETTE.textMuted, alpha: 0.6, alignment: 1 });
      const t = new Text({ text, style: { fontFamily: SIGN_FONT, fontSize: 11, fontWeight: '800', fill: UI_PALETTE.textMuted, letterSpacing: 2 } });
      t.anchor.set(0.5);
      c.addChild(plate, t);
      return c;
    },
    new Rectangle(-w / 2, -h / 2, w, h),
  );
}
