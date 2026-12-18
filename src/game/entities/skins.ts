import { getLanguage } from '../../i18n';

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

export type OctopusAccessory = 'none' | 'crown' | 'lure' | 'fins';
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

  accessory: OctopusAccessory;
}

export interface OctopusSkin {
  id: string;
  name: { pl: string; en: string };
  palette: OctopusPalette;
  shape: OctopusShape;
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
  },
  // Deep-sea lantern fish: tall head, four long thin tentacles, sleepy eyes, glowing lure.
  {
    id: 'lantern',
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
  },
  // Royal octopus: wide head, six short sturdy tentacles, big eyes, golden crown.
  {
    id: 'king',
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
  },
  // Cyclops dumbo: round head, one huge eye, flapping ear fins, three chubby tentacles.
  {
    id: 'cyclops',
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
  },
];

/** Skin currently selected by the player. Shared by the start screen and the playground. */
let selectedSkinIndex = DEFAULT_OCTOPUS_SKIN_INDEX;

export function getSelectedOctopusSkin(): OctopusSkin {
  return OCTOPUS_SKINS[selectedSkinIndex];
}

/** Moves the selection by `step` skins, wrapping around at both ends. */
export function cycleSelectedOctopusSkin(step: number): void {
  const count = OCTOPUS_SKINS.length;
  selectedSkinIndex = (((selectedSkinIndex + step) % count) + count) % count;
}

/** Localised display name of a skin, following the current UI language. */
export function getOctopusSkinName(skin: OctopusSkin): string {
  return getLanguage() === 'en' ? skin.name.en : skin.name.pl;
}
