import type { CycleTiming } from './CycleTimeline';

/**
 * Level 1 mechanics tuning (`implementation-plans/02-poziom1-laboratorium.md` §3).
 * Tuned in play.
 */
export const LAB_CONSTANTS = {
  // --- Bubble jets (§3.1) ---
  /** Along-axis acceleration; clearly above GRAVITY_WATER (420) so a jet really saves ink. */
  JET_STRENGTH: 1500,
  /** Gentle pull toward the jet axis (1/s²); a slingshot shot always wins. */
  JET_CENTERING: 6,
  JET_HALF_WIDTH: 42,
  /** Pulsed jet rhythm: rest → telegraph (big slow bubbles) → active (stream). */
  JET_PULSE: { rest: 1.4, telegraph: 0.7, active: 1.8, recover: 0 } satisfies CycleTiming,

  // --- Membranes (§3.2) ---
  MEMBRANE_SPEED: 950,

  // --- Net arm (§3.4) ---
  /** One standard rhythm for the whole level; pairs use offset = cycle / 2. */
  NET_TIMING: { rest: 1.5, telegraph: 0.75, active: 1.2, recover: 0.45 } satisfies CycleTiming,
  NET_REACH: 150,
  NET_HEAD_W: 14,
  NET_HEAD_H: 78,
  NET_SHAFT_H: 10,
  NET_HOUSING_W: 26,
  NET_HOUSING_H: 46,
  /** Time the head takes to shoot out at the start of the active phase. */
  NET_EXTEND_S: 0.16,
  /** The head becomes dangerous once it is this far out (fraction of the reach). */
  NET_DANGER_FRACTION: 0.15,
  SENSOR_RADIUS: 9,
  SENSOR_BLIND_S: 4,
  /** Group sensor lens: bigger than a net's own lens, easy to hit from the ledge beside it. */
  GROUP_SENSOR_RADIUS: 20,

  // --- Ink cloud left by each shot (§3.4) ---
  INK_CLOUD_RADIUS: 52,
  INK_CLOUD_LIFE_S: 1.1,
  /** Offset behind the launch point, against the shot direction. */
  INK_CLOUD_OFFSET: 14,

  // --- Live wires (§3.5) ---
  WIRE_TIMING: { rest: 1.6, telegraph: 0.8, active: 0.9, recover: 0 } satisfies CycleTiming,
  WIRE_RADIUS_SAFE: 4,
  /** Arc reach while discharging (hurt radius of the capsule). */
  WIRE_RADIUS_ARC: 11,

  // --- Side clamps (§3.6) ---
  CLAMP_TIMING: { rest: 1.4, telegraph: 0.8, active: 1.0, recover: 0.35 } satisfies CycleTiming,
  CLAMP_CLOSE_S: 0.22,
  CLAMP_FACE_W: 12,
  /** Minimum free gap in the middle of a closed clamp pair, in player radii. */
  CLAMP_MIN_GAP_RADII: 2.5,

  // --- Bulkhead chase (§3.8) ---
  CHASE_BASE_SPEED: 180, // F3, przestrojone w R1 po wydłużeniu szybu do 4000 px: płynny gracz ~380 px, celujący 0,4 s ~130 px przewagi
  CHASE_START_GAP: 240, // playtest 2026-12-24: gródź staje tuż pod graczem, żeby nikt jej nie przegapił
  /** The line rushes in from this far below its waiting place, at this speed (px, px/s). */
  CHASE_APPROACH_FROM: 600,
  CHASE_APPROACH_SPEED: 1100,
  /** From standing still to full speed (s): gives back the head start that the small gap takes. */
  CHASE_RAMP_S: 2,
  /** Beyond this gap the chase speeds up (rubber band). */
  CHASE_FAR_GAP: 620,
  CHASE_CATCHUP_PER_PX: 0.6,
  CHASE_MAX_SPEED: 420,
  /** Share of the difficulty hazard-speed multiplier applied to the chase (see chaseDifficultyFactor). */
  CHASE_DIFFICULTY_SHARE: 0.5,
  CHASE_HIT_SLOW_FACTOR: 0.45,
  CHASE_HIT_SLOW_S: 1.5,
  /** The proximity indicator shows below this gap. */
  CHASE_NEAR_GAP: 300,

  /** Knockback in no-downward zones keeps at least this much upward component. */
  KNOCKBACK_MIN_UP: 0.35,
} as const;
