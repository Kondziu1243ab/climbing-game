import { Graphics, Rectangle, type Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { PLATFORM_PALETTE as P } from './labPalette';

/**
 * Moving platforms, breakable aquarium glass and conveyor belts (plan 05, P), atlas `platforms`.
 * Keys `platform/<piece>`. White pieces are tinted by the view.
 */
export interface PlatformTextures {
  /** Deck of a platform, 9-sliced to its size (`DECK_SLICE`). */
  deck: Texture;
  /** One tile of the safety stripes along the deck's top edge (`STRIPE_W` × 4). */
  stripe: Texture;
  /** Dot of the dashed track (centred). */
  railDot: Texture;
  /** End stop of the track (centred). */
  stop: Texture;
  /** Chevron pointing right (+x), white, centred. */
  chevron: Texture;
  /** Aquarium pane, 9-sliced (`GLASS_SLICE`). */
  glass: Texture;
  /** Crack stages 1..4 (white, stretched over the pane). */
  cracks: Texture[];
  /** Conveyor belt, 9-sliced (`BELT_SLICE`). */
  belt: Texture;
  /** Roller at a belt end (centred, rotates). */
  roller: Texture;
}

export const DECK_SLICE = 8;
export const STRIPE_W = 12;
export const GLASS_SLICE = 6;
export const BELT_SLICE = 9;
export const CRACK_SIZE = 64;

const W = 0xffffff;

function deck(): Graphics {
  const w = 40;
  const h = 24;
  return new Graphics()
    .roundRect(0, 0, w, h, 4)
    .fill({ color: P.deck })
    .rect(1, h - 7, w - 2, 6)
    .fill({ color: P.deckDark })
    .rect(2, 1, w - 4, 2)
    .fill({ color: P.deckLight, alpha: 0.8 })
    .circle(4.5, 11, 1.4)
    .circle(w - 4.5, 11, 1.4)
    .fill({ color: P.deckLight, alpha: 0.7 })
    .roundRect(0, 0, w, h, 4)
    .stroke({ width: 1.5, color: P.deckDark, alignment: 1 });
}

function stripe(): Graphics {
  const g = new Graphics().rect(0, 0, STRIPE_W, 4).fill({ color: P.stripeB });
  g.poly([0, 4, 4, 0, 10, 0, 6, 4]).fill({ color: P.stripeA });
  return g;
}

function railDot(): Graphics {
  return new Graphics().roundRect(-4, -1.5, 8, 3, 1.5).fill({ color: P.rail });
}

function stop(): Graphics {
  return new Graphics()
    .circle(0, 0, 6)
    .fill({ color: P.railDark })
    .circle(0, 0, 6)
    .stroke({ width: 2, color: P.rail })
    .circle(0, 0, 2)
    .fill({ color: P.deckLight });
}

function chevron(): Graphics {
  return new Graphics().poly([-4, -5, 0, -5, 4, 0, 0, 5, -4, 5, 0, 0]).fill({ color: W });
}

function glass(): Graphics {
  const s = 32;
  return new Graphics()
    .rect(0, 0, s, s)
    .fill({ color: P.glass, alpha: 0.28 })
    .poly([8, 3, 14, 3, 5, s - 3, 1, s - 3])
    .fill({ color: W, alpha: 0.22 })
    .rect(0, 0, s, s)
    .stroke({ width: 3, color: P.glassFrame, alignment: 1 })
    .circle(3, 3, 1)
    .circle(s - 3, 3, 1)
    .circle(3, s - 3, 1)
    .circle(s - 3, s - 3, 1)
    .fill({ color: P.deckDark });
}

/** Cracks of one stage: lines from an impact point, longer with every stage. */
function crack(stage: number): Graphics {
  const s = CRACK_SIZE;
  const g = new Graphics();
  const cx = s * (0.35 + 0.1 * stage);
  const cy = s * (0.55 - 0.08 * stage);
  const rays = 3 + stage;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + stage * 0.7;
    const len = s * (0.18 + 0.1 * stage);
    const mx = cx + Math.cos(a) * len * 0.5 + Math.sin(a * 3) * 3;
    const my = cy + Math.sin(a) * len * 0.5 + Math.cos(a * 2) * 3;
    g.moveTo(cx, cy)
      .lineTo(mx, my)
      .lineTo(cx + Math.cos(a + 0.2) * len, cy + Math.sin(a + 0.2) * len);
  }
  return g.stroke({ width: 1.2, color: W, alpha: 0.95 });
}

function belt(): Graphics {
  const w = 40;
  const h = 18;
  return new Graphics()
    .roundRect(0, 0, w, h, h / 2)
    .fill({ color: P.belt })
    .rect(h / 2, 2, w - h, 2)
    .fill({ color: P.beltEdge, alpha: 0.7 })
    .roundRect(0, 0, w, h, h / 2)
    .stroke({ width: 1.5, color: P.beltEdge, alignment: 1 });
}

function roller(): Graphics {
  return new Graphics()
    .circle(0, 0, 7)
    .fill({ color: P.railDark })
    .circle(0, 0, 7)
    .stroke({ width: 1.5, color: P.roller })
    .moveTo(-5, 0)
    .lineTo(5, 0)
    .moveTo(0, -5)
    .lineTo(0, 5)
    .stroke({ width: 1.2, color: P.roller, alpha: 0.8 });
}

export function platformTextures(factory: TextureFactory): PlatformTextures {
  const t = factory.atlas('platforms', [
    { key: 'platform/deck', build: deck, frame: new Rectangle(0, 0, 40, 24) },
    { key: 'platform/stripe', build: stripe, frame: new Rectangle(0, 0, STRIPE_W, 4) },
    { key: 'platform/rail-dot', build: railDot, frame: new Rectangle(-5, -2, 10, 4) },
    { key: 'platform/stop', build: stop, frame: new Rectangle(-8, -8, 16, 16) },
    { key: 'platform/chevron', build: chevron, frame: new Rectangle(-5, -6, 10, 12) },
    { key: 'platform/glass', build: glass, frame: new Rectangle(0, 0, 32, 32) },
    ...[1, 2, 3, 4].map((stage) => ({ key: `platform/glass/crack-${stage}`, build: () => crack(stage), frame: new Rectangle(0, 0, CRACK_SIZE, CRACK_SIZE) })),
    { key: 'platform/belt', build: belt, frame: new Rectangle(0, 0, 40, 18) },
    { key: 'platform/roller', build: roller, frame: new Rectangle(-8, -8, 16, 16) },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    deck: get('platform/deck'),
    stripe: get('platform/stripe'),
    railDot: get('platform/rail-dot'),
    stop: get('platform/stop'),
    chevron: get('platform/chevron'),
    glass: get('platform/glass'),
    cracks: [1, 2, 3, 4].map((stage) => get(`platform/glass/crack-${stage}`)),
    belt: get('platform/belt'),
    roller: get('platform/roller'),
  };
}
