import { lerpColor } from '../../../art/palette';
import { LEVEL2_ZONES, type ZoneDef, type ZoneId } from '../data/level2Look';

/**
 * Colour tokens of Level 2 (plan 10, §1 and §3; design `opis-srodowiska-grafiki.md` §2, §4). They
 * live with the level; global tokens (hero, UI, generic surfaces) stay in `art/palette.ts`. Views
 * never hard-code colours: Level 2 is dark, so every colour here is about *light*, not paint.
 */

/** What the water and the far layers look like in one zone. */
export interface ZoneLook {
  /** Water gradient behind everything (top, bottom of the screen). */
  bgTop: number;
  bgBottom: number;
  /** Silhouette layers (far / mid / near): tinted white pieces. */
  far: number;
  mid: number;
  near: number;
  /** The zone's signature light (plan 10 §3: "podpis światła"). */
  accent: number;
  /** Faint rim along the edges of the grippable surfaces (§1: never a black screen). */
  rim: number;
  /** How far the background lights go in this zone, 0..1 (lonely and gloomy, see §3.11). */
  life: number;
}

export const ZONE_LOOKS: Record<ZoneId, ZoneLook> = {
  start: { bgTop: 0x040812, bgBottom: 0x071020, far: 0x0b1626, mid: 0x0e1c30, near: 0x162030, accent: 0x2ce8f5, rim: 0x2c435e, life: 0.35 },
  garden: { bgTop: 0x040812, bgBottom: 0x071020, far: 0x0a1424, mid: 0x0d1a2e, near: 0x162030, accent: 0xa86bff, rim: 0x2c435e, life: 0.7 },
  shoal: { bgTop: 0x02040a, bgBottom: 0x050914, far: 0x080e1a, mid: 0x0b1322, near: 0x121926, accent: 0xffba42, rim: 0x25374d, life: 0.5 },
  chimney: { bgTop: 0x080912, bgBottom: 0x121322, far: 0x14111c, mid: 0x1a1624, near: 0x1e1b24, accent: 0xff6b35, rim: 0x4a3b2c, life: 0.25 },
  river: { bgTop: 0x030812, bgBottom: 0x0a1a26, far: 0x0a1a26, mid: 0x10232f, near: 0x1a2d3d, accent: 0x9fe8d8, rim: 0x3b5a66, life: 0.45 },
  ladder: { bgTop: 0x02040a, bgBottom: 0x040710, far: 0x070b16, mid: 0x0a101c, near: 0x121926, accent: 0xbfe4ff, rim: 0x2c435e, life: 0.3 },
  wreck: { bgTop: 0x040710, bgBottom: 0x09111e, far: 0x10141c, mid: 0x161a22, near: 0x2d2624, accent: 0xe8b84b, rim: 0x3b4d54, life: 0.1 },
  deck: { bgTop: 0x050914, bgBottom: 0x0b1626, far: 0x0a111e, mid: 0x101a2a, near: 0x1a2436, accent: 0x38ffb3, rim: 0x325275, life: 0.2 },
};

/** Light codes (plan 10 §1): the same colour always means the same thing. */
export const LIGHT_CODE = {
  safe: 0x2ce8f5,
  jelly: 0xa86bff,
  sting: 0xff4d8d,
  lure: 0xffba42,
  goal: 0xe8b84b,
  alarm: 0xff3864,
  moray: 0x38ffb3,
  /** The explorer of the depths (a distant probe): a cold white that matches nothing in the game. */
  probe: 0xdff3ff,
} as const;

/** The finale (probe and reef): the colours of the first warmth after the long dark. */
export const RESCUE_ART = {
  /** Hull of the probe (tinted white piece), thruster glow, its lamp and beam. */
  body: 0x8fa8bc,
  thruster: 0x7fe8ff,
  lamp: 0xdff3ff,
  /** Reef: sunlit haze behind it, the rock, and the corals (the last one a deep violet). */
  haze: 0x7ff0e0,
  rock: 0x0f3f4d,
  rockLit: 0x1c7a86,
  corals: [0xff7a8a, 0xffa24a, 0xffd36b, 0x38e0c8, 0xc58bff] as readonly number[],
} as const;

/** World px over which one zone's look fades into the next. */
const ZONE_BLEND_PX = 500;

const lookKeys = Object.keys(ZONE_LOOKS.start) as (keyof ZoneLook)[];

function mix(a: ZoneLook, b: ZoneLook, t: number): ZoneLook {
  const out = { ...a } as Record<keyof ZoneLook, number>;
  for (const key of lookKeys) {
    out[key] = key === 'life' ? a.life + (b.life - a.life) * t : lerpColor(a[key], b[key], t);
  }
  return out as unknown as ZoneLook;
}

/** The zone at world `y` (the last one past the ends). */
export function zoneAt(y: number, zones: readonly ZoneDef[] = LEVEL2_ZONES): ZoneDef {
  for (const zone of zones) if (y <= zone.bottom && y > zone.top) return zone;
  return y > zones[0].bottom ? zones[0] : zones[zones.length - 1];
}

/**
 * Look at world `y`, blended over `ZONE_BLEND_PX` around every border (centred on it), so colours
 * never jump when the camera crosses one.
 */
export function zoneLookAt(y: number, zones: readonly ZoneDef[] = LEVEL2_ZONES, looks: Record<string, ZoneLook> = ZONE_LOOKS): ZoneLook {
  const zone = zoneAt(y, zones);
  const i = zones.indexOf(zone);
  const half = ZONE_BLEND_PX / 2;
  const own = looks[zone.id];
  const above = zones[i + 1];
  const below = zones[i - 1];
  if (above && y - zone.top < half) return mix(own, looks[above.id], 0.5 * (1 - (y - zone.top) / half));
  if (below && zone.bottom - y < half) return mix(own, looks[below.id], 0.5 * (1 - (zone.bottom - y) / half));
  return own;
}

/** Body colours of the Abyss's living platforms (plan 10 §3.2). Glow colours stay in `LIGHT_CODE`. */
export const ABYSS_ART = {
  jellyBody: 0x8f6bd8,
  jellyRim: 0xe3d3ff,
  /** The river's jellies (a different animal: slick, glassy, barbed all along the underside). */
  slickBody: 0x4cc4bc,
  slickSheen: 0xe8fffb,
  slickGlow: 0x14b8a6,
  sting: LIGHT_CODE.sting,
  /** What lives in the den beside the chimney. */
  denBody: 0x12323a,
  denLit: 0x2f7f78,
  denMouth: 0x2a0713,
  crate: 0x7a4a2a,
  crateEdge: 0x2e1c10,
  crateStripe: 0xd9a441,
  crateLamp: LIGHT_CODE.goal,
  siphonNode: 0xbfe4ff,
  plank: 0x6b5a48,
  plankDark: 0x2e2620,
  plankCrack: 0xff6b35,
  /** Tint of the river's slabs (the green-grey rock of the zone). */
  slab: 0xa8d8cc,
  /** Tint of a weak deck piece before it cracks: as dim as the deck beside it. */
  weakDeck: 0x56605c,
  fishBody: 0x0d1420,
  fishEdge: 0x4a5a70,
  fishTooth: 0xe8f0f8,
  lure: LIGHT_CODE.lure,
  school: 0xffe9a8,
} as const;

/** The brine river (plan 12 D): far rock, always dimmer than anything to hold, and the heavy brine. */
export const RIVER_ART = {
  bank: 0x0b1a24,
  bankLit: 0x14303c,
  bankDark: 0x050d14,
  brine: 0x1c5a5c,
  brineLight: ZONE_LOOKS.river.accent,
} as const;

/** Body colours of the wreck's moving parts (plan 10 §3.7, Etap F). Glows come from `LIGHT_CODE`. */
export const WRECK_ART = {
  steel: 0x8b9bb0,
  steelDark: 0x2d3846,
  rustDust: 0xb08a68,
  mast: 0x7a6a58,
  rigging: 0x9a8a78,
  pipeGlow: LIGHT_CODE.goal,
  hook: 0xd6dee8,
  hookGrip: LIGHT_CODE.safe,
  valve: 0xc2410c,
  valveRim: 0xfdba74,
  valveDone: 0x4ade80,
  lamp: 0xe8b84b,
  lampShade: 0x3b4d54,
  isoShell: 0x8a7a9c,
  isoEdge: 0x3a2d4a,
  isoLegs: LIGHT_CODE.sting,
  isoEye: LIGHT_CODE.alarm,
  bookGlow: LIGHT_CODE.goal,
} as const;

/** Material colours of Level 2's surfaces (plan 10 §3.1). They sit under the darkness: light reveals them. */
export const SURFACE_ART = {
  rock: { base: 0x27344a, light: 0x3a4d68, dark: 0x121a29, rim: 0x5f819c, crust: 0x64748c, grain: 0x97a6ba },
  basalt: { base: 0x0a0e15, facet: 0x151c28, sheen: 0x2b364a, seam: 0x04060a, vein: 0x3e5c72 },
  obsidian: { base: 0x111b2b, light: 0x1d2c43, dark: 0x070c15, glint: 0x6ec6e8 },
  hull: { base: 0x2f3b38, light: 0x4a5a52, dark: 0x121816, rim: 0x6f8a7c, rust: 0x9a4a22, rivet: 0xa89478 },
  hazard: { base: 0x4a1f18, light: 0x7a3022, dark: 0x1e0c09, rim: LIGHT_CODE.sting, spike: 0xff5a36 },
  barnacle: 0xcfd8dc,
} as const;

/**
 * The sunken ship's own materials (wreck redesign 2026-12-19: "a wreck, not a metal factory"):
 * shell plating eaten by rust and covered with growth, a weathered wooden deck on rusted beams,
 * rusticles, silt, the crew's things lying where they fell. Under the darkness: light reveals them.
 */
export const WRECK_SURF = {
  plate: 0x2f3b38,
  plateLight: 0x465650,
  plateDark: 0x141b19,
  seam: 0x0b100f,
  rust: 0x9a4a22,
  rustLight: 0xc8702e,
  rustDark: 0x4a2412,
  verdigris: 0x4f8a7a,
  biofilm: 0x6f8f5a,
  wood: 0x5e5446,
  woodLight: 0x857660,
  woodDark: 0x2a241c,
  nail: 0x9a8a70,
  silt: 0x6a6656,
  siltLight: 0x8e8a76,
  anemone: 0xeee6d6,
  anemoneCore: 0xd88a6a,
  sponge: 0xd8783a,
  fan: 0xb8423a,
  deepWater: 0x0e3a52,
  barrel: 0x6a4a2c,
  hoop: 0x3a2e26,
  ring: 0xe8e0d0,
  ringStripe: 0xc8402e,
  glass: 0x3a7a5a,
  cargo: 0x3e5a6a,
  cargoStencil: 0xd8c9a8,
  sail: 0xb8ad94,
  sailDark: 0x6a6252,
  kelp: 0x4a6a3a,
  /** Slick surfaces (plan 11 A): oil, slime and the wet glint that says "you will not hold on". */
  oil: 0x0a0d11,
  iron: 0x1e252c,
  ironLight: 0x39444e,
  sheenViolet: 0x8a5cd0,
  sheenTeal: 0x3ac8b0,
  sheenGold: 0xd8b040,
  slime: 0x4e6e52,
  cargoDark: 0x1c2c34,
  wet: 0xcfeaf4,
} as const;

/** Colours of the wreck's decals in the art look: stencils, ribs, portholes, pipes (plan 10 §3.1, B3). */
export const DECAL_ART = {
  stencil: 0xd8c9a8,
  rib: WRECK_SURF.plateDark,
  porthole: SURFACE_ART.hull.rivet,
  glass: 0x0e2a3a,
  pipe: SURFACE_ART.hull.rust,
  detail: true,
  plate: { fill: WRECK_SURF.plateDark, edge: WRECK_SURF.plateLight, rivet: WRECK_SURF.nail },
} as const;

/**
 * The upright wreck's rooms (plan 12 B): the tint of each back wall gives the room its mood, and
 * what stands against it is dimmed and cooled like the lying stretch, so it never passes for a hold.
 */
export const ROOM_ART = {
  bilge: 0x56685e,
  engine: 0x766458,
  hold: 0x5c6e66,
  junction: 0x687478,
  crew: 0x6f807c,
  mess: 0x807462,
  stairs: 0x68788a,
  corridor: 0x5e787e,
  cabins: 0x6c6e8a,
  bridge: 0x648492,
  furniture: { tint: 0x8a9aa2, alpha: 0.6 },
  /** The deckhouse stands farther back than the gear on the deck. */
  farDeck: { tint: 0x6c7c86, alpha: 0.5 },
  wallAlpha: 0.42,
} as const;
