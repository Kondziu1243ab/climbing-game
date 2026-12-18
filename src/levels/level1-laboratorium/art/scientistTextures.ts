import { Graphics, Rectangle, type Texture } from 'pixi.js';
import { SCIENTIST_PALETTE as P } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';

/**
 * Scientist parts (plan 03, L1), atlas `scientist`, keys `scientist/<variant>/<part>` and
 * `scientist/<item>`. Each part is drawn from its joint (the texture frame origin): legs from the
 * feet, torso from the hips, head from the neck, arms from the shoulder and the elbow. A drawn
 * asset replacing a key must keep that joint and roughly the same size (Etap Q).
 */
export type ScientistVariant = 'scientist' | 'young' | 'chief' | 'technician';

export interface ScientistParts {
  legs: Texture;
  torso: Texture;
  head: Texture;
  upperArm: Texture;
  forearm: Texture;
}

export interface ScientistTextures {
  parts: Record<ScientistVariant, ScientistParts>;
  eyes: Texture;
  glasses: Texture;
  mug: Texture;
  notes: Texture;
}

/** Joint geometry the rig places parts by (scale 1). */
export const RIG = {
  /** Hips above the feet. */
  hipY: -16,
  /** Neck above the hips. */
  neckY: -23,
  /** Shoulders: ±x from the centre, y above the hips. */
  shoulderX: 8,
  shoulderY: -20,
  /** Elbow along the upper arm. */
  upperArm: 11,
  /** Hand along the forearm. */
  forearm: 11,
  /** Eyes above the neck. */
  eyesY: -9.5,
} as const;

const FRAMES = {
  legs: new Rectangle(-8, -18, 16, 19),
  torso: new Rectangle(-12, -26, 24, 27),
  head: new Rectangle(-9, -19, 18, 20),
  upperArm: new Rectangle(-3.5, -3, 7, 16),
  forearm: new Rectangle(-3.5, -2, 7, 16),
};

interface Look {
  coat: number;
  coatShade: number;
  hair: (g: Graphics) => void;
  torsoDetail: (g: Graphics) => void;
  /** Stockier or slimmer torso (half width at the hips). */
  hips: number;
}

const coatLapels = (g: Graphics): void => {
  g.poly([-4, -23, 0, -14, 4, -23]).stroke({ width: 1, color: P.coatShade });
  g.rect(3.5, -11, 4, 4).stroke({ width: 0.8, color: P.coatShade });
};

const LOOKS: Record<ScientistVariant, Look> = {
  scientist: {
    coat: P.coat,
    coatShade: P.coatShade,
    hips: 10,
    hair: (g) => {
      // Grey sides, a thin top.
      g.ellipse(-5.5, -10, 2, 4).fill({ color: P.hairGrey }).ellipse(5.5, -10, 2, 4).fill({ color: P.hairGrey });
      g.ellipse(0, -15.5, 5, 1.8).fill({ color: P.hairGrey });
    },
    torsoDetail: coatLapels,
  },
  young: {
    coat: P.coatYoung,
    coatShade: P.coatShade,
    hips: 9,
    hair: (g) => {
      // A dark mop over the forehead.
      g.ellipse(0, -14.5, 6.5, 3.8).fill({ color: P.hairDark });
      g.ellipse(-3, -12.5, 3.5, 2).fill({ color: P.hairDark });
    },
    torsoDetail: coatLapels,
  },
  chief: {
    coat: P.coat,
    coatShade: P.coatShade,
    hips: 11,
    hair: (g) => {
      // Bald top, grey sides and a short grey beard.
      g.ellipse(-5.5, -9.5, 1.8, 3.5).fill({ color: P.hairGrey }).ellipse(5.5, -9.5, 1.8, 3.5).fill({ color: P.hairGrey });
      g.ellipse(0, -4, 4.5, 3).fill({ color: P.hairGrey });
    },
    torsoDetail: (g) => {
      coatLapels(g);
      g.poly([-1.2, -22, 1.2, -22, 1.6, -13, 0, -11.5, -1.6, -13]).fill({ color: P.tie });
    },
  },
  technician: {
    coat: P.coverall,
    coatShade: P.coverallShade,
    hips: 10,
    hair: (g) => {
      // Safety helmet with a brim.
      g.ellipse(0, -13.5, 7, 5.5).fill({ color: P.helmet });
      g.rect(-8, -12, 16, 2).fill({ color: P.helmet }).stroke({ width: 0.6, color: P.coverallShade });
    },
    torsoDetail: (g) => {
      // Reflective stripe and a zip.
      g.rect(-9, -12, 18, 2.5).fill({ color: P.stripe });
      g.moveTo(0, -23).lineTo(0, -1).stroke({ width: 0.8, color: P.coverallShade });
    },
  },
};

function legs(look: Look): Graphics {
  const g = new Graphics();
  const trousers = look.coat === P.coverall ? P.coverall : P.trousers;
  g.roundRect(-6, -17, 5, 15, 2).fill({ color: trousers }).roundRect(1, -17, 5, 15, 2).fill({ color: trousers });
  g.ellipse(-3.8, -1.5, 3.6, 1.8).fill({ color: P.shoes }).ellipse(3.8, -1.5, 3.6, 1.8).fill({ color: P.shoes });
  return g;
}

function torso(look: Look): Graphics {
  const g = new Graphics();
  const h = look.hips;
  g.poly([-8, -25, 8, -25, h, 0, -h, 0]).fill({ color: look.coat }).stroke({ width: 1, color: look.coatShade, alignment: 1 });
  // Shade down the right side (light from the upper left).
  g.poly([4, -25, 8, -25, h, 0, h - 4, 0]).fill({ color: look.coatShade, alpha: 0.35 });
  look.torsoDetail(g);
  return g;
}

function head(look: Look): Graphics {
  const g = new Graphics();
  g.rect(-2, -4, 4, 4).fill({ color: P.skinShade });
  g.ellipse(0, -9.5, 6, 7).fill({ color: P.skin });
  // Ears and a hint of a mouth.
  g.ellipse(-6, -9, 1.2, 1.8).fill({ color: P.skinShade }).ellipse(6, -9, 1.2, 1.8).fill({ color: P.skinShade });
  g.moveTo(-1.5, -5.2).lineTo(1.5, -5.2).stroke({ width: 0.8, color: P.skinShade });
  look.hair(g);
  return g;
}

function upperArm(look: Look): Graphics {
  return new Graphics().roundRect(-2.6, -2, 5.2, RIG.upperArm + 3, 2.4).fill({ color: look.coat }).stroke({ width: 0.8, color: look.coatShade, alignment: 1 });
}

function forearm(look: Look): Graphics {
  return new Graphics()
    .roundRect(-2.3, -1, 4.6, RIG.forearm - 2, 2)
    .fill({ color: look.coat })
    .stroke({ width: 0.8, color: look.coatShade, alignment: 1 })
    .circle(0, RIG.forearm - 0.5, 2.4)
    .fill({ color: P.skin });
}

export function scientistTextures(factory: TextureFactory): ScientistTextures {
  const variants: ScientistVariant[] = ['scientist', 'young', 'chief', 'technician'];
  const t = factory.atlas('scientist', [
    ...variants.flatMap((v) => {
      const look = LOOKS[v];
      return [
        { key: `scientist/${v}/legs`, build: () => legs(look), frame: FRAMES.legs },
        { key: `scientist/${v}/torso`, build: () => torso(look), frame: FRAMES.torso },
        { key: `scientist/${v}/head`, build: () => head(look), frame: FRAMES.head },
        { key: `scientist/${v}/upper-arm`, build: () => upperArm(look), frame: FRAMES.upperArm },
        { key: `scientist/${v}/forearm`, build: () => forearm(look), frame: FRAMES.forearm },
      ];
    }),
    {
      key: 'scientist/eyes',
      build: () =>
        new Graphics()
          .circle(-2.4, 0, 1.6)
          .fill({ color: P.eye })
          .circle(2.4, 0, 1.6)
          .fill({ color: P.eye })
          .circle(-2.4, 0.2, 0.9)
          .fill({ color: P.pupil })
          .circle(2.4, 0.2, 0.9)
          .fill({ color: P.pupil }),
      frame: new Rectangle(-4.5, -2, 9, 4),
    },
    {
      key: 'scientist/glasses',
      build: () => new Graphics().circle(-2.4, 0, 2.2).circle(2.4, 0, 2.2).stroke({ width: 0.7, color: P.glasses }),
      frame: new Rectangle(-5.2, -2.8, 10.4, 5.6),
    },
    {
      key: 'scientist/mug',
      build: () => new Graphics().roundRect(-2.5, -5, 5, 6, 1).fill({ color: P.mug }).circle(3, -2.5, 1.6).stroke({ width: 1, color: P.mug }),
      frame: new Rectangle(-3, -6, 8, 8),
    },
    {
      key: 'scientist/notes',
      build: () => new Graphics().rect(-3.5, -5, 7, 9).fill({ color: P.notes }).rect(-1.5, -6, 3, 1.5).fill({ color: P.glasses }),
      frame: new Rectangle(-4, -7, 8, 12),
    },
  ]);
  const get = (k: string) => t.get(k)!;
  const parts = {} as Record<ScientistVariant, ScientistParts>;
  for (const v of variants) {
    parts[v] = {
      legs: get(`scientist/${v}/legs`),
      torso: get(`scientist/${v}/torso`),
      head: get(`scientist/${v}/head`),
      upperArm: get(`scientist/${v}/upper-arm`),
      forearm: get(`scientist/${v}/forearm`),
    };
  }
  return { parts, eyes: get('scientist/eyes'), glasses: get('scientist/glasses'), mug: get('scientist/mug'), notes: get('scientist/notes') };
}
