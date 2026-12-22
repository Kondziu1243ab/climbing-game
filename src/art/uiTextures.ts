import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { UI_PALETTE as P } from './palette';
import type { TextureFactory } from './TextureFactory';

/**
 * HUD pieces (plan 03, O1), atlas `ui`, keys `ui/<piece>`. White pieces are tinted in the HUD.
 */
export interface UiTextures {
  /** Dark translucent pill with a faint cyan rim, nine-sliced (`UI_PILL_SLICE`). */
  pill: Texture;
  /** Small octopus (HP), white with dark eyes, centred. */
  octopus: Texture;
  /** Soft round glow (white). */
  glow: Texture;
  /** Ink bar track and fill (white, rounded), nine-sliced (`UI_BAR_SLICE`). */
  barTrack: Texture;
  barFill: Texture;
  /** Ink drop icon (white), centred. */
  drop: Texture;
  /** Trajectory dot: a bright core in a soft glow (white), centred (O2). */
  aimDot: Texture;
  /** Landing ring at the end of the trajectory (white), centred (O2). */
  aimRing: Texture;
}

const W = 0xffffff;
export const UI_PILL_SLICE = 16;
export const UI_BAR_SLICE = 5;

function octopus(): Graphics {
  const g = new Graphics();
  // Four curled tentacles under a round mantle.
  for (const x of [-5.5, -2, 2, 5.5]) {
    g.moveTo(x * 0.8, 2).quadraticCurveTo(x * 1.15, 7, x * 1.25 + (x < 0 ? -1.5 : 1.5), 8.5).stroke({ width: 2.2, color: W, cap: 'round' });
  }
  g.ellipse(0, -1.5, 7, 6.5).fill({ color: W });
  g.circle(-2.5, -1, 1.4).fill({ color: P.pill }).circle(2.5, -1, 1.4).fill({ color: P.pill });
  return g;
}

function glow(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 7; i++) g.circle(0, 0, 16 - i * 2).fill({ color: W, alpha: 0.08 + i * 0.02 });
  return g;
}

export function uiTextures(factory: TextureFactory): UiTextures {
  const t = factory.atlas('ui', [
    {
      key: 'ui/pill',
      build: () =>
        new Graphics()
          .roundRect(0, 0, 40, 40, 16)
          .fill({ color: P.pill, alpha: 0.72 })
          .roundRect(0.75, 0.75, 38.5, 38.5, 15.5)
          .stroke({ width: 1.5, color: P.pillStroke, alpha: 0.35 }),
      frame: new Rectangle(0, 0, 40, 40),
    },
    { key: 'ui/octopus', build: octopus, frame: new Rectangle(-9, -9, 18, 19) },
    { key: 'ui/glow', build: glow, frame: new Rectangle(-17, -17, 34, 34) },
    {
      key: 'ui/bar-track',
      build: () => new Graphics().roundRect(0, 0, 16, 10, 5).fill({ color: W, alpha: 0.18 }).roundRect(0.5, 0.5, 15, 9, 4.5).stroke({ width: 1, color: W, alpha: 0.35 }),
      frame: new Rectangle(0, 0, 16, 10),
    },
    {
      key: 'ui/bar-fill',
      build: () => new Graphics().roundRect(0, 0, 16, 10, 5).fill({ color: W }).roundRect(2, 1.5, 12, 2.5, 1.2).fill({ color: W, alpha: 0.6 }),
      frame: new Rectangle(0, 0, 16, 10),
    },
    {
      key: 'ui/drop',
      build: () => new Graphics().moveTo(0, -6).bezierCurveTo(4, -1, 5, 2, 0, 6).bezierCurveTo(-5, 2, -4, -1, 0, -6).fill({ color: W }),
      frame: new Rectangle(-5, -7, 10, 14),
    },
    {
      key: 'ui/aim-dot',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 5; i++) g.circle(0, 0, 9 - i * 1.4).fill({ color: W, alpha: 0.07 + i * 0.03 });
        return g.circle(0, 0, 4).fill({ color: P.pill, alpha: 0.7 }).circle(0, 0, 2.6).fill({ color: W });
      },
      frame: new Rectangle(-10, -10, 20, 20),
    },
    {
      key: 'ui/aim-ring',
      build: () => new Graphics().circle(0, 0, 13).stroke({ width: 2, color: W, alpha: 0.9 }).circle(0, 0, 16).stroke({ width: 4, color: W, alpha: 0.15 }),
      frame: new Rectangle(-19, -19, 38, 38),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return { pill: get('ui/pill'), octopus: get('ui/octopus'), glow: get('ui/glow'), barTrack: get('ui/bar-track'), barFill: get('ui/bar-fill'), drop: get('ui/drop'), aimDot: get('ui/aim-dot'), aimRing: get('ui/aim-ring') };
}
