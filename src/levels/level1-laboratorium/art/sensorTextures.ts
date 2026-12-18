import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX, SHAFT_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/** Group sensor (plan 03, K4): atlas `sensor`, every part centred on its drawing origin. */
export interface SensorTextures {
  /** Steel plate with bolts and a BHP band. */
  plate: Texture;
  /** Lens bezel with the dark glass. */
  lens: Texture;
  /** Red eye in the lens (tinted, pulses). */
  eye: Texture;
  /** Ink blot that floods the lens once it is shorted. */
  blot: Texture;
  /** Scanning beam: a cone pointing +y from the origin (additive, tinted). */
  beam: Texture;
  /** Conduit segment: a 1 px long strip along x, stretched with `width`. */
  conduit: Texture;
  /** Conduit clip at a bend or an end. */
  clip: Texture;
  /** Soft round light running along a conduit (additive, tinted). */
  packet: Texture;
}

export const SENSOR_BEAM_LENGTH = 150;
export const CONDUIT_H = 5;

function plate(): Graphics {
  const g = new Graphics()
    .roundRect(-22, -22, 44, 44, 6)
    .fill({ color: SHAFT_PALETTE.plateDark })
    .roundRect(-22, -22, 44, 44, 6)
    .stroke({ width: 2, color: SHAFT_PALETTE.plateLight, alpha: 0.8, alignment: 1 })
    .rect(-22, 15, 44, 7)
    .fill({ color: HAZARD_PALETTE.stripeA });
  for (let x = -22; x < 22; x += 8) g.poly([x, 22, x + 4, 22, x + 9, 15, x + 5, 15]);
  g.fill({ color: HAZARD_PALETTE.stripeB });
  for (const [x, y] of [
    [-17, -17],
    [17, -17],
  ] as const) {
    g.circle(x, y, 2).fill({ color: SHAFT_PALETTE.rivet });
  }
  return g;
}

function beam(): Graphics {
  const g = new Graphics();
  const L = SENSOR_BEAM_LENGTH;
  for (const [half, alpha] of [
    [0.36, 0.18],
    [0.24, 0.28],
    [0.12, 0.45],
  ] as const) {
    g.poly([0, 0, -Math.tan(half) * L, L, Math.tan(half) * L, L]).fill({ color: 0xffffff, alpha });
  }
  return g;
}

export function sensorTextures(factory: TextureFactory): SensorTextures {
  const t = factory.atlas('sensor', [
    { key: 'sensor/plate', build: plate, frame: new Rectangle(-24, -24, 48, 48) },
    {
      key: 'sensor/lens',
      build: () =>
        new Graphics()
          .circle(0, 0, 13)
          .fill({ color: SHAFT_PALETTE.plate })
          .circle(0, 0, 13)
          .stroke({ width: 2, color: SHAFT_PALETTE.plateLight })
          .circle(0, 0, 9.5)
          .fill({ color: HERO_FX.ink })
          .circle(-3.5, -3.5, 2.2)
          .fill({ color: HERO_FX.glint, alpha: 0.5 }),
      frame: new Rectangle(-15, -15, 30, 30),
    },
    {
      key: 'sensor/eye',
      build: () => new Graphics().circle(0, 0, 9).fill({ color: 0xffffff, alpha: 0.25 }).circle(0, 0, 5).fill({ color: 0xffffff }),
      frame: new Rectangle(-10, -10, 20, 20),
    },
    {
      key: 'sensor/blot',
      build: () =>
        new Graphics()
          .circle(0, 0, 10)
          .circle(6, 5, 5)
          .circle(-7, 6, 4)
          .circle(-3, 11, 3)
          .circle(5, -8, 3.5)
          .fill({ color: 0xffffff })
          .circle(-3, -3, 2)
          .fill({ color: HAZARD_PALETTE.stripeB, alpha: 0.5 }),
      frame: new Rectangle(-14, -14, 28, 28),
    },
    { key: 'sensor/beam', build: beam, frame: new Rectangle(-60, 0, 120, SENSOR_BEAM_LENGTH) },
    {
      key: 'sensor/conduit',
      build: () =>
        new Graphics()
          .rect(0, -CONDUIT_H / 2, 4, CONDUIT_H)
          .fill({ color: HAZARD_PALETTE.stripeB })
          .rect(0, -CONDUIT_H / 2 + 1, 4, 1)
          .fill({ color: SHAFT_PALETTE.plateLight, alpha: 0.5 }),
      frame: new Rectangle(0, -CONDUIT_H / 2, 4, CONDUIT_H),
    },
    {
      key: 'sensor/clip',
      build: () => new Graphics().roundRect(-4, -4, 8, 8, 1.5).fill({ color: SHAFT_PALETTE.plate }).circle(0, 0, 1.3).fill({ color: SHAFT_PALETTE.rivet }),
      frame: new Rectangle(-5, -5, 10, 10),
    },
    {
      key: 'sensor/packet',
      build: () => new Graphics().circle(0, 0, 8).fill({ color: 0xffffff, alpha: 0.25 }).circle(0, 0, 4).fill({ color: 0xffffff, alpha: 0.6 }).circle(0, 0, 2).fill({ color: 0xffffff }),
      frame: new Rectangle(-9, -9, 18, 18),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  return {
    plate: get('sensor/plate'),
    lens: get('sensor/lens'),
    eye: get('sensor/eye'),
    blot: get('sensor/blot'),
    beam: get('sensor/beam'),
    conduit: get('sensor/conduit'),
    clip: get('sensor/clip'),
    packet: get('sensor/packet'),
  };
}
