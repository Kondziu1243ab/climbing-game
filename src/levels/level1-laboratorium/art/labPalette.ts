import { lerpColor } from '../../../art/palette';
import { STATION_LOOKS, type StationStateId } from '../../../game/script/StationState';

/**
 * Colour tokens of Level 1 (plan 03, H2, rule 5; plan 04: they live with the level, so every level
 * brings its own): section moods, station light, tank, scientists, windows, shrimps, finale.
 * Global tokens (surfaces, hazards, hero, UI) stay in `art/palette.ts`.
 */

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

export const SECTION_IDS = Object.keys(SECTION_PALETTES) as SectionId[];

/** What the walls and shelves of a section are made of (plan 12, F). */
export interface WallMaterial {
  base: number;
  /** Lit lips, bolts, handles. */
  light: number;
  /** Grooves and shaded lips. */
  dark: number;
  /** Surface of fittings set into the wall. */
  inset: number;
  /** Second material: copper, paint, labels. */
  trim: number;
  trimLight: number;
  /** Deposit, rust, grime. */
  stain: number;
  /** Face of a pressure gauge. */
  gauge: number;
}

export const WALL_MATERIALS: Record<SectionId, WallMaterial> = {
  // Clean, light panels.
  quarantine: { base: 0x5f7888, light: 0x9db4c0, dark: 0x263845, inset: 0x6d8796, trim: 0x67b8c9, trimLight: 0xa5dbe5, stain: 0x344a57, gauge: 0xdbe7ec },
  // Wet steel under a green mineral deposit.
  aquariums: { base: 0x2f5160, light: 0x5d8592, dark: 0x11262f, inset: 0x284653, trim: 0x4c8c86, trimLight: 0x86bdb2, stain: 0x6f9f8d, gauge: 0xc9d8d2 },
  // Grey steel, copper pipes, limescale streaks.
  filtration: { base: 0x414d58, light: 0x74828e, dark: 0x1a2229, inset: 0x36414b, trim: 0xa0623a, trimLight: 0xd09a68, stain: 0x8f8f7e, gauge: 0xd9d4c0 },
  // Heavy plate eaten by rust.
  'machine-hall': { base: 0x54433a, light: 0x8a7060, dark: 0x211814, inset: 0x473830, trim: 0xb5622a, trimLight: 0xd98a4a, stain: 0x9a4f26, gauge: 0xd8c8b0 },
  // Dark armour with worn warning paint.
  lockdown: { base: 0x373446, light: 0x625e78, dark: 0x14121c, inset: 0x2d2a3a, trim: 0xb58f2a, trimLight: 0xdcbc62, stain: 0x1a1724, gauge: 0xc9c4d8 },
  // Black ribs, soot.
  shaft: { base: 0x232833, light: 0x464f60, dark: 0x0a0c12, inset: 0x2b3140, trim: 0x6b2b34, trimLight: 0x94505a, stain: 0x0a0c12, gauge: 0xb8bfcc },
};

/** Back wall and equipment of a section's interior (plan 12, G): dim, close to the water's tone. */
export interface RoomPalette {
  wall: number;
  wallLight: number;
  wallDark: number;
  prop: number;
  propLight: number;
  propDark: number;
  /** A muted second colour: guide lines, copper, worn paint. */
  accent: number;
}

export const ROOM_PALETTES: Record<SectionId, RoomPalette> = {
  quarantine: { wall: 0x10283a, wallLight: 0x1b3c50, wallDark: 0x081826, prop: 0x1b3547, propLight: 0x2c4b5e, propDark: 0x0a1926, accent: 0x265362 },
  aquariums: { wall: 0x0d2233, wallLight: 0x173348, wallDark: 0x06131e, prop: 0x182f43, propLight: 0x29465c, propDark: 0x081521, accent: 0x24505a },
  filtration: { wall: 0x17222b, wallLight: 0x263642, wallDark: 0x0b1218, prop: 0x273743, propLight: 0x3f5463, propDark: 0x0d161d, accent: 0x4c3424 },
  'machine-hall': { wall: 0x201814, wallLight: 0x35281f, wallDark: 0x100b09, prop: 0x34281f, propLight: 0x523e2f, propDark: 0x140e0b, accent: 0x68401f },
  lockdown: { wall: 0x1b1628, wallLight: 0x2e2740, wallDark: 0x0d0a15, prop: 0x2c2540, propLight: 0x463c5e, propDark: 0x100c1a, accent: 0x642638 },
  shaft: { wall: 0x0e131c, wallLight: 0x1c2532, wallDark: 0x06080d, prop: 0x1a222e, propLight: 0x2d3949, propDark: 0x07090e, accent: 0x541f28 },
};

/** Tanks, feeders, status screens and portholes on the walls (plan 12, H–I). */
export const FITTING_PALETTE = {
  steel: 0x34495a,
  steelLight: 0x5d7688,
  steelDark: 0x0c1721,
  waterDark: 0x072033,
  water: 0x124b66,
  shine: 0xc7ecf5,
  sand: 0x5a6156,
  weed: 0x1f6b57,
  plankton: 0x7deccf,
  hole: 0x02060b,
  ok: 0x2dd4bf,
  warn: 0xf59e0b,
  label: 0x9cc4d4,
  screen: 0x07131d,
  feed: 0xb06a3c,
  feedLight: 0xd9a06a,
  feedDark: 0x3a2418,
} as const;

/** Rubber of the bouncy membranes: greener than the grip mat, so the two are never confused. */
export const PAD_RUBBER = { base: 0x5f9e2e, light: 0xb7e36a } as const;

/** The one sign of a surface you can stick to: a turquoise rubber mat along the edge. Matte, no glow. */
export const GRIP_MAT = { base: 0x2b9a8e, edge: 0x8fe3d5, dark: 0x14524f } as const;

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
  skinLight: 0xfbe3d2,
  mouth: 0x5b2a2a,
  coatLight: 0xffffff,
  coverallLight: 0xfbbf24,
  helmetLight: 0xfef08a,
  shirt: 0x7ea3b8,
  trousersShade: 0x1e293b,
  hairGreyLight: 0xc7ced8,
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
  /** Furnished back wall of the rooms (plan 12). */
  wallTop: 0x1f3a52,
  wallMid: 0x16293d,
  seam: 0x0a1522,
  trim: 0x2f4a63,
  lamp: 0xe6f6ff,
  paper: 0xd8d2b8,
  ink: 0x2b3a4a,
  marker: 0xd9534f,
  furniture: 0x24394f,
  furnitureLight: 0x3f5d78,
} as const;

/** Shrimps to collect (plan 03, K8): warm coral against the cold lab, with a soft halo. */
export const SHRIMP_PALETTE = {
  body: 0xfb7185,
  tail: 0xfda4af,
  shine: 0xffe4e6,
  halo: 0xfb7185,
} as const;

/** Force currents (plan 03, K8): the hall suction's streaks and comets. */
export const CURRENT_PALETTE = {
  streak: 0x7dd3fc,
  comet: 0x7dd3fc,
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


/** Moving platforms, breakable glass and conveyor belts (plan 05, P). */
export const PLATFORM_PALETTE = {
  /** Deck of a platform: painted steel, a shade warmer than the walls. */
  deck: 0x3b4a5c,
  deckDark: 0x1e2734,
  deckLight: 0x8494a8,
  /** Tint of a slick (glass-topped) platform deck. */
  deckSlick: 0xb6d4ee,
  /** Safety stripes on the deck edge. */
  stripeA: 0xfacc15,
  stripeB: 0x111827,
  /** Rail of the track and its end stops. */
  rail: 0x475569,
  railDark: 0x1e293b,
  /** Status lamp: ready, about to move, powered down. */
  lampReady: 0x22d3ee,
  lampWarn: 0xfacc15,
  lampOff: 0x334155,
  /** Aquarium glass: pane, frame and cracks. */
  glass: 0x67e8f9,
  glassFrame: 0x94a3b8,
  crack: 0xe0f2fe,
  /** Conveyor: rubber belt, rollers and moving chevrons. */
  belt: 0x1f2937,
  beltEdge: 0x64748b,
  roller: 0xcbd5e1,
  chevron: 0xfbbf24,
} as const;
