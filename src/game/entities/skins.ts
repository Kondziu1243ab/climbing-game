import { getLanguage } from '../../i18n';
import type { LevelId } from '../../levels/types';

/**
 * Colour palette used to paint Oktuś (Obiekt #08). Every value is a hex colour.
 * Layer meaning matches `designs/design-bohatera.md`.
 */
export interface OctopusPalette {
  /** Outer bioluminescent halo. */
  glowOuter: number;
  /** Inner bioluminescent halo. */
  glowInner: number;
  /** Tentacle colours, alternating along the row. */
  tentacleA: number;
  tentacleB: number;
  /** Glowing tip of each tentacle. */
  tentacleTip: number;
  /** Purple under-shadow of the mantle. */
  mantleShadow: number;
  /** Main mantle (head) colour. */
  mantle: number;
  /** Soft highlight on the mantle. */
  mantleHighlight: number;
  /** Bioluminescent spots on the mantle. */
  spot: number;
  spotBright: number;
  /** Colour of accessories (crown, lure orb, fins). */
  accent: number;
}

export type OctopusAccessory = 'none' | 'crown' | 'lure' | 'fins' | 'goggles' | 'captain' | 'reef' | 'spikes' | 'helmet' | 'chef' | 'hero';
export type OctopusEyeLid = 'none' | 'sleepy';

/**
 * Silhouette of an octopus: head proportions, tentacles, eyes and accessory.
 * All values are in preview pixels, relative to the octopus origin.
 */
export interface OctopusShape {
  /** Mantle (head) ellipse: horizontal / vertical radius and centre Y. */
  mantleRx: number;
  mantleRy: number;
  mantleY: number;

  /** Tentacle row: count, half-width of the row, length of the middle one, width and root Y. */
  tentacleCount: number;
  tentacleSpread: number;
  tentacleLength: number;
  tentacleWidth: number;
  tentacleY: number;

  /** One (centred) or two (symmetrical) eyes. */
  eyeCount: 1 | 2;
  /** Horizontal distance of each eye from the centre (ignored for a single eye). */
  eyeSpacing: number;
  eyeY: number;
  eyeRadius: number;
  pupilRadius: number;
  eyeLid: OctopusEyeLid;
  /** Index of an eye kept half closed (a cheeky squint). */
  squintEye?: number;

  accessory: OctopusAccessory;
}

/** Finishing a level; every level on hard; every secret; every shrimp; any stage without losing a life. */
export type SkinUnlock = { by: 'level'; level: LevelId } | { by: 'hard' } | { by: 'secrets' } | { by: 'shrimps' } | { by: 'flawless' };

/** What a skin leaves behind in the water while it swims (`vfx/heroTrail`). */
export interface OctopusTrail {
  /** `bubbles` rise, `motes` hang and glow, `embers` glow in a wisp of dark ink. */
  kind: 'bubbles' | 'motes' | 'embers';
  /** Colours, one picked per particle. */
  tints: readonly number[];
  /** Particles per second at full speed. */
  rate: number;
  /** Size multiplier. */
  size: number;
}

export interface OctopusSkin {
  id: string;
  name: { pl: string; en: string };
  palette: OctopusPalette;
  shape: OctopusShape;
  trail: OctopusTrail;
  /** What the skin is the reward for; without it the skin is open from the start. */
  unlock?: SkinUnlock;
  /** Kept in the code but not offered to the player. */
  disabled?: boolean;
}

/** Default skin, identical to the original look of Oktuś. */
export const DEFAULT_OCTOPUS_SKIN_INDEX = 0;

export const OCTOPUS_SKINS: readonly OctopusSkin[] = [
  // Original Oktuś: round head, five tentacles, two friendly eyes.
  {
    id: 'oktus',
    name: { pl: 'OKTUŚ', en: 'OCTOPUS' },
    palette: {
      glowOuter: 0x22d3ee,
      glowInner: 0x3ae8ff,
      tentacleA: 0xf27461,
      tentacleB: 0xe06052,
      tentacleTip: 0x3ae8ff,
      mantleShadow: 0xb8526e,
      mantle: 0xff8a75,
      mantleHighlight: 0xffb3a1,
      spot: 0x3ae8ff,
      spotBright: 0x67f3ff,
      accent: 0x3ae8ff,
    },
    shape: {
      mantleRx: 25,
      mantleRy: 27,
      mantleY: -7,
      tentacleCount: 5,
      tentacleSpread: 20,
      tentacleLength: 28,
      tentacleWidth: 9,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.5,
      eyeY: -4,
      eyeRadius: 6.8,
      pupilRadius: 3.4,
      eyeLid: 'none',
      accessory: 'none',
    },
    trail: { kind: 'bubbles', tints: [0xffffff], rate: 12, size: 0.6 },
  },
  // Deep-sea lantern fish: tall head, four long thin tentacles, sleepy eyes, glowing lure.
  {
    id: 'lantern',
    disabled: true,
    name: { pl: 'LATARNIK', en: 'LANTERN' },
    palette: {
      glowOuter: 0x8b5cf6,
      glowInner: 0xa78bfa,
      tentacleA: 0x7c3aed,
      tentacleB: 0x6d28d9,
      tentacleTip: 0xf0abfc,
      mantleShadow: 0x3b0764,
      mantle: 0x9333ea,
      mantleHighlight: 0xd8b4fe,
      spot: 0xf0abfc,
      spotBright: 0xffffff,
      accent: 0xf0abfc,
    },
    shape: {
      mantleRx: 21,
      mantleRy: 29,
      mantleY: -9,
      tentacleCount: 4,
      tentacleSpread: 14,
      tentacleLength: 40,
      tentacleWidth: 6,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 8,
      eyeY: -6,
      eyeRadius: 6,
      pupilRadius: 3,
      eyeLid: 'sleepy',
      accessory: 'lure',
    },
    trail: { kind: 'motes', tints: [0xf0abfc, 0xa78bfa], rate: 32, size: 1 },
  },
  // Royal octopus: wide head, six short sturdy tentacles, big eyes, golden crown.
  {
    id: 'king',
    disabled: true,
    name: { pl: 'KRÓL', en: 'KING' },
    palette: {
      glowOuter: 0xfacc15,
      glowInner: 0xfde047,
      tentacleA: 0xf59e0b,
      tentacleB: 0xd97706,
      tentacleTip: 0xfef08a,
      mantleShadow: 0x92400e,
      mantle: 0xfbbf24,
      mantleHighlight: 0xfef3c7,
      spot: 0xfff7ae,
      spotBright: 0xffffff,
      accent: 0xfff3a3,
    },
    shape: {
      mantleRx: 29,
      mantleRy: 23,
      mantleY: -5,
      tentacleCount: 6,
      tentacleSpread: 26,
      tentacleLength: 20,
      tentacleWidth: 8.5,
      tentacleY: 12,
      eyeCount: 2,
      eyeSpacing: 12,
      eyeY: -3,
      eyeRadius: 7.5,
      pupilRadius: 3.8,
      eyeLid: 'none',
      accessory: 'crown',
    },
    trail: { kind: 'bubbles', tints: [0xfde047, 0xfbbf24], rate: 25, size: 0.7 },
  },
  // Cyclops dumbo: round head, one huge eye, flapping ear fins, three chubby tentacles.
  {
    id: 'cyclops',
    disabled: true,
    name: { pl: 'CYKLOP', en: 'CYCLOPS' },
    palette: {
      glowOuter: 0x34d399,
      glowInner: 0x6ee7b7,
      tentacleA: 0x2dd4bf,
      tentacleB: 0x14b8a6,
      tentacleTip: 0xa7f3d0,
      mantleShadow: 0x0f766e,
      mantle: 0x5eead4,
      mantleHighlight: 0xccfbf1,
      spot: 0xecfccb,
      spotBright: 0xffffff,
      accent: 0x99f6e4,
    },
    shape: {
      mantleRx: 24,
      mantleRy: 24,
      mantleY: -6,
      tentacleCount: 3,
      tentacleSpread: 12,
      tentacleLength: 22,
      tentacleWidth: 12,
      tentacleY: 12,
      eyeCount: 1,
      eyeSpacing: 0,
      eyeY: -5,
      eyeRadius: 11,
      pupilRadius: 5.5,
      eyeLid: 'none',
      accessory: 'fins',
    },
    trail: { kind: 'bubbles', tints: [0x99f6e4], rate: 18, size: 0.8 },
  },
  // Level 1 reward: Oktuś after the breakout, with the scientists' goggles and a torn collar tag.
  {
    id: 'runaway',
    unlock: { by: 'level', level: 'level1-laboratorium' },
    name: { pl: 'UCIEKINIER #08', en: 'RUNAWAY #08' },
    palette: {
      glowOuter: 0x22d3ee,
      glowInner: 0x99f6e4,
      tentacleA: 0x5eead4,
      tentacleB: 0x2fc4b8,
      tentacleTip: 0xbef264,
      mantleShadow: 0x115e59,
      mantle: 0x7ee8da,
      mantleHighlight: 0xd5fbf3,
      spot: 0xa3e635,
      spotBright: 0xd9f99d,
      accent: 0xa3e635,
    },
    shape: {
      mantleRx: 25,
      mantleRy: 27,
      mantleY: -7,
      tentacleCount: 5,
      tentacleSpread: 20,
      tentacleLength: 30,
      tentacleWidth: 9,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.5,
      eyeY: -3,
      eyeRadius: 6.8,
      pupilRadius: 3.4,
      eyeLid: 'none',
      squintEye: 1,
      accessory: 'goggles',
    },
    trail: { kind: 'motes', tints: [0xa3e635, 0x5eead4], rate: 36, size: 1 },
  },
  // Level 2 reward: the captain of the deep, with the hat from the wreck.
  {
    id: 'captain',
    unlock: { by: 'level', level: 'level2-row-oceaniczny' },
    name: { pl: 'KAPITAN GŁĘBIN', en: 'DEEP CAPTAIN' },
    palette: {
      glowOuter: 0x2dd4bf,
      glowInner: 0x5eead4,
      tentacleA: 0x55638f,
      tentacleB: 0x434f78,
      tentacleTip: 0x5eead4,
      mantleShadow: 0x1e2442,
      mantle: 0x66759f,
      mantleHighlight: 0xaab8d8,
      spot: 0x5eead4,
      spotBright: 0xccfbf1,
      accent: 0xfacc15,
    },
    shape: {
      mantleRx: 26,
      mantleRy: 26,
      mantleY: -6,
      tentacleCount: 6,
      tentacleSpread: 22,
      tentacleLength: 30,
      tentacleWidth: 8,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 10,
      eyeY: -3,
      eyeRadius: 6.6,
      pupilRadius: 3.2,
      eyeLid: 'none',
      accessory: 'captain',
    },
    trail: { kind: 'motes', tints: [0xfacc15, 0xf59e0b], rate: 32, size: 1 },
  },
  // Level 3 reward: the reef's friend, with a coral crown, a string of pearls and a starfish.
  {
    id: 'reef',
    unlock: { by: 'level', level: 'level3-rafa' },
    name: { pl: 'STRAŻNIK RAFY', en: 'REEF KEEPER' },
    palette: {
      glowOuter: 0xf0abfc,
      glowInner: 0xf5d0fe,
      tentacleA: 0xb184e8,
      tentacleB: 0x9a6fd6,
      tentacleTip: 0xfdf2ff,
      mantleShadow: 0x5b3a8c,
      mantle: 0xc59cf2,
      mantleHighlight: 0xefe0ff,
      spot: 0xfde68a,
      spotBright: 0xfffbeb,
      accent: 0xff9e7a,
    },
    shape: {
      mantleRx: 26,
      mantleRy: 26,
      mantleY: -6,
      tentacleCount: 6,
      tentacleSpread: 22,
      tentacleLength: 32,
      tentacleWidth: 8,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.5,
      eyeY: -3,
      eyeRadius: 7.2,
      pupilRadius: 3.8,
      eyeLid: 'none',
      accessory: 'reef',
    },
    trail: { kind: 'motes', tints: [0xf472b6, 0xfbbf24, 0xc084fc], rate: 47, size: 1.2 },
  },
  {
    id: 'dread',
    unlock: { by: 'hard' },
    name: { pl: 'POSTRACH GŁĘBIN', en: 'DREAD OF THE DEEP' },
    palette: {
      glowOuter: 0xdc2626,
      glowInner: 0xf87171,
      tentacleA: 0x3b2f4a,
      tentacleB: 0x2c2338,
      tentacleTip: 0xf87171,
      mantleShadow: 0x17121f,
      mantle: 0x463757,
      mantleHighlight: 0x6b5a80,
      spot: 0xef4444,
      spotBright: 0xfca5a5,
      accent: 0xef4444,
    },
    shape: {
      mantleRx: 26,
      mantleRy: 26,
      mantleY: -6,
      tentacleCount: 6,
      tentacleSpread: 22,
      tentacleLength: 32,
      tentacleWidth: 8,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.5,
      eyeY: -3,
      eyeRadius: 7.2,
      pupilRadius: 3.8,
      eyeLid: 'none',
      accessory: 'spikes',
    },
    trail: { kind: 'embers', tints: [0xf87171, 0xef4444], rate: 32, size: 1 },
  },
  {
    id: 'diver',
    unlock: { by: 'secrets' },
    name: { pl: 'ODKRYWCA', en: 'EXPLORER' },
    palette: {
      glowOuter: 0x5eead4,
      glowInner: 0x99f6e4,
      tentacleA: 0x2fa89a,
      tentacleB: 0x23897e,
      tentacleTip: 0xccfbf1,
      mantleShadow: 0x10524b,
      mantle: 0x37b8a8,
      mantleHighlight: 0x8ee6da,
      spot: 0xfde68a,
      spotBright: 0xfffbeb,
      accent: 0xd9a441,
    },
    shape: {
      mantleRx: 26,
      mantleRy: 26,
      mantleY: -6,
      tentacleCount: 6,
      tentacleSpread: 22,
      tentacleLength: 32,
      tentacleWidth: 8,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.5,
      eyeY: -3,
      eyeRadius: 7.2,
      pupilRadius: 3.8,
      eyeLid: 'none',
      accessory: 'helmet',
    },
    trail: { kind: 'bubbles', tints: [0xffffff, 0xbae6fd], rate: 22, size: 1.1 },
  },
  // Every shrimp of the game: the cook, with a tall white hat, a red neckerchief and a shrimp.
  {
    id: 'chef',
    unlock: { by: 'shrimps' },
    name: { pl: 'SZEF KREWETEK', en: 'SHRIMP CHEF' },
    palette: {
      glowOuter: 0x60a5fa,
      glowInner: 0x93c5fd,
      tentacleA: 0x4f7fe0,
      tentacleB: 0x3f6bc9,
      tentacleTip: 0xffb4a2,
      mantleShadow: 0x24407f,
      mantle: 0x6596f0,
      mantleHighlight: 0xc3d9ff,
      spot: 0xffb4a2,
      spotBright: 0xffe0d6,
      accent: 0xef4444,
    },
    shape: {
      mantleRx: 27,
      mantleRy: 25,
      mantleY: -5,
      tentacleCount: 6,
      tentacleSpread: 23,
      tentacleLength: 28,
      tentacleWidth: 8.5,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 10,
      eyeY: -2,
      eyeRadius: 7,
      pupilRadius: 3.6,
      eyeLid: 'none',
      accessory: 'chef',
    },
    trail: { kind: 'bubbles', tints: [0xffb4a2, 0xff8f7a], rate: 24, size: 0.8 },
  },
  // A stage without losing a life: a superhero with a cape, a mask and a lightning clasp.
  {
    id: 'hero',
    unlock: { by: 'flawless' },
    name: { pl: 'SUPER MACKA', en: 'SUPER TENTACLE' },
    palette: {
      glowOuter: 0xfacc15,
      glowInner: 0xfde68a,
      tentacleA: 0xf6b73c,
      tentacleB: 0xe59f24,
      tentacleTip: 0xfffbeb,
      mantleShadow: 0x8a4b12,
      mantle: 0xffc94d,
      mantleHighlight: 0xfff0bf,
      spot: 0xfffbeb,
      spotBright: 0xffffff,
      accent: 0x5b3fd6,
    },
    shape: {
      mantleRx: 26,
      mantleRy: 26,
      mantleY: -6,
      tentacleCount: 5,
      tentacleSpread: 20,
      tentacleLength: 32,
      tentacleWidth: 9,
      tentacleY: 14,
      eyeCount: 2,
      eyeSpacing: 9.8,
      eyeY: -4,
      eyeRadius: 6.8,
      pupilRadius: 3.4,
      eyeLid: 'none',
      accessory: 'hero',
    },
    trail: { kind: 'motes', tints: [0xfde047, 0x8b6cff], rate: 44, size: 1.1 },
  },
];

/** The skins offered to the player, in the order of the start menu. */
export const PLAYABLE_SKINS: readonly OctopusSkin[] = OCTOPUS_SKINS.filter((skin) => !skin.disabled);

/** Skin the player wears. Saved per player by `save/skins`. */
let selectedSkin: OctopusSkin = OCTOPUS_SKINS[DEFAULT_OCTOPUS_SKIN_INDEX];

export function getSelectedOctopusSkin(): OctopusSkin {
  return selectedSkin;
}

/** Puts on a skin; an unknown or disabled id falls back to the default one. */
export function setSelectedOctopusSkin(id: string | undefined): void {
  selectedSkin = PLAYABLE_SKINS.find((skin) => skin.id === id) ?? OCTOPUS_SKINS[DEFAULT_OCTOPUS_SKIN_INDEX];
}

/** Localised display name of a skin, following the current UI language. */
export function getOctopusSkinName(skin: OctopusSkin): string {
  return getLanguage() === 'en' ? skin.name.en : skin.name.pl;
}
