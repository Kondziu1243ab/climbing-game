import { Container, Graphics, Rectangle, Text, type Texture } from 'pixi.js';
import { HAZARD_PALETTE, UI_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { UI_FONT } from '../../../app/fonts';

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
  /** Porthole onto the black ocean: a riveted ring, black glass (stays black under any tint). */
  porthole: Texture;
  /** Pressure tank with a trembling gauge: the body, and the needle (origin at its pivot). */
  gaugeTank: Texture;
  needle: Texture;
  /** Soft steam puff (drifting, flickering). */
  steam: Texture;
  /** Hall gantry crane: a girder with a trolley; the hook hangs on its own sprite. */
  crane: Texture;
  hook: Texture;
  /** Conveyor belt with rollers (9-slice in width). */
  conveyor: Texture;
  /** Silhouette of a working robot arm (origin at its base pivot, pointing up). */
  arm: Texture;
  /** Massive riveted rib across the shaft (9-slice in width). */
  rib: Texture;
  /** Bulkhead guide rail (9-slice in length). */
  rail: Texture;
}

export const CONVEYOR_SLICE = 12;
export const RIB_SLICE = 14;
export const RAIL_SLICE = 8;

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

function porthole(): Graphics {
  const g = new Graphics()
    .circle(0, 0, 30)
    .fill({ color: W, alpha: 0.85 })
    .circle(0, 0, 22)
    .fill({ color: 0x000000 })
    .circle(0, 0, 22)
    .stroke({ width: 2, color: W, alpha: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.circle(Math.cos(a) * 26, Math.sin(a) * 26, 1.6);
  }
  g.fill({ color: 0x000000, alpha: 0.5 });
  // A faint glint on the glass: the only light out there.
  return g.ellipse(-8, -9, 6, 2.5).fill({ color: W, alpha: 0.18 });
}

function gaugeTank(): Graphics {
  return new Graphics()
    .roundRect(-30, -60, 60, 120, 26)
    .fill({ color: W, alpha: 0.55 })
    .rect(-30, -10, 60, 6)
    .rect(-30, 30, 60, 6)
    .fill({ color: W, alpha: 0.8 })
    .rect(-4, -78, 8, 20)
    .fill({ color: W, alpha: 0.75 })
    .circle(0, -78, 13)
    .fill({ color: W, alpha: 0.95 })
    .circle(0, -78, 10)
    .fill({ color: 0x000000, alpha: 0.55 })
    .arc(0, -78, 8, Math.PI * 0.75, Math.PI * 2.25)
    .stroke({ width: 1.5, color: W, alpha: 0.7 });
}

function steam(): Graphics {
  const g = new Graphics();
  for (const [x, y, r] of [
    [0, 0, 26],
    [-18, 8, 18],
    [20, 6, 20],
    [4, -14, 16],
  ] as const) {
    for (let i = 0; i < 4; i++) g.circle(x, y, r - i * 5).fill({ color: W, alpha: 0.07 });
  }
  return g;
}

function crane(): Graphics {
  const g = new Graphics().rect(-200, -10, 400, 20).fill({ color: W, alpha: 0.8 });
  for (let x = -196; x < 196; x += 24) g.moveTo(x, -8).lineTo(x + 12, 8).lineTo(x + 24, -8);
  g.stroke({ width: 2, color: 0x000000, alpha: 0.5 });
  return g.roundRect(-26, 8, 52, 18, 3).fill({ color: W, alpha: 0.9 });
}

function hook(): Graphics {
  return new Graphics()
    .rect(-1.5, 0, 3, 150)
    .fill({ color: W, alpha: 0.7 })
    .roundRect(-10, 150, 20, 14, 3)
    .fill({ color: W, alpha: 0.9 })
    .moveTo(0, 164)
    .lineTo(0, 176)
    .arc(-8, 176, 8, 0, Math.PI)
    .stroke({ width: 4, color: W, alpha: 0.9, cap: 'round' });
}

function conveyor(): Graphics {
  const g = new Graphics().roundRect(0, 0, 48, 22, 10).fill({ color: W, alpha: 0.75 });
  for (const x of [11, 24, 37]) g.circle(x, 11, 6);
  g.fill({ color: 0x000000, alpha: 0.45 });
  return g.rect(0, 22, 48, 16).fill({ color: W, alpha: 0.35 });
}

function arm(): Graphics {
  // Base, upper arm, elbow, forearm and a gripper: a working industrial arm in silhouette.
  return new Graphics()
    .roundRect(-26, -10, 52, 20, 6)
    .fill({ color: W, alpha: 0.9 })
    .poly([-9, -4, 9, -4, 14, -96, -2, -100])
    .fill({ color: W, alpha: 0.8 })
    .circle(6, -100, 12)
    .fill({ color: W, alpha: 0.95 })
    .poly([4, -108, 12, -94, 76, -136, 70, -148])
    .fill({ color: W, alpha: 0.8 })
    .poly([70, -150, 92, -162, 96, -154, 82, -144, 96, -134, 90, -126, 70, -138])
    .fill({ color: W, alpha: 0.9 });
}

function rib(): Graphics {
  const g = new Graphics()
    .rect(0, 0, 40, 34)
    .fill({ color: W, alpha: 0.7 })
    .rect(0, 0, 40, 5)
    .rect(0, 29, 40, 5)
    .fill({ color: W, alpha: 0.95 });
  for (const x of [7, 20, 33]) g.circle(x, 2.5, 1.3).circle(x, 31.5, 1.3);
  return g.fill({ color: 0x000000, alpha: 0.4 });
}

function rail(): Graphics {
  const g = new Graphics().rect(0, 0, 14, 32).fill({ color: W, alpha: 0.7 }).rect(5, 0, 4, 32).fill({ color: 0x000000, alpha: 0.45 });
  return g.rect(0, 0, 14, 4).rect(0, 28, 14, 4).fill({ color: W, alpha: 0.95 });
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
    { key: 'backdrop/porthole', build: porthole, frame: new Rectangle(-32, -32, 64, 64) },
    { key: 'backdrop/gauge-tank', build: gaugeTank, frame: new Rectangle(-32, -93, 64, 155) },
    {
      key: 'backdrop/needle',
      build: () => new Graphics().poly([-1.2, 0, 1.2, 0, 0, -8]).fill({ color: W }),
      frame: new Rectangle(-2, -9, 4, 10),
    },
    { key: 'backdrop/steam', build: steam, frame: new Rectangle(-46, -40, 94, 76) },
    { key: 'backdrop/crane', build: crane, frame: new Rectangle(-201, -11, 402, 38) },
    { key: 'backdrop/hook', build: hook, frame: new Rectangle(-18, -1, 30, 182) },
    { key: 'backdrop/conveyor', build: conveyor, frame: new Rectangle(0, 0, 48, 38) },
    { key: 'backdrop/arm', build: arm, frame: new Rectangle(-27, -164, 125, 175) },
    { key: 'backdrop/rib', build: rib, frame: new Rectangle(0, 0, 40, 34) },
    { key: 'backdrop/rail', build: rail, frame: new Rectangle(0, 0, 14, 32) },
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
    porthole: get('backdrop/porthole'),
    gaugeTank: get('backdrop/gauge-tank'),
    needle: get('backdrop/needle'),
    steam: get('backdrop/steam'),
    crane: get('backdrop/crane'),
    hook: get('backdrop/hook'),
    conveyor: get('backdrop/conveyor'),
    arm: get('backdrop/arm'),
    rib: get('backdrop/rib'),
    rail: get('backdrop/rail'),
  };
}

const SIGN_FONT = UI_FONT;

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

export type PlacardIcon = 'warning' | 'bolt' | 'lock';

/**
 * Hazard placard (J5): a yellow-and-black bordered plate with an icon, untinted (the station's own
 * colours). Keys `backdrop/placard/<icon>`; origin at the centre, 30×30.
 */
export function placardTexture(factory: TextureFactory, icon: PlacardIcon): Texture {
  return factory.bake(
    `backdrop/placard/${icon}`,
    () => {
      const g = new Graphics().roundRect(-15, -15, 30, 30, 4).fill({ color: HAZARD_PALETTE.stripeB });
      g.roundRect(-13, -13, 26, 26, 3).fill({ color: HAZARD_PALETTE.stripeA });
      const ink = HAZARD_PALETTE.stripeB;
      if (icon === 'warning') {
        g.poly([0, -9, 10, 8, -10, 8]).stroke({ width: 2.4, color: ink, join: 'round' });
        g.rect(-1.2, -3, 2.4, 6).circle(0, 5.4, 1.4).fill({ color: ink });
      } else if (icon === 'bolt') {
        g.poly([3, -10, -6, 2, -0.5, 2, -3, 10, 7, -3, 1.5, -3]).fill({ color: ink });
      } else {
        g.roundRect(-7, -2, 14, 11, 2).fill({ color: ink });
        g.moveTo(-4.5, -2).lineTo(-4.5, -5).arc(0, -5, 4.5, Math.PI, 0).lineTo(4.5, -2).stroke({ width: 2.4, color: ink });
        g.circle(0, 3, 1.6).fill({ color: HAZARD_PALETTE.stripeA });
      }
      return g;
    },
    new Rectangle(-16, -16, 32, 32),
  );
}
