import type { CycleTiming } from './CycleTimeline';

/**
 * Level 2 (Ocean Trench) tuning (`designs/level2-row-oceaniczny/`, plan 07 §3).
 * Starting values — tuned in the Level 2 polygon and by the pacing bot.
 */
export const TRENCH_CONSTANTS = {
  // --- Ink flash and stun (opis-eventow-mechanik §2.1) ---
  // Plan 09 §1: the flash is the main way to look around in the real darkness.
  INK_FLASH_RADIUS: 220,
  INK_FLASH_GROW_S: 0.15,
  INK_FLASH_S: 2.5,
  /** After the flash: edges it lit keep a faint glow this long (the hero remembers the layout). */
  FLASH_MEMORY_S: 4.5,
  INK_STUN_RADIUS: 110,
  INK_STUN_S: 1.5,
  /** The hero's own light: full size, and the size at 0 % ink (it never goes out). */
  AURA_MAX: 110,
  AURA_MIN: 60,
  /** The aura starts to shrink below this share of the ink tank. */
  AURA_LOW_INK: 0.35,

  // --- Jellyfish (opis-przeciwnikow §2) ---
  JELLY_HURT_R: 22,
  JELLY_LIGHT_R: 125,
  JELLY_SLOW_MULT: 0.65,
  JELLY_SLOW_S: 1.0,
  /** Ink stun on a jellyfish: its motion runs at this share of speed. */
  JELLY_STUN_MOTION: 0.5,

  // --- Anglerfish (§3) ---
  ANGLER_DETECT_R: 135,
  ANGLER_DETECT_FRONT_R: 160,
  ANGLER_TELEGRAPH_S: 0.7,
  ANGLER_DASH_S: 0.35,
  ANGLER_DASH_LEN: 155,
  ANGLER_RECOVER_S: 1.4,
  ANGLER_RETURN_S: 1.2,
  ANGLER_HURT_R: 20,
  ANGLER_LURE_R: 40,

  // --- Falling rocks and scrap (§4) ---
  ROCK_TIMING: { rest: 2.6, telegraph: 0.8, active: 1, recover: 0 } satisfies CycleTiming,
  ROCK_SPEED: 520,
  ROCK_HURT_R: 15,

  // --- Hydrothermal vents (§5): bubble jets with these values ---
  VENT_STRENGTH: 1500,
  VENT_HALF_WIDTH: 34,
  VENT_CENTERING: 2,
  VENT_PULSE: { rest: 1.5, telegraph: 0.7, active: 1.8, recover: 0 } satisfies CycleTiming,

  // --- Bounce pads (sponges, buoys) ---
  SPONGE_SPEED: 780,

  // --- Wreck of the ABYSS convoy (plan 08, Section 1) ---
  /** Hook on a crane chain: the hero rides its swing; a shot keeps this share of the hook's speed. */
  HOOK_R: 13,
  HOOK_CARRY: 0.9,
  /** Hatch valve wheel: seconds of holding on to turn it fully (the hatch above opens). */
  VALVE_R: 17,
  VALVE_HOLD_S: 0.7,
  /** Giant isopods: crawl along walls and ceilings, curl up in an ink flash. */
  ISOPOD_R: 15,
  ISOPOD_CURLED_R: 13,
  ISOPOD_SPEED: 38,
  /** An ink flash this close makes a crawling isopod turn and hurry away from the light. */
  ISOPOD_SCARE_R: 160,
  ISOPOD_FLEE_S: 1.6,
  ISOPOD_FLEE_MULT: 2.2,
  /** Landing on its back (approach speed into it above this) stuns it: curled, no damage. */
  ISOPOD_STOMP_SPEED: 140,
  ISOPOD_STOMP_BOUNCE: 260,
  ISOPOD_CURL_S: 3,
  /** The last part of the curl: it twitches before it unrolls (telegraph). */
  ISOPOD_WAKE_S: 0.55,
  /** A curled isopod hit hard enough rolls off (impact speed px/s), is pushed for a moment, then falls (max speed). */
  ISOPOD_KICK_SPEED: 110,
  ISOPOD_ROLL_SPEED: 90,
  ISOPOD_ROLL_GRACE_S: 0.25,
  ISOPOD_ROLL_MAX: 520,

  /** Lanternfish school scared by a flash: seconds it stays dark. */
  SCHOOL_DARK_S: 6,

  // --- Moray chase (§6) ---
  MORAY_BASE_SPEED: 165,
  MORAY_MAX_SPEED: 330,
  MORAY_START_GAP: 450,
  MORAY_FAR_GAP: 680,
  MORAY_CATCHUP_PER_PX: 0.4,
  MORAY_MERCY_GAP: 180,
  MORAY_MERCY_FACTOR: 0.76,
  MORAY_MERCY_S: 2.0,
  MORAY_LUNGE: { telegraph: 0.8, active: 0.3, reach: 110, cooldown: 4.5, minGap: 180, maxGap: 260 },
} as const;
