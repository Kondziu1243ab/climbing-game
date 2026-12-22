import { lerpColor } from '../../../art/palette';
import { zoneMixAt, type ReefZoneId } from '../data/level3Look';

/** Colours of one place of the reef (plan 14 §2, design "środowisko"). */
export interface ReefLook {
  waterTop: number;
  waterBottom: number;
  /** Body of the rock that holds. */
  rock: number;
  /** The one mark of a hold everywhere: its pale, rough top. */
  crust: number;
  /** Smooth, wet rock (or mother of pearl) that does not hold. */
  slick: number;
  /** Silhouettes of the backdrop, farthest first. */
  far: number;
  mid: number;
  near: number;
  /** Plankton, shafts of light. */
  light: number;
  /** 0..1: how strong the shafts of sunlight are. */
  shafts: number;
}

export const REEF_LOOKS: Record<ReefZoneId, ReefLook> = {
  lair: { waterTop: 0x236a70, waterBottom: 0x12343f, rock: 0x4a6064, crust: 0xc8e2c4, slick: 0x35454e, far: 0x1c4a52, mid: 0x163b44, near: 0x0f2a33, light: 0x8fd6c0, shafts: 0 },
  rocks: { waterTop: 0x0e3a52, waterBottom: 0x0a2233, rock: 0x6e5c48, crust: 0xd8c79a, slick: 0x33414f, far: 0x154a63, mid: 0x123c4f, near: 0x0c2a38, light: 0xbfe6ff, shafts: 0.35 },
  garden: { waterTop: 0x1a7c98, waterBottom: 0x0c3a56, rock: 0x9c8468, crust: 0xfff0cc, slick: 0x6d7c9c, far: 0x2a8ba0, mid: 0x1f6f86, near: 0x17526a, light: 0xd8fff4, shafts: 0.8 },
  currents: { waterTop: 0x6ccbe6, waterBottom: 0x1f86ab, rock: 0x7a6a52, crust: 0xfff6d8, slick: 0x4d6a80, far: 0x55b4d2, mid: 0x3d9cbc, near: 0x2a7f9e, light: 0xfff3c0, shafts: 1 },
  gate: { waterTop: 0x0e3448, waterBottom: 0x082232, rock: 0x5a3f52, crust: 0xe8c3b0, slick: 0x2b2f45, far: 0x17405a, mid: 0x123246, near: 0x0c2233, light: 0xffe9b0, shafts: 0.3 },
};

/** The look at a height: two places flow into each other at their border. */
export function reefLookAt(y: number): ReefLook {
  const { from, to, mix } = zoneMixAt(y);
  const a = REEF_LOOKS[from.id];
  if (mix <= 0) return a;
  const b = REEF_LOOKS[to.id];
  const out = {} as ReefLook;
  for (const key of Object.keys(a) as (keyof ReefLook)[]) {
    out[key] = key === 'shafts' ? a[key] + (b[key] - a[key]) * mix : lerpColor(a[key], b[key], mix);
  }
  return out;
}

/** What hurts is crimson and only that; what helps is turquoise, lime or warm yellow. */
export const REEF_ART = {
  hazard: 0xff2e54,
  hazardDark: 0x8e0f2c,
  hazardTip: 0xffd3dc,
  anemone: 0x3ee0c0,
  anemoneDark: 0x147a72,
  anemoneTip: 0xd8fff0,
  puffer: 0xffd84a,
  pufferBelly: 0xfff3b8,
  pufferFin: 0xc9e65a,
  pufferDark: 0x8a6a12,
  eye: 0x0f172a,
  eyeWhite: 0xffffff,
  moray: 0x4f7a3a,
  morayDark: 0x24421f,
  morayBelly: 0x9fbf6a,
  morayFin: 0x35602c,
  morayEye: 0xffe14d,
  mouth: 0x14200f,
  jaws: 0xff3b30,
  tooth: 0xf4f8e8,
  collar: 0xff3b30,
  collarBand: 0x6b7280,
  burrow: 0x04070a,
  burrowRim: 0x6f8f98,
  burrowRock: 0x33474e,
  burrowRockDark: 0x1d2c32,
  niche: 0x9fe6c8,
  nicheDark: 0x2c6a5c,
  warning: 0xffb020,
  roar: 0xffd9a0,
  crack: 0xfff3c4,
  sun: 0xffe9a0,
  smoke: 0x8b96a3,
  stars: 0xffe14d,
  turtle: 0x7aa83a,
  turtleShell: 0x4f7a2e,
  turtleSkin: 0xb8d66a,
  clam: 0x2fc4b0,
  clamDark: 0x176a66,
  clamInside: 0xffd9e8,
  clamRib: 0xc9fff0,
  bubble: 0xeafcff,
  bubbleWater: 0x9fe8ff,
  stream: 0x8fdcff,
  streamEdge: 0xe4f7ff,
  foam: 0xffffff,
  pearl: 0xfdf4ff,
  pearlRim: 0xd88af5,
  glow: 0xffd166,
  glowFull: 0xff5a36,
  crab: 0xff8a3c,
  crabDark: 0x8a3512,
  sand: 0xd8c79a,
  lamp: 0xffe9a8,
  shrimp: 0xff9e86,
  shrimpDark: 0xd96a5c,
  lionStripe: 0xf6e3c2,
  coralVault: 0x7a4a66,
  /** The moray behind the rock: only a shadow. */
  shadow: 0x24303a,
} as const;
