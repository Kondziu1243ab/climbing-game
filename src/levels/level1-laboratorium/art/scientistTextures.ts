import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { SCIENTIST_PALETTE as P } from './labPalette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Scientist parts (plan 03, L1), atlas `scientist`, keys `scientist/<variant>/<part>` and
 * `scientist/<item>`. Each part is drawn from its joint (the texture frame origin): thighs from
 * the hip, shins from the knee, torso from the hips, head from the neck, arms from the shoulder and the elbow. A drawn
 * asset replacing a key must keep that joint and roughly the same size (Etap Q).
 */
export type ScientistVariant = 'scientist' | 'young' | 'chief' | 'technician';

export interface ScientistParts {
  thigh: Texture;
  shin: Texture;
  torso: Texture;
  head: Texture;
  upperArm: Texture;
  forearm: Texture;
}

export interface ScientistTextures {
  parts: Record<ScientistVariant, ScientistParts>;
  /** Face pieces, animated separately from the head: whites, pupils, closed lids, one brow, mouths. */
  eyes: Texture;
  pupils: Texture;
  lids: Texture;
  /** White, tinted with the hair colour. */
  brow: Texture;
  mouth: Texture;
  mouthOpen: Texture;
  glasses: Texture;
  mug: Texture;
  notes: Texture;
  /** A loose sheet that flutters down when the notes are dropped. */
  sheet: Texture;
  /** Soft contact shadow on the floor. */
  shadow: Texture;
}

/** Joint geometry the rig places parts by (scale 1). */
export const RIG = {
  /** Hips above the feet. */
  hipY: -18,
  /** Each leg from the centre line. */
  hipX: 3.4,
  thigh: 9,
  shin: 9,
  /** Neck above the hips. */
  neckY: -22,
  /** Shoulders: ±x from the centre, y above the hips. */
  shoulderX: 8,
  shoulderY: -19,
  /** Elbow along the upper arm. */
  upperArm: 10.5,
  /** Hand along the forearm. */
  forearm: 11,
  /** Eyes above the neck. */
  eyesY: -10,
} as const;

const FRAMES = {
  thigh: new Rectangle(-4, -3, 8, 15),
  shin: new Rectangle(-5, -3, 10, 14),
  torso: new Rectangle(-13, -26, 26, 37),
  head: new Rectangle(-11, -23, 22, 25),
  upperArm: new Rectangle(-4, -4, 8, 18),
  forearm: new Rectangle(-4, -3, 8, 19),
};

interface Look {
  coat: number;
  coatShade: number;
  coatLight: number;
  trousers: number;
  hair: (g: Graphics) => void;
  torsoDetail: (g: Graphics) => void;
  /** Half width at the hips. */
  hips: number;
  /** How far the coat hangs below the hips. */
  hem: number;
}

/** Shirt in the neckline, turned lapels, buttons, a pocket with pens and an id badge. */
const coatFront = (g: Graphics, tie: number | null): void => {
  g.poly([-3.6, -24, 3.6, -24, 0, -12]).fill({ color: P.shirt });
  if (tie !== null) g.poly([-1.3, -23, 1.3, -23, 0.8, -21, 1.8, -14, 0, -12, -1.8, -14, -0.8, -21]).fill({ color: tie });
  g.poly([-5.4, -24.4, -3, -24.4, 0, -12, -1.6, -11, -6, -18]).fill({ color: P.coatLight });
  g.poly([5.4, -24.4, 3, -24.4, 0, -12, 1.6, -11, 6, -18]).fill({ color: P.coatShade });
  g.moveTo(0, -11.5).lineTo(0, 9).stroke({ width: 0.9, color: P.coatShade });
  for (const y of [-8, -3, 2]) g.circle(-1.7, y, 0.7).fill({ color: P.glasses });
  g.rect(3.2, -11.5, 4.6, 4.6).stroke({ width: 0.7, color: P.glasses }).rect(4, -13, 0.9, 2.4).fill({ color: P.tie }).rect(5.6, -13, 0.9, 2.4).fill({ color: P.trousers });
  g.roundRect(-7.6, -11, 3.6, 4.8, 0.6).fill({ color: P.eye }).rect(-7, -10.2, 1.5, 1.8).fill({ color: P.skinShade });
  g.moveTo(-8, 1).lineTo(-4, 2).moveTo(8, 1).lineTo(4, 2).stroke({ width: 0.8, color: P.glasses });
};

const COAT = { coat: P.coat, coatShade: P.coatShade, coatLight: P.coatLight, trousers: P.trousers, hem: 9 };

const LOOKS: Record<ScientistVariant, Look> = {
  scientist: {
    ...COAT,
    hips: 9.6,
    hair: (g) => {
      // Grey sides, a thin combed top.
      g.poly([-7.4, -7, -8, -12, -5.6, -16.4, -5.4, -11]).fill({ color: P.hairGrey }).poly([7.4, -7, 8, -12, 5.6, -16.4, 5.4, -11]).fill({ color: P.hairGrey });
      g.moveTo(-6.2, -15).quadraticCurveTo(-2, -21.4, 6.4, -15.4).quadraticCurveTo(1, -17.4, -6.2, -15).fill({ color: P.hairGreyLight });
    },
    torsoDetail: (g) => coatFront(g, null),
  },
  young: {
    ...COAT,
    coat: P.coatYoung,
    hips: 8.6,
    hair: (g) => {
      // A dark mop falling over the forehead.
      g.moveTo(-7.6, -9).bezierCurveTo(-10, -20, -3, -22.6, 1, -21.4).bezierCurveTo(8, -21.6, 9, -14, 7.6, -9).lineTo(6, -13.4).lineTo(3.4, -12.6).lineTo(1.4, -14.6).lineTo(-1.8, -12.4).lineTo(-3.6, -14.4).lineTo(-6, -12).closePath().fill({ color: P.hairDark });
      g.moveTo(-4, -19).quadraticCurveTo(0, -21, 4, -19.4).stroke({ width: 0.9, color: P.skinShade, alpha: 0.6 });
    },
    torsoDetail: (g) => coatFront(g, P.trousers),
  },
  chief: {
    ...COAT,
    hips: 11,
    hair: (g) => {
      // Bald and shiny, grey sides, a full grey beard.
      g.ellipse(-7, -10.5, 1.8, 4).fill({ color: P.hairGrey }).ellipse(7, -10.5, 1.8, 4).fill({ color: P.hairGrey });
      g.moveTo(-6.8, -8).quadraticCurveTo(-6, 0.6, 0, 1.4).quadraticCurveTo(6, 0.6, 6.8, -8).quadraticCurveTo(4, -6.6, 0, -7).quadraticCurveTo(-4, -6.6, -6.8, -8).fill({ color: P.hairGrey });
      g.moveTo(-4.4, -2.6).lineTo(-3, 0).moveTo(3.6, -3).lineTo(2.4, 0).stroke({ width: 0.8, color: P.hairGreyLight });
      g.ellipse(-2.6, -16.6, 2.4, 1).fill({ color: P.skinLight });
    },
    torsoDetail: (g) => coatFront(g, P.tie),
  },
  technician: {
    coat: P.coverall,
    coatShade: P.coverallShade,
    coatLight: P.coverallLight,
    trousers: P.coverall,
    hem: 2,
    hips: 9,
    hair: (g) => {
      // Safety helmet: a shell with a ridge, a brim and a chin strap.
      g.moveTo(-7, -9).lineTo(-5, -2.6).moveTo(7, -9).lineTo(5, -2.6).stroke({ width: 0.8, color: P.trousers });
      g.moveTo(-8, -13).bezierCurveTo(-8, -24.6, 8, -24.6, 8, -13).closePath().fill({ color: P.helmet });
      g.moveTo(3, -21.2).bezierCurveTo(7.6, -20, 8, -16, 8, -13).lineTo(5, -13).closePath().fill({ color: P.coverall });
      g.roundRect(-1.4, -22.6, 2.8, 9.6, 1.2).fill({ color: P.helmetLight }).roundRect(-9.4, -13.8, 18.8, 2.4, 1.2).fill({ color: P.helmet }).rect(-8.6, -12, 17.2, 0.8).fill({ color: P.coverallShade });
    },
    torsoDetail: (g) => {
      // Harness with reflective stripes, a zip and a tool belt.
      g.rect(-8.4, -12, 16.8, 2.8).fill({ color: P.stripe }).poly([-6.6, -24, -4, -24, -4, -12, -6.6, -12]).fill({ color: P.stripe }).poly([6.6, -24, 4, -24, 4, -12, 6.6, -12]).fill({ color: P.coatShade });
      g.moveTo(0, -24).lineTo(0, 0).stroke({ width: 0.8, color: P.coverallShade });
      g.rect(-9.4, -2.4, 18.8, 3).fill({ color: P.trousersShade }).rect(-1.6, -2.8, 3.2, 3.8).fill({ color: P.glasses }).roundRect(-8.4, -1, 3.6, 5, 0.8).fill({ color: P.trousers });
    },
  },
};

/** A limb piece from its joint down: base, a lit left edge, a shaded right one. */
function limb(g: Graphics, w: number, len: number, base: number, light: number, shade: number): Graphics {
  return g
    .roundRect(-w / 2, -w / 2, w, len + w, w / 2)
    .fill({ color: shade })
    .roundRect(-w / 2, -w / 2, w * 0.74, len + w, w * 0.37)
    .fill({ color: base })
    .roundRect(-w / 2 + 0.5, 0, w * 0.2, len * 0.8, w * 0.1)
    .fill({ color: light, alpha: 0.7 });
}

const trouserShade = (look: Look): number => (look.trousers === P.trousers ? P.trousersShade : look.coatShade);

function thigh(look: Look): Graphics {
  return limb(new Graphics(), 5.6, RIG.thigh, look.trousers, look.trousers, trouserShade(look));
}

function shin(look: Look): Graphics {
  const g = limb(new Graphics(), 4.8, RIG.shin - 3.4, look.trousers, look.trousers, trouserShade(look));
  return g.roundRect(-3.4, RIG.shin - 3.6, 7, 3.8, 1.8).fill({ color: P.shoes }).roundRect(-2.6, RIG.shin - 3.3, 3, 1, 0.5).fill({ color: P.trousers });
}

function torso(look: Look): Graphics {
  const h = look.hips;
  const e = look.hem;
  const g = new Graphics();
  const body = (inset: number): Graphics =>
    g.moveTo(-6 + inset, -25).quadraticCurveTo(-10 + inset, -24, -9.4 + inset, -18).lineTo(-h + inset, 0).lineTo(-h - e * 0.16 + inset, e).lineTo(h + e * 0.16 - inset, e).lineTo(h - inset, 0).lineTo(9.4 - inset, -18).quadraticCurveTo(10 - inset, -24, 6 - inset, -25).closePath();
  body(0).fill({ color: look.coatShade });
  body(0.9).fill({ color: look.coat });
  // Light from the upper left, shade down the right side.
  g.poly([5.6, -23.6, 8.6, -20, h - 0.9, 0, h + e * 0.1, e - 0.6, h - 3.4, e - 0.6, 5.4, -6]).fill({ color: look.coatShade, alpha: 0.6 });
  g.poly([-7.6, -21, -6.2, -21, -h + 2.2, e - 1, -h + 0.8, e - 1]).fill({ color: look.coatLight, alpha: 0.8 });
  look.torsoDetail(g);
  return g;
}

function head(look: Look): Graphics {
  const g = new Graphics().rect(-2.6, -4, 5.2, 5.4).fill({ color: P.skinShade });
  g.ellipse(-7.2, -9.4, 1.5, 2.2).fill({ color: P.skinShade }).ellipse(7.2, -9.4, 1.5, 2.2).fill({ color: P.skinShade });
  const face = (dx: number, w: number): Graphics =>
    g.moveTo(-w + dx, -12).bezierCurveTo(-w + dx, -21, w + dx, -21, w + dx, -12).bezierCurveTo(w + dx, -4, 3 + dx, -1.4, dx, -1.4).bezierCurveTo(-3 + dx, -1.4, -w + dx, -4, -w + dx, -12);
  face(0, 7.2).fill({ color: P.skinShade });
  face(-0.7, 6.4).fill({ color: P.skin });
  g.ellipse(-3.4, -15, 2, 1.1).fill({ color: P.skinLight, alpha: 0.8 }).ellipse(-4, -6, 1.5, 1).fill({ color: P.skinShade, alpha: 0.35 }).ellipse(4, -6, 1.5, 1).fill({ color: P.skinShade, alpha: 0.5 });
  look.hair(g);
  return g;
}

function upperArm(look: Look): Graphics {
  return limb(new Graphics(), 5.8, RIG.upperArm - 1, look.coat, look.coatLight, look.coatShade);
}

function forearm(look: Look): Graphics {
  // The hand first: the cuff covers its wrist.
  const g = new Graphics().ellipse(0, RIG.forearm, 2.5, 3).fill({ color: P.skinShade }).ellipse(-0.4, RIG.forearm - 0.2, 2, 2.6).fill({ color: P.skin });
  g.roundRect(1.4, RIG.forearm - 2.6, 1.7, 3.4, 0.8).fill({ color: P.skin });
  limb(g, 5, RIG.forearm - 5.6, look.coat, look.coatLight, look.coatShade);
  return g.roundRect(-2.7, RIG.forearm - 4.4, 5.4, 1.8, 0.6).fill({ color: look.coatShade });
}

export function scientistTextures(factory: TextureFactory): ScientistTextures {
  const variants: ScientistVariant[] = ['scientist', 'young', 'chief', 'technician'];
  const t = factory.atlas('scientist', [
    ...variants.flatMap((v) => {
      const look = LOOKS[v];
      return [
        { key: `scientist/${v}/thigh`, build: () => thigh(look), frame: FRAMES.thigh },
        { key: `scientist/${v}/shin`, build: () => shin(look), frame: FRAMES.shin },
        { key: `scientist/${v}/torso`, build: () => torso(look), frame: FRAMES.torso },
        { key: `scientist/${v}/head`, build: () => head(look), frame: FRAMES.head },
        { key: `scientist/${v}/upper-arm`, build: () => upperArm(look), frame: FRAMES.upperArm },
        { key: `scientist/${v}/forearm`, build: () => forearm(look), frame: FRAMES.forearm },
      ];
    }),
    {
      key: 'scientist/eyes',
      build: () => new Graphics().ellipse(-3, 0, 2.1, 2.3).ellipse(3, 0, 2.1, 2.3).fill({ color: P.eye }),
      frame: new Rectangle(-6, -3, 12, 6),
    },
    {
      key: 'scientist/pupils',
      build: () => new Graphics().circle(-3, 0, 1.15).circle(3, 0, 1.15).fill({ color: P.pupil }).circle(-3.4, -0.4, 0.4).circle(2.6, -0.4, 0.4).fill({ color: P.eye }),
      frame: new Rectangle(-5, -2, 10, 4),
    },
    {
      key: 'scientist/lids',
      build: () => {
        const g = new Graphics().ellipse(-3, 0, 2.4, 2.6).ellipse(3, 0, 2.4, 2.6).fill({ color: P.skin });
        return g.moveTo(-5, 0.5).quadraticCurveTo(-3, 1.6, -1, 0.5).moveTo(1, 0.5).quadraticCurveTo(3, 1.6, 5, 0.5).stroke({ width: 0.7, color: P.skinShade });
      },
      frame: new Rectangle(-6, -3, 12, 6),
    },
    { key: 'scientist/brow', build: () => new Graphics().roundRect(-2.2, -0.7, 4.4, 1.4, 0.7).fill({ color: 0xffffff }), frame: new Rectangle(-3, -1.5, 6, 3) },
    { key: 'scientist/mouth', build: () => new Graphics().moveTo(-1.9, 0).quadraticCurveTo(0, 0.7, 1.9, 0).stroke({ width: 0.9, color: P.mouth, cap: 'round' }), frame: new Rectangle(-3, -1.5, 6, 3) },
    {
      key: 'scientist/mouth-open',
      build: () => new Graphics().ellipse(0, 0, 2, 1.9).fill({ color: P.mouth }).rect(-1.2, -1.7, 2.4, 0.8).fill({ color: P.eye }),
      frame: new Rectangle(-3, -3, 6, 6),
    },
    {
      key: 'scientist/glasses',
      build: () => new Graphics().roundRect(-5.8, -2.6, 5.2, 5, 1.6).roundRect(0.6, -2.6, 5.2, 5, 1.6).stroke({ width: 0.8, color: P.trousers }).rect(-0.7, -0.8, 1.4, 0.8).fill({ color: P.trousers }).poly([-4.8, -1.8, -3.4, -1.8, -4.8, 0.4]).fill({ color: P.eye, alpha: 0.6 }),
      frame: new Rectangle(-7, -4, 14, 8),
    },
    {
      key: 'scientist/mug',
      build: () => new Graphics().circle(3.4, -2.6, 1.9).stroke({ width: 1.1, color: P.coatShade }).roundRect(-3, -6, 6, 7, 1).fill({ color: P.mug }).rect(1.2, -5.6, 1.8, 6).fill({ color: P.coatShade }).rect(-3, -3.4, 6, 1.4).fill({ color: P.tie }).ellipse(0, -5.8, 2.7, 0.8).fill({ color: P.mouth }),
      frame: new Rectangle(-4, -7, 11, 9),
    },
    {
      key: 'scientist/notes',
      build: () => {
        const g = new Graphics().roundRect(-4.6, -7, 9.2, 12, 0.8).fill({ color: P.hairDark }).rect(-3.8, -6, 7.6, 10.2).fill({ color: P.notes }).roundRect(-2, -7.8, 4, 2, 0.6).fill({ color: P.glasses });
        for (let i = 0; i < 4; i++) g.rect(-2.8, -3.8 + i * 1.9, i === 3 ? 3.4 : 5.6, 0.6).fill({ color: P.skinShade });
        return g;
      },
      frame: new Rectangle(-6, -9, 12, 15),
    },
    { key: 'scientist/sheet', build: () => new Graphics().rect(-3.6, -4.6, 7.2, 9.2).fill({ color: P.notes }).rect(-2.4, -2.8, 4.8, 0.6).rect(-2.4, -0.8, 4.8, 0.6).rect(-2.4, 1.2, 3, 0.6).fill({ color: P.skinShade }), frame: new Rectangle(-5, -6, 10, 12) },
    {
      key: 'scientist/shadow',
      build: () => {
        const g = new Graphics();
        for (let i = 0; i < 4; i++) g.ellipse(0, 0, 13 - i * 2.4, 2.8 - i * 0.5).fill({ color: P.shoes, alpha: 0.2 });
        return g;
      },
      frame: new Rectangle(-14, -4, 28, 8),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  const parts = {} as Record<ScientistVariant, ScientistParts>;
  for (const v of variants) {
    parts[v] = {
      thigh: get(`scientist/${v}/thigh`),
      shin: get(`scientist/${v}/shin`),
      torso: get(`scientist/${v}/torso`),
      head: get(`scientist/${v}/head`),
      upperArm: get(`scientist/${v}/upper-arm`),
      forearm: get(`scientist/${v}/forearm`),
    };
  }
  const one = (name: string): Texture => get(`scientist/${name}`);
  return {
    parts,
    eyes: one('eyes'),
    pupils: one('pupils'),
    lids: one('lids'),
    brow: one('brow'),
    mouth: one('mouth'),
    mouthOpen: one('mouth-open'),
    glasses: one('glasses'),
    mug: one('mug'),
    notes: one('notes'),
    sheet: one('sheet'),
    shadow: one('shadow'),
  };
}
