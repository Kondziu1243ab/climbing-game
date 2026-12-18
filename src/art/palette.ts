import type { SurfaceType } from '../physics/types';
import { STATION_LOOKS, type StationStateId } from '../game/script/StationState';

/**
 * Colour tokens of the Level 1 art (plan 03, H2, rule 5): views take colours from here, never
 * hard-code them. Values follow the palette table of `designs/level1-laboratorium/opis-srodowiska-grafiki.md`
 * §2 (section moods) and §4 (surfaces); the exact shades are tuned in the art gallery.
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
// Sections (background layers and mood)
// ---------------------------------------------------------------------------

export interface SectionPalette {
  /** Background gradient behind everything (screen space). */
  bgTop: number;
  bgBottom: number;
  /** Far layer (water behind the big windows, ABYSS trusses): low contrast. */
  far: number;
  /** Middle layer (corridors and rooms behind glass). */
  mid: number;
  /** Near layer (pipes, cables, walkways, signs). */
  near: number;
  /** Main accent light (lamps, panels, glows). */
  accent: number;
  /** Second accent (warning amber, safety yellow, alarm red). */
  accent2: number;
  /** Structures (steel, frames, ribs). */
  structure: number;
}

export type SectionId = 'quarantine' | 'aquariums' | 'filtration' | 'machine-hall' | 'lockdown' | 'shaft';

export const SECTION_PALETTES: Record<SectionId, SectionPalette> = {
  // Sterile cold, night silence: deep navy to dark blue, cold cyan, clinical white, graphite steel.
  quarantine: { bgTop: 0x0a2440, bgBottom: 0x041120, far: 0x0b2a47, mid: 0x123a5c, near: 0x1d3347, accent: 0x67e8f9, accent2: 0xe0f2fe, structure: 0x334155 },
  // Breach detected: a lighter navy, cyan and pulsing amber, dark steel and armoured glass.
  aquariums: { bgTop: 0x0d2c4d, bgBottom: 0x061a30, far: 0x10345a, mid: 0x174468, near: 0x1f3a52, accent: 0x22d3ee, accent2: 0xf59e0b, structure: 0x2b3a4d },
  // Overload, steam and sparks: dark blue with steel, electric blue, safety yellow, copper pipes.
  filtration: { bgTop: 0x0b2235, bgBottom: 0x051421, far: 0x112b40, mid: 0x1a3850, near: 0x6b4a2f, accent: 0x60a5fa, accent2: 0xfacc15, structure: 0x475569 },
  // Industrial orange and steel; dimmed and quiet once the machines are off.
  'machine-hall': { bgTop: 0x1a1a24, bgBottom: 0x0c0c14, far: 0x23232f, mid: 0x2d2a2a, near: 0x3a2f25, accent: 0xf97316, accent2: 0xfacc15, structure: 0x52525b },
  // Full alarm: navy turning violet, dominant alarm red, armour and yellow-black stripes.
  lockdown: { bgTop: 0x1c1033, bgBottom: 0x0b0718, far: 0x24163f, mid: 0x2e1d4a, near: 0x2a2235, accent: 0xef4444, accent2: 0xfacc15, structure: 0x3f3f50 },
  // Speed and claustrophobia: almost black, crimson from below, cold ocean glow from above.
  shaft: { bgTop: 0x07142a, bgBottom: 0x140308, far: 0x0a1426, mid: 0x111a2c, near: 0x1a1d29, accent: 0x38bdf8, accent2: 0xdc2626, structure: 0x2a2f3d },
};

/** World px over which one section's palette fades into the next. */
export const SECTION_BLEND_PX = 400;

/**
 * Palette at world height `y`, blended near section borders so colours never jump.
 * `sections` are listed bottom-up (the level's own order), each with `bottom` > `top`.
 */
export function sectionPaletteAt(
  sections: readonly { id: string; bottom: number; top: number }[],
  y: number,
  palettes: Record<string, SectionPalette> = SECTION_PALETTES,
): SectionPalette {
  if (sections.length === 0) return SECTION_PALETTES.quarantine;
  const lookup = (id: string) => palettes[id] ?? SECTION_PALETTES.quarantine;
  let index = sections.findIndex((s) => y <= s.bottom && y > s.top);
  if (index < 0) index = y > sections[0].bottom ? 0 : sections.length - 1;
  const current = sections[index];
  const own = lookup(current.id);
  // Half a blend band on each side of a border: 0 % of the neighbour inside, 50 / 50 at the border.
  const half = SECTION_BLEND_PX / 2;
  const next = sections[index + 1];
  if (next && y < current.top + half) {
    return mixPalettes(own, lookup(next.id), (current.top + half - y) / SECTION_BLEND_PX);
  }
  const previous = sections[index - 1];
  if (previous && y > current.bottom - half) {
    return mixPalettes(own, lookup(previous.id), (y - (current.bottom - half)) / SECTION_BLEND_PX);
  }
  return own;
}

/** Per-token mix of two palettes. */
export function mixPalettes(a: SectionPalette, b: SectionPalette, t: number): SectionPalette {
  const out = {} as SectionPalette;
  for (const key of Object.keys(a) as (keyof SectionPalette)[]) out[key] = lerpColor(a[key], b[key], t);
  return out;
}

// ---------------------------------------------------------------------------
// Station state (light and mood)
// ---------------------------------------------------------------------------

export interface StationLight {
  /** Panel and beacon colour. */
  color: number;
  /** Strength of the screen colour wash, 0..1. */
  wash: number;
  /** Strength of the edge vignette, 0..1 (never covers wall edges). */
  vignette: number;
  /** Beacons spin and the wash pulses. */
  alarm: boolean;
}

export const STATION_LIGHT: Record<StationStateId, StationLight> = {
  NOMINAL: { color: STATION_LOOKS.NOMINAL.color, wash: STATION_LOOKS.NOMINAL.tint, vignette: 0.15, alarm: false },
  ANOMALY: { color: STATION_LOOKS.ANOMALY.color, wash: STATION_LOOKS.ANOMALY.tint, vignette: 0.18, alarm: false },
  WARNING: { color: STATION_LOOKS.WARNING.color, wash: STATION_LOOKS.WARNING.tint, vignette: 0.22, alarm: false },
  ALARM: { color: STATION_LOOKS.ALARM.color, wash: STATION_LOOKS.ALARM.tint, vignette: 0.3, alarm: true },
  BLACKOUT: { color: STATION_LOOKS.BLACKOUT.color, wash: STATION_LOOKS.BLACKOUT.tint, vignette: 0.45, alarm: false },
  LOCKDOWN: { color: STATION_LOOKS.LOCKDOWN.color, wash: STATION_LOOKS.LOCKDOWN.tint, vignette: 0.35, alarm: true },
  CHASE: { color: STATION_LOOKS.CHASE.color, wash: STATION_LOOKS.CHASE.tint, vignette: 0.4, alarm: true },
  PURGE: { color: STATION_LOOKS.PURGE.color, wash: STATION_LOOKS.PURGE.tint, vignette: 0.2, alarm: false },
};

/** Lamps and screen light (plan 03, J4). */
export const LIGHT_PALETTE = {
  /** Clinical cool white of the lab lamps. */
  lamp: 0xe0f2fe,
  /** Weak, warm light of a failing lamp (WARNING). */
  lampWarm: 0xfde68a,
  /** Alarm red of lamps and beacons. */
  alarm: 0xef4444,
  /** Beacon housing when off. */
  beaconOff: 0x334155,
  /** Darkness of the vignette. */
  vignette: 0x000000,
} as const;

/** The prologue tank ABYSS-08 (plan 03, L7). */
export const TANK_PALETTE = {
  /** Water and glass of the tank, a shade lighter than the lab water. */
  glass: 0x67e8f9,
  /** Steel of the lid, latch and aerator. */
  steel: 0x334155,
  steelLight: 0x64748b,
  steelDark: 0x0f172a,
  /** Status diode: steady cyan while the specimen is contained … */
  diodeIdle: 0x22d3ee,
  /** … blinking orange once the lid has popped. */
  diodeAlert: 0xf97316,
  /** Hiss of the released lock. */
  steam: 0xe2e8f0,
} as const;

/** Scientists behind the glass (plan 03, L1–L3): skin, hair, clothes of the four variants. */
export const SCIENTIST_PALETTE = {
  skin: 0xe8c4a8,
  skinShade: 0xc99a7c,
  hairGrey: 0x9ca3af,
  hairDark: 0x3f2d22,
  coat: 0xf1f5f9,
  coatShade: 0xb6c2d0,
  /** Lab coat of the young researcher (a bluish trainee coat). */
  coatYoung: 0xcfeef5,
  tie: 0x991b1b,
  coverall: 0xf59e0b,
  coverallShade: 0xb45309,
  stripe: 0xe2e8f0,
  helmet: 0xfacc15,
  trousers: 0x334155,
  shoes: 0x0f172a,
  eye: 0xf8fafc,
  pupil: 0x0f172a,
  glasses: 0x94a3b8,
  mug: 0xe2e8f0,
  notes: 0xfef3c7,
} as const;

/** Observation windows: rooms behind armoured glass, their props and the glass itself. */
export const WINDOW_PALETTE = {
  wall: 0x0d1b2a,
  wallDetail: 0x1b2d42,
  floor: 0x0a1320,
  desk: 0x1e293b,
  deskTop: 0x334155,
  frame: 0x94a3b8,
  frameDark: 0x334155,
  /** The glass filter: everything behind the pane is dimmed and cooled (§3.5). */
  filter: 0x9cc3d6,
  /** The same filter under the red emergency light (alarm, lockdown, chase): red on the faces. */
  filterAlarm: 0xd98a8a,
  /** The room with its power cut (blackout): only the screens' faint glow remains. */
  filterDark: 0x1c2533,
  /** Steam from the technician's valves. */
  steam: 0xdbe7f0,
  /** Sparks of the operator's switchboard. */
  spark: 0xfde68a,
  glass: 0x67e8f9,
  monitor: 0x22d3ee,
  curve: 0x5eead4,
  panelIdle: 0xf59e0b,
  panelOn: 0xef4444,
  lever: 0x94a3b8,
  leverKnob: 0xef4444,
  leverYellow: 0xfacc15,
  button: 0xdc2626,
  cable: 0x1f2937,
  /** Light running along the cable from the gallery panel to the net housings. */
  cableLight: 0xef4444,
  breath: 0xe0f2fe,
} as const;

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

/** Shrimps to collect (plan 03, K8): warm coral against the cold lab, with a soft halo. */
export const SHRIMP_PALETTE = {
  body: 0xfb7185,
  tail: 0xfda4af,
  shine: 0xffe4e6,
  halo: 0xfb7185,
} as const;

/** Force currents (plan 03, K8): the hall suction's streaks and chevrons. */
export const CURRENT_PALETTE = {
  streak: 0x7dd3fc,
  chevron: 0x7dd3fc,
  /** Bubbles pulled into the intake fans. */
  bubble: 0xbae6fd,
} as const;

/** Ambient effects of the lab (plan 03, M4): the hot exhaust plumes of the machine hall. */
export const AMBIENT_FX_PALETTE = {
  steam: 0xcbd5e1,
} as const;

/** The finale outside the station (plan 03, L10): the trench, the ABYSS dome, its lights. */
export const FINALE_PALETTE = {
  trench: 0x01040a,
  dome: 0x16202e,
  domeRim: 0x3b4a5c,
  window: 0x67e8f9,
  alarm: 0xef4444,
  flash: 0xffffff,
  hero: 0x22d3ee,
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
  ctaGlow: 0xff8a75,
  ctaText: 0x071320,
  hint: 0x64748b,
  muteOff: 0x64748b,
  muteCross: 0xff5c6c,
} as const;
