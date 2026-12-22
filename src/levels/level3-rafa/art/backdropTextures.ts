import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Backdrop of the reef (plan 14 §2): white silhouettes the view tints per place and layer, a soft
 * water gradient, a shaft of light and a soft dot. Atlas `reef-backdrop`, keys `reefbg/...`.
 */
export type SilhouetteKind = 'rib' | 'pillar' | 'fan' | 'brain' | 'tubes' | 'arch' | 'vault';

const W = 0xffffff;
const rand = (i: number, s = 0): number => {
  const v = Math.sin(i * 91.7 + s * 47.3) * 43758.5453;
  return v - Math.floor(v);
};

/** Ribs of some long-dead giant. */
function rib(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 4; i++) {
    const y = i * 46 - 80;
    g.moveTo(-70, y + 60).bezierCurveTo(-80, y - 30, 30, y - 45, 70 - i * 6, y - 5).stroke({ width: 13 - i, color: W, cap: 'round' });
  }
  g.moveTo(-70, -110).lineTo(-66, 120).stroke({ width: 20, color: W, cap: 'round' });
  return g;
}

function pillar(): Graphics {
  const left: number[] = [];
  const right: number[] = [];
  for (let i = 0; i <= 9; i++) {
    const y = 160 - i * 34;
    const half = 46 - i * 3.6 + rand(i, 3) * 14;
    left.push(-half, y);
    right.unshift(half - rand(i, 4) * 10, y);
  }
  return new Graphics().poly([...left, ...right]).fill({ color: W });
}

function fan(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI / 2 + (i - 6) * 0.18;
    const len = 80 + rand(i, 5) * 34;
    g.moveTo(0, 40).quadraticCurveTo(Math.cos(a) * len * 0.3, 40 + Math.sin(a) * len * 0.6, Math.cos(a) * len * 0.85, 40 + Math.sin(a) * len).stroke({ width: 5, color: W, cap: 'round' });
    g.circle(Math.cos(a) * len * 0.85, 40 + Math.sin(a) * len, 5).fill({ color: W });
  }
  g.roundRect(-8, 36, 16, 34, 6).fill({ color: W });
  return g;
}

function brain(): Graphics {
  const g = new Graphics().ellipse(0, 10, 70, 46).fill({ color: W });
  for (let i = 0; i < 9; i++) g.circle(-60 + i * 15, -18 - Math.sin((i / 8) * Math.PI) * 14, 13).fill({ color: W });
  g.rect(-46, 40, 92, 26).fill({ color: W });
  return g;
}

function tubes(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) {
    const x = -50 + i * 20;
    const h = 50 + rand(i, 6) * 90;
    g.roundRect(x - 8, 70 - h, 16, h, 8).fill({ color: W });
    g.ellipse(x, 70 - h, 11, 6).fill({ color: W });
  }
  return g;
}

function arch(): Graphics {
  const g = new Graphics();
  g.moveTo(-120, 130).bezierCurveTo(-130, -110, 110, -150, 125, 130).lineTo(78, 130).bezierCurveTo(70, -55, -68, -40, -70, 130).closePath().fill({ color: W });
  for (let i = 0; i < 6; i++) g.circle(-95 + i * 36, -38 - Math.sin((i / 5) * Math.PI) * 52, 14 + rand(i, 8) * 10).fill({ color: W });
  return g;
}

function vault(): Graphics {
  const g = new Graphics().rect(-130, -90, 260, 40).fill({ color: W });
  for (let i = 0; i < 9; i++) {
    const x = -116 + i * 29;
    const len = 30 + rand(i, 9) * 110;
    g.poly([x - 15, -52, x + 15, -52, x + rand(i, 10) * 8 - 4, -50 + len]).fill({ color: W });
  }
  return g;
}

/** A shaft of light: bright at the top, fading down, soft sides. */
function shaft(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 24; i++) {
    const a = (1 - i / 24) ** 1.4;
    for (const [half, k] of [[30, 0.1], [20, 0.12], [9, 0.14]] as const) {
      const spread = half * (1 + i / 30);
      g.rect(-spread, i * 16, spread * 2, 16).fill({ color: W, alpha: a * k });
    }
  }
  return g;
}

/** Water: clear at the bottom, full colour at the top (tinted over the bottom colour). */
function gradient(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 128; i++) g.rect(0, i, 4, 1).fill({ color: W, alpha: 1 - i / 127 });
  return g;
}

function soft(): Graphics {
  const g = new Graphics();
  for (let i = 6; i >= 1; i--) g.circle(0, 0, i * 4).fill({ color: W, alpha: 0.12 });
  g.circle(0, 0, 4).fill({ color: W, alpha: 0.8 });
  return g;
}

export interface ReefBackdropTextures {
  silhouettes: Record<SilhouetteKind, Texture>;
  shaft: Texture;
  gradient: Texture;
  soft: Texture;
}

export function reefBackdropTextures(factory: TextureFactory): ReefBackdropTextures {
  const shapes: Record<SilhouetteKind, [() => Graphics, Rectangle]> = {
    rib: [rib, new Rectangle(-84, -124, 170, 260)],
    pillar: [pillar, new Rectangle(-66, -150, 132, 316)],
    fan: [fan, new Rectangle(-124, -86, 248, 160)],
    brain: [brain, new Rectangle(-76, -52, 152, 122)],
    tubes: [tubes, new Rectangle(-64, -80, 128, 152)],
    arch: [arch, new Rectangle(-132, -124, 264, 256)],
    vault: [vault, new Rectangle(-132, -92, 264, 182)],
  };
  const atlas = factory.atlas(
    'reef-backdrop',
    (Object.entries(shapes) as [SilhouetteKind, [() => Graphics, Rectangle]][]).map(([kind, [build, frame]]) => ({ key: `reefbg/${kind}`, build, frame })),
  );
  return {
    silhouettes: Object.fromEntries(Object.keys(shapes).map((k) => [k, atlas.get(`reefbg/${k}`)!])) as Record<SilhouetteKind, Texture>,
    shaft: factory.bake('reefbg/shaft', shaft, new Rectangle(-56, 0, 112, 384)),
    gradient: factory.bake('reefbg/gradient', gradient, new Rectangle(0, 0, 4, 128)),
    soft: factory.bake('reefbg/soft', soft, new Rectangle(-24, -24, 48, 48)),
  };
}
