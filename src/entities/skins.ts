import { getLanguage } from '../i18n';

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
}

export interface OctopusSkin {
  id: string;
  name: { pl: string; en: string };
  palette: OctopusPalette;
}

/** Default skin, identical to the original look of Oktuś. */
export const DEFAULT_OCTOPUS_SKIN_INDEX = 0;

export const OCTOPUS_SKINS: readonly OctopusSkin[] = [
  {
    id: 'coral',
    name: { pl: 'KORALOWA', en: 'CORAL' },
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
    },
  },
  {
    id: 'abyssal',
    name: { pl: 'ABYSALNA', en: 'ABYSSAL' },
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
    },
  },
  {
    id: 'gold',
    name: { pl: 'ZŁOTA', en: 'GOLD' },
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
    },
  },
  {
    id: 'mint',
    name: { pl: 'MIĘTOWA', en: 'MINT' },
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
    },
  },
];

/** Localised display name of a skin, following the current UI language. */
export function getOctopusSkinName(skin: OctopusSkin): string {
  return getLanguage() === 'en' ? skin.name.en : skin.name.pl;
}
