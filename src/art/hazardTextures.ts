import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, SURFACE_PALETTE } from './palette';
import type { TextureFactory } from './TextureFactory';

/**
 * Hazard pieces of the lab (plan 03, K), atlas `hazards`. Pieces point "up" (-y) or "right" (+x)
 * as noted and are rotated by the views; white parts are tinted by phase. Keys `hazard/<piece>`.
 */
export interface HazardTextures {
  /** Steel chalice of a jet, outlet at (0, 0), body behind it (+y); 48 px wide. */
  nozzle: Texture;
  /** Grille across the outlet (trembles in the telegraph). */
  grille: Texture;
  /** Soft glow (additive, tinted). */
  glow: Texture;
  /** Status LED (white, tinted by `diodeLook`). */
  diode: Texture;
}

export const NOZZLE_WIDTH = 48;
const W = 0xffffff;

function nozzle(): Graphics {
  const steel = SURFACE_PALETTE.NON_STICKY;
  const g = new Graphics()
    // Body: flared cup narrowing into a pipe stub, with a lit rim at the outlet.
    .poly([-24, 0, 24, 0, 14, 20, 14, 30, -14, 30, -14, 20])
    .fill({ color: HAZARD_PALETTE.housing })
    .poly([-24, 0, 24, 0, 14, 20, -14, 20])
    .stroke({ width: 2, color: steel.rim, alpha: 0.9, alignment: 1 })
    .rect(-15, 22, 30, 3)
    .fill({ color: HAZARD_PALETTE.stripeB, alpha: 0.6 })
    // Dark mouth and side highlight.
    .ellipse(0, 1, 21, 4)
    .fill({ color: HAZARD_PALETTE.stripeB })
    .poly([-21, 3, -17, 3, -10, 19, -13, 19])
    .fill({ color: W, alpha: 0.18 });
  return g;
}

function grille(): Graphics {
  const g = new Graphics();
  for (let x = -16; x <= 16; x += 6.4) g.rect(x - 0.9, -2.5, 1.8, 5);
  g.fill({ color: SURFACE_PALETTE.NON_STICKY.rim, alpha: 0.85 });
  g.rect(-19, -0.7, 38, 1.4).fill({ color: SURFACE_PALETTE.NON_STICKY.rim, alpha: 0.7 });
  return g;
}

function glow(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 7; i++) g.circle(0, 0, 24 - i * 3.2).fill({ color: W, alpha: 0.08 + i * 0.02 });
  return g;
}

function diode(): Graphics {
  return new Graphics()
    .circle(0, 0, 4.5)
    .fill({ color: HAZARD_PALETTE.stripeB })
    .circle(0, 0, 3.2)
    .fill({ color: W })
    .circle(-1, -1.1, 1)
    .fill({ color: W, alpha: 0.9 });
}

export function hazardTextures(factory: TextureFactory): HazardTextures {
  const t = factory.atlas('hazards', [
    { key: 'hazard/jet/nozzle', build: nozzle, frame: new Rectangle(-25, -6, 50, 37) },
    { key: 'hazard/jet/grille', build: grille, frame: new Rectangle(-20, -3, 40, 6) },
    { key: 'hazard/glow', build: glow, frame: new Rectangle(-25, -25, 50, 50) },
    { key: 'hazard/diode', build: diode, frame: new Rectangle(-5, -5, 10, 10) },
  ]);
  const get = (k: string) => t.get(k)!;
  return { nozzle: get('hazard/jet/nozzle'), grille: get('hazard/jet/grille'), glow: get('hazard/glow'), diode: get('hazard/diode') };
}
