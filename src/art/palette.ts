import type { SurfaceType } from '../physics/types';


/**
 * Colour tokens of the Level 1 art (plan 03, H2, rule 5): views take colours from here, never
 * hard-code them. Values follow the palette table of `designs/level1-laboratorium/opis-srodowiska-grafiki.md`
 * §2 (section moods) and §4 (surfaces); the exact shades are tuned by eye.
 *
 * Pure data and helpers, no PixiJS: colours are `0xRRGGBB` numbers.
 */

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------

const channel = (c: number, shift: number) => (c >> shift) & 0xff;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Linear mix of two colours per RGB channel, `t` in 0..1 (clamped). */
export function lerpColor(a: number, b: number, t: number): number {
  const k = clamp01(t);
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const v = Math.round(channel(a, shift) + (channel(b, shift) - channel(a, shift)) * k);
    out |= v << shift;
  }
  return out;
}

/** Darker (`amount` < 0, toward black) or lighter (`amount` > 0, toward white), |amount| in 0..1. */
export function shade(color: number, amount: number): number {
  return amount < 0 ? lerpColor(color, 0x000000, -amount) : lerpColor(color, 0xffffff, amount);
}

/** `0xRRGGBB` → `#rrggbb` (for CSS and Pixi string colours). */
export function toHex(color: number): string {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}

// ---------------------------------------------------------------------------
// Surfaces, hazards, hero, UI
// ---------------------------------------------------------------------------

export interface SurfacePalette {
  /** Body of the block. */
  base: number;
  /** Rim on the playable edge (rubber, chrome, padding). */
  rim: number;
  /** Shadow side and details (rivets, grooves). */
  dark: number;
  /** Highlights (gloss, arrows, stripes). */
  detail: number;
  /** Contact feedback (suction ring, bubbles, bounce ring). */
  contact: number;
}

export const SURFACE_PALETTE: Record<SurfaceType, SurfacePalette> = {
  // Matte steel in a muted teal, rivets, ribbed plates, a light "rubber" rim on the playable side.
  SAFE_STICKY: { base: 0x1f4f55, rim: 0x5eead4, dark: 0x12313a, detail: 0x2f6b70, contact: 0x2dd4bf },
  // Translucent glass panes in chrome frames, diagonal gloss.
  NON_STICKY: { base: 0x1c3d5e, rim: 0xcbd5e1, dark: 0x0f2741, detail: 0xe0f2fe, contact: 0xbae6fd },
  // Convex cushion in turquoise / lime, dark band, direction arrow.
  BOUNCE_PAD: { base: 0x2dd4bf, rim: 0xa3e635, dark: 0x134e4a, detail: 0xecfccb, contact: 0x99f6e4 },
  // Yellow-black safety bands, red outline, bright core.
  HAZARD: { base: 0x7f1d1d, rim: 0xef4444, dark: 0x111827, detail: 0xfacc15, contact: 0xf87171 },
};

export const HAZARD_PALETTE = {
  /** Telegraph diode: green (safe) → blinking yellow (about to fire) → red (active). */
  ledSafe: 0x22c55e,
  ledWarn: 0xfacc15,
  ledDanger: 0xef4444,
  /** Electric arcs and shocks: blue-white. */
  electric: 0xbfdbfe,
  electricCore: 0xffffff,
  /** Bubble jets. */
  bubble: 0xbae6fd,
  /** Nets and arms. */
  net: 0xcbd5e1,
  /** Industrial robot arms of the machine hall. */
  armIndustrial: 0xf59e0b,
  housing: 0x475569,
  /** Switched off by the group sensor. */
  offline: 0x334155,
  /** Safety stripes. */
  stripeA: 0xfacc15,
  stripeB: 0x111827,
  /** Chase glow from below. */
  chase: 0xdc2626,
} as const;

/** Shaft clamps and the bulkhead chase (plan 03, K6). */
export const SHAFT_PALETTE = {
  /** Heavy bulkhead plate and its darker ribs. */
  plate: 0x3b4a5c,
  plateDark: 0x1e2935,
  plateLight: 0x7b8ea3,
  rivet: 0x94a3b8,
  /** Clamp bolt body (machined steel). */
  bolt: 0x56687c,
  boltLight: 0xb6c4d3,
  /** Closed zone below the cut-off line. */
  sealed: 0x12080a,
  /** Red-hot seam of a slammed door. */
  seam: 0xff7a45,
} as const;

/** Hero colours live in `entities/skins.ts` (per skin); these are the shared effect colours. */
export const HERO_FX = {
  ink: 0x0f172a,
  inkGlow: 0x22d3ee,
  hit: 0xf87171,
  shock: 0xbfdbfe,
  /** Bubbles around the hero (shot, suction, jets). */
  bubble: 0xbae6fd,
  /** Specular glints (bubbles, wet highlights). */
  glint: 0xffffff,
  /** Level 2: edges an ink flash lit keep a faint glow for a while (plan 09 §1). */
  flashMemory: 0x7dd3fc,
} as const;

export const UI_PALETTE = {
  text: 0xf0f9ff,
  textMuted: 0x94a3b8,
  panel: 0x020617,
  panelStroke: 0x1e293b,
  accent: 0x67e8f9,
  ink: 0x22d3ee,
  inkLow: 0xfbbf24,
  danger: 0xf87171,
  success: 0x99f6e4,
  gold: 0xfde68a,
  /** HUD (plan 03, O1): HP octopuses, their glow and a lost one. */
  hp: 0xfb7185,
  hpGlow: 0xf472b6,
  hpLost: 0x334155,
  /** The depth pill. */
  pill: 0x020617,
  pillStroke: 0x67e8f9,
  /** Buttons (`PillButton`): rest and active fill, outline, label on the active fill. */
  button: 0x0d263b,
  buttonActive: 0x0ea5e9,
  buttonStroke: 0x3a5f78,
  buttonStrokeActive: 0x67f3ff,
  buttonTextOnActive: 0x030a14,
  /** Light label text (buttons, messages) and the tip bubble. */
  textSoft: 0xe2e8f0,
  textBright: 0xf1f5f9,
  bubble: 0x0b1d33,
  info: 0x93c5fd,
} as const;

/** Start menu over the prologue (plan 03, O8): buttons, pills and the "escape" call to action. */
export const START_MENU_PALETTE = {
  shade: 0x020a14,
  button: 0x0d263b,
  buttonStroke: 0x3a5f78,
  arrowStroke: 0x3ae8ff,
  chevron: 0x7dd3fc,
  chevronLight: 0xddf7ff,
  badge: 0x0b2236,
  badgeText: 0x7dd3fc,
  titleGlow: 0x0ea5e9,
  pillOn: 0x0ea5e9,
  pillOnStroke: 0x67f3ff,
  pillOff: 0x0d263b,
  pillOffStroke: 0x334155,
  pillTextOn: 0x030a14,
  pillTextOff: 0xcbd5e1,
  cta: 0xff7a66,
  ctaStroke: 0xffcdb8,
  ctaText: 0x071320,
  hint: 0x64748b,
  muteOff: 0x64748b,
  muteCross: 0xff5c6c,
  /** Logo: letters from the lit surface down to the deep, their dark edge; tentacles in greys (tinted). */
  logoTop: 0xffffff,
  logoMid: 0x9be8ff,
  logoDeep: 0x1c86c9,
  logoEdge: 0x04182b,
  logoWhite: 0xffffff,
  logoGrey: 0xc9a9b4,
  /** Bottom panel and the lit, thick call to action. */
  panel: 0x081c2d,
  panelStroke: 0x24506a,
  track: 0x04111d,
  ctaTop: 0xff9c82,
  ctaBottom: 0xf2583f,
  ctaLip: 0x9c2f22,
  ctaShine: 0xffffff,
} as const;

/** Level select tiles (the small picture of each level): water from top to bottom and three tones of shapes. */
export const LEVEL_TILE_PALETTE = {
  'level1-laboratorium': { top: 0x12476b, bottom: 0x041120, dark: 0x0b2a40, mid: 0x3a6f8c, light: 0x9be8ff, accent: 0xff7a66 },
  'level2-row-oceaniczny': { top: 0x0a2740, bottom: 0x01060d, dark: 0x081522, mid: 0x3d4f5e, light: 0x67e8f9, accent: 0xfde68a },
  'level3-rafa': { top: 0x1f8fa8, bottom: 0x07374f, dark: 0x0d4a55, mid: 0xf08a6c, light: 0xffd2b0, accent: 0xf472b6 },
} as const;

/** Light that fills the whole screen for a moment (Level 3): sun through a crack, the way out of the dark, the moray's red lamp. */
export const SCREEN_LIGHT = {
  sun: 0xffe9b0,
  white: 0xf8fdff,
  alarm: 0xff2d2d,
} as const;

/** The secrets of the levels (`art/secretTextures`). */
export const SECRET_PALETTE = {
  glow: 0xfde68a,
  steel: 0xb8c4d0,
  dark: 0x1f2937,
  alarm: 0xef4444,
  leather: 0x92400e,
  paper: 0xfef3c7,
  brass: 0xd9a441,
  brassDark: 0x8a6420,
  pearl: 0xfdf4ff,
  pearlRim: 0xd88af5,
} as const;

/** Medal colours (level tiles). */
export const MEDAL_PALETTE = { gold: 0xfacc15, silver: 0xcbd5e1, bronze: 0xd08b4c } as const;

/** The ghosts of recorded runs (`render/world/GhostRunnerView`). */
export const GHOST_PALETTE = { own: 0x5eead4, leader: 0xfacc15 } as const;
