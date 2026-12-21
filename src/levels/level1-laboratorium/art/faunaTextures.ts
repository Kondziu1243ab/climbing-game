import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX, SHAFT_PALETTE } from '../../../art/palette';
import { SHRIMP_PALETTE } from './labPalette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Shrimps and the machine hall's suction current (plan 03, K8). Small parts in atlas `fauna`;
 * the current's tiles are their own bakes (`TilingSprite` switches its source to `repeat`).
 */
export interface FaunaTextures {
  /** Curled shrimp facing +x (centred). */
  shrimp: Texture;
  /** Soft round halo (additive, tinted). */
  halo: Texture;
  /** Intake fan: the housing ring with its grille, and the rotor spinning behind it. */
  fanHousing: Texture;
  fanRotor: Texture;
  /** Current tiles, flowing +y: soft streaks and chevrons (white, tinted). */
  streaks: Texture;
  comets: Texture;
}

export const STREAK_TILE = { w: 96, h: 160 };
export const COMET_TILE = { w: 144, h: 190 } as const;
export const FAN_R = 30;

function shrimp(): Graphics {
  const p = SHRIMP_PALETTE;
  const g = new Graphics();
  // Tail fan (left), curled body of segments, head (right) with antennae and legs.
  g.poly([-15, -1, -21, -7, -19, 0, -21, 7]).fill({ color: p.tail });
  const segments: [number, number, number][] = [
    [-11, 1, 4.2],
    [-6, -1.5, 5],
    [0, -2.5, 5.6],
    [6, -1.5, 5.8],
  ];
  for (const [x, y, r] of segments) g.ellipse(x, y, r, r * 0.9).fill({ color: p.body });
  for (const [x, y, r] of segments) g.moveTo(x - r * 0.2, y - r * 0.85).arc(x, y, r * 0.85, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.6).stroke({ width: 1, color: p.shine, alpha: 0.7 });
  g.ellipse(11, 0.5, 5, 4).fill({ color: p.body });
  for (let i = 0; i < 4; i++) g.moveTo(-5 + i * 4, 3).lineTo(-6 + i * 4, 7.5);
  g.stroke({ width: 1, color: p.tail, cap: 'round' });
  g.moveTo(14, -2).quadraticCurveTo(20, -8, 24, -5).moveTo(14, -1).quadraticCurveTo(22, -3, 25, 1).stroke({ width: 0.9, color: p.tail, cap: 'round' });
  g.circle(12.5, -1.5, 1.4).fill({ color: HERO_FX.ink });
  return g;
}

function fanHousing(): Graphics {
  const g = new Graphics()
    .circle(0, 0, FAN_R + 4)
    .fill({ color: SHAFT_PALETTE.plateDark })
    .circle(0, 0, FAN_R + 4)
    .stroke({ width: 3, color: HAZARD_PALETTE.stripeA })
    .circle(0, 0, FAN_R)
    .cut();
  // Grille bars in front of the rotor.
  for (let x = -FAN_R + 6; x < FAN_R; x += 7) {
    const half = Math.sqrt(FAN_R * FAN_R - x * x);
    g.moveTo(x, -half).lineTo(x, half);
  }
  g.stroke({ width: 1.5, color: SHAFT_PALETTE.plateLight, alpha: 0.85 });
  return g.circle(0, 0, 5).fill({ color: SHAFT_PALETTE.bolt });
}

function fanRotor(): Graphics {
  const g = new Graphics().circle(0, 0, FAN_R).fill({ color: SHAFT_PALETTE.sealed });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const pt = (r: number, da: number) => [Math.cos(a + da) * r, Math.sin(a + da) * r];
    g.poly([...pt(6, -0.5), ...pt(FAN_R - 2, -0.25), ...pt(FAN_R - 2, 0.25), ...pt(6, 0.5)]).fill({ color: SHAFT_PALETTE.plate });
    g.moveTo(c * 8, s * 8).lineTo(c * (FAN_R - 4), s * (FAN_R - 4)).stroke({ width: 1, color: SHAFT_PALETTE.plateLight, alpha: 0.5 });
  }
  return g;
}

export function faunaTextures(factory: TextureFactory): FaunaTextures {
  const t = factory.atlas('fauna', [
    { key: 'fauna/shrimp', build: shrimp, frame: new Rectangle(-23, -10, 50, 20) },
    {
      key: 'fauna/halo',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 9; i++) g.circle(0, 0, 22 - i * 2.2).fill({ color: 0xffffff, alpha: 0.05 + i * 0.015 });
        return g;
      },
      frame: new Rectangle(-23, -23, 46, 46),
    },
    { key: 'fauna/fan-housing', build: fanHousing, frame: new Rectangle(-FAN_R - 6, -FAN_R - 6, FAN_R * 2 + 12, FAN_R * 2 + 12) },
    { key: 'fauna/fan-rotor', build: fanRotor, frame: new Rectangle(-FAN_R - 1, -FAN_R - 1, FAN_R * 2 + 2, FAN_R * 2 + 2) },
  ]);
  const streaks = factory.bake(
    'fauna/current-streaks',
    () => {
      const g = new Graphics();
      // Deterministic streaks: thin vertical dashes of different lengths and strengths.
      const lanes = [
        [8, 10, 46, 0.35],
        [23, 90, 60, 0.25],
        [37, 40, 34, 0.4],
        [52, 120, 52, 0.3],
        [66, 20, 70, 0.22],
        [81, 75, 40, 0.38],
      ] as const;
      for (const [x, y, len, alpha] of lanes) {
        for (const dy of [0, STREAK_TILE.h]) {
          g.roundRect(x, y - dy, 1.6, len, 0.8).fill({ color: 0xffffff, alpha });
        }
      }
      return g;
    },
    new Rectangle(0, 0, STREAK_TILE.w, STREAK_TILE.h),
  );
  // Comets drifting along the current: a bright head, a tail thinning out behind it. The shape alone
  // tells the direction, so it still reads when nothing moves (reduced motion).
  const comets = factory.bake(
    'fauna/current-comets',
    () => {
      const g = new Graphics();
      for (const [x, y, len, r] of [
        [18, 60, 44, 2.2],
        [66, 128, 58, 2.8],
        [104, 34, 34, 1.8],
        [128, 176, 50, 2.4],
      ] as const) {
        for (const dy of [0, COMET_TILE.h]) {
          for (let i = 0; i < 6; i++) g.poly([x - r * (1 - i * 0.12), y - dy, x, y - dy - len * (1 - i * 0.15), x + r * (1 - i * 0.12), y - dy]).fill({ color: 0xffffff, alpha: 0.13 });
          g.circle(x, y - dy, r).fill({ color: 0xffffff, alpha: 0.9 });
        }
      }
      return g;
    },
    new Rectangle(0, 0, COMET_TILE.w, COMET_TILE.h),
  );
  const get = (k: string) => t.get(k)!;
  return {
    shrimp: get('fauna/shrimp'),
    halo: get('fauna/halo'),
    fanHousing: get('fauna/fan-housing'),
    fanRotor: get('fauna/fan-rotor'),
    streaks,
    comets,
  };
}
