import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX, SURFACE_PALETTE } from '../../../art/palette';
import { WALL_MATERIALS } from './labPalette';
import type { TextureFactory } from '../../../art/TextureFactory';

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
  /** Net arm housing, lab look (26×46, face on the right, mirrored for right walls). */
  housing: Texture;
  /** Machine-hall housing: slick lacquered casing with panels (26×46). */
  housingHall: Texture;
  /** Telescope tube, 9-sliced in length (white, tinted). */
  tube: Texture;
  /** Net hoop frame (14×78, white, tinted by danger) and its taut mesh. */
  hoop: Texture;
  mesh: Texture;
  /** Industrial gripper head of a hall arm (14×78). */
  claw: Texture;
  /** Dashed outline of a net's reach (NET_REACH × NET_HEAD_H, white, tinted). */
  reach: Texture;
  /** Sensor lens with a steel rim. */
  lens: Texture;
  /** Ink blot over a blinded lens. */
  inkBlot: Texture;
  /** Thin cable (stretched and rotated). */
  cable: Texture;
  /** Soft puff of an ink cloud (radius `INK_PUFF_R`): dark core, faint cyan rim. */
  inkPuff: Texture;
}

export const INK_PUFF_R = 32;

export const TUBE_SLICE = 3;
export const HOOP_W = 14;
export const HOOP_H = 78;
export const REACH_W = 150;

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

function housing(hall: boolean): Graphics {
  const w = 26;
  const h = 46;
  const m = WALL_MATERIALS.filtration;
  const steel = hall ? SURFACE_PALETTE.NON_STICKY : { base: m.base, detail: m.inset, rim: m.light };
  const g = new Graphics().roundRect(0, 0, w, h, 3).fill({ color: hall ? HAZARD_PALETTE.housing : steel.base });
  if (hall) {
    // Lacquered casing: two panels with a gloss stripe.
    g.roundRect(3, 3, w - 9, h / 2 - 4, 2).roundRect(3, h / 2 + 1, w - 9, h / 2 - 4, 2).stroke({ width: 1, color: steel.rim, alpha: 0.5 });
    g.poly([5, 4, 9, 4, 4, h - 4, 0.5, h - 4]).fill({ color: W, alpha: 0.18 });
  } else {
    g.rect(3, 3, w - 9, h - 6).fill({ color: steel.detail, alpha: 0.35 });
    g.circle(5, 5, 1.3).circle(5, h - 5, 1.3).fill({ color: steel.rim, alpha: 0.6 });
  }
  // Safety stripes on the face the arm comes out of.
  g.rect(w - 6, 0, 6, h).fill({ color: HAZARD_PALETTE.stripeB });
  for (let y = 0; y < h; y += 8) g.poly([w - 6, y, w, y + 4, w, y + 8, w - 6, y + 4]);
  g.fill({ color: HAZARD_PALETTE.stripeA, alpha: 0.9 });
  return g.roundRect(0, 0, w, h, 3).stroke({ width: 1.5, color: steel.rim, alpha: 0.8, alignment: 1 });
}

function hoop(): Graphics {
  return new Graphics().roundRect(1.5, 1.5, HOOP_W - 3, HOOP_H - 3, 6).stroke({ width: 3, color: W });
}

function mesh(): Graphics {
  const g = new Graphics();
  for (let y = 4; y < HOOP_H; y += 7) g.moveTo(3, y).lineTo(HOOP_W - 3, y + 4);
  for (let y = 0; y < HOOP_H; y += 7) g.moveTo(HOOP_W - 3, y).lineTo(3, y + 4);
  return g.stroke({ width: 1, color: W, alpha: 0.75 });
}

function claw(): Graphics {
  // Two jaws on a wrist block, opening toward +x.
  const g = new Graphics()
    .roundRect(0, HOOP_H / 2 - 10, 7, 20, 2)
    .fill({ color: W, alpha: 0.9 })
    .poly([5, HOOP_H / 2 - 8, HOOP_W, 4, HOOP_W, 12, 8, HOOP_H / 2 - 2])
    .poly([5, HOOP_H / 2 + 8, HOOP_W, HOOP_H - 4, HOOP_W, HOOP_H - 12, 8, HOOP_H / 2 + 2])
    .fill({ color: W });
  return g.circle(3.5, HOOP_H / 2, 2).fill({ color: HAZARD_PALETTE.stripeB });
}

function reach(): Graphics {
  const g = new Graphics();
  const dash = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / len;
    const uy = (y1 - y0) / len;
    for (let d = 0; d < len; d += 14) {
      const e = Math.min(len, d + 8);
      g.moveTo(x0 + ux * d, y0 + uy * d).lineTo(x0 + ux * e, y0 + uy * e);
    }
  };
  const h = 78;
  dash(1, 1, REACH_W - 1, 1);
  dash(REACH_W - 1, 1, REACH_W - 1, h - 1);
  dash(REACH_W - 1, h - 1, 1, h - 1);
  return g.stroke({ width: 1.5, color: W });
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
    { key: 'hazard/net/housing', build: () => housing(false), frame: new Rectangle(0, 0, 26, 46) },
    { key: 'hazard/arm/housing', build: () => housing(true), frame: new Rectangle(0, 0, 26, 46) },
    {
      key: 'hazard/net/tube',
      build: () => new Graphics().rect(0, 0, 16, 10).fill({ color: W, alpha: 0.85 }).rect(0, 1.5, 16, 2).fill({ color: W }).rect(0, 0, 2, 10).rect(14, 0, 2, 10).fill({ color: W }),
      frame: new Rectangle(0, 0, 16, 10),
    },
    { key: 'hazard/net/hoop', build: hoop, frame: new Rectangle(0, 0, HOOP_W, HOOP_H) },
    { key: 'hazard/net/mesh', build: mesh, frame: new Rectangle(0, 0, HOOP_W, HOOP_H) },
    { key: 'hazard/arm/claw', build: claw, frame: new Rectangle(0, 0, HOOP_W, HOOP_H) },
    { key: 'hazard/net/reach', build: reach, frame: new Rectangle(0, 0, REACH_W, 78) },
    {
      key: 'hazard/lens',
      build: () => new Graphics().circle(0, 0, 9).fill({ color: HAZARD_PALETTE.stripeB }).circle(0, 0, 9).stroke({ width: 2, color: HAZARD_PALETTE.net, alignment: 1 }),
      frame: new Rectangle(-10, -10, 20, 20),
    },
    {
      key: 'hazard/ink-blot',
      build: () => new Graphics().circle(-1.5, 1, 7.5).circle(3, -2.5, 4.5).circle(-4, -4, 3).fill({ color: HERO_FX.ink }).circle(1, -1, 2.5).fill({ color: HERO_FX.inkGlow, alpha: 0.35 }),
      frame: new Rectangle(-10, -10, 20, 20),
    },
    {
      key: 'hazard/ink-cloud',
      build: () => {
        const g = new Graphics();
        // The rim first: a faint cyan edge, so dark ink still reads on the dark water.
        g.circle(0, 0, INK_PUFF_R).fill({ color: HERO_FX.inkGlow, alpha: 0.05 });
        for (let i = 0; i < 8; i++) g.circle(0, 0, INK_PUFF_R - 1 - i * 3.6).fill({ color: HERO_FX.ink, alpha: 0.12 + i * 0.04 });
        return g;
      },
      frame: new Rectangle(-INK_PUFF_R - 1, -INK_PUFF_R - 1, INK_PUFF_R * 2 + 2, INK_PUFF_R * 2 + 2),
    },
    { key: 'hazard/cable', build: () => new Graphics().rect(0, 0, 8, 3).fill({ color: W }), frame: new Rectangle(0, 0, 8, 3) },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    nozzle: get('hazard/jet/nozzle'),
    grille: get('hazard/jet/grille'),
    glow: get('hazard/glow'),
    diode: get('hazard/diode'),
    housing: get('hazard/net/housing'),
    housingHall: get('hazard/arm/housing'),
    tube: get('hazard/net/tube'),
    hoop: get('hazard/net/hoop'),
    mesh: get('hazard/net/mesh'),
    claw: get('hazard/arm/claw'),
    reach: get('hazard/net/reach'),
    lens: get('hazard/lens'),
    inkBlot: get('hazard/ink-blot'),
    cable: get('hazard/cable'),
    inkPuff: get('hazard/ink-cloud'),
  };
}
