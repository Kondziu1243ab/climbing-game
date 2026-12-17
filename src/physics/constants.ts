/**
 * Core underwater physics tuning constants.
 * Values aligned with `designs/physics-main-mechanics.md` (Section 9).
 */
export const PHYSICS_CONSTANTS = {
  WORLD_WIDTH: 450,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,

  GRAVITY_WATER: 420,
  DRAG_X: 1.8,
  DRAG_Y: 1.4,
  MAX_SPEED: 1250,

  MIN_IMPULSE: 380,
  MAX_IMPULSE: 940,
  MIN_DRAG_PX: 14,
  MAX_DRAG_FACTOR: 0.35,

  AIM_TIME_SCALE: 0.28,
  MAX_AIM_SLOWMO_S: 1.2,
  REATTACH_COOLDOWN_S: 0.14,

  INK_MAX: 100,
  /** Stranded (no ink, almost still, not attached) for this long -> a one-shot ink reserve. */
  STRANDED_RESERVE_DELAY_S: 1,
  STRANDED_SPEED: 60,
  INK_COST_MIN: 22,
  INK_COST_MAX: 34,
  SHRIMP_INK_RESTORE: 45,

  PLAYER_PHYSICS_R: 16,
  PLAYER_HURTBOX_R: 11,
  PLAYER_PICKUP_R: 24,
  PLAYER_MAX_HP: 3,
  INVULNERABILITY_S: 1.2,

  // --- Values from the spec text (outside the §9 table) ---
  /** §3: loss of control after a hit. */
  HITSTUN_S: 0.22,
  /** §8.1: short simulation freeze on a hit. */
  HITSTOP_S: 0.045,
  /** §7.2: bounciness of NON_STICKY surfaces. */
  NON_STICKY_RESTITUTION: 0.55,
  /** §3: ink refill time after attaching to a SAFE_STICKY surface. */
  ATTACH_INK_REFILL_S: 0.15,
  /** §5.3: minimum launch angle from the wall plane while ATTACHED. */
  MIN_LAUNCH_ANGLE_FROM_WALL_DEG: 10,
  /** §5.2: exponent of the power curve. */
  POWER_CURVE_EXPONENT: 0.85,
  /** §5.3: number of trajectory preview dots and how far ahead they look. */
  TRAJECTORY_DOTS: 9,
  TRAJECTORY_TIME_S: 0.45,
  /** §8.2: player kept at ~70% of the screen height, aim look-ahead 40–60 px. */
  CAMERA_PLAYER_SCREEN_Y: 0.7,
  AIM_LOOK_AHEAD_PX: 50,

  // --- Proposals (not in the spec) — to be tuned ---
  /** Knockback speed after taking damage. */
  KNOCKBACK_SPEED: 420,
  /** Default speed given by a BOUNCE_PAD (overridable per collider). */
  BOUNCE_PAD_SPEED: 900,
  /** Impacts slower than this on NON_STICKY surfaces do not bounce (kills resting jitter). */
  MIN_BOUNCE_SPEED: 40,
  /** How fast the world time scale eases toward its target (1/s). */
  TIME_SCALE_EASE: 14,
  /** Max collision resolution passes per sub-step (inner corners). */
  COLLISION_ITERATIONS: 3,
  /** A bounce pad ignores repeat contacts this long after a bounce (no double bounce). */
  PAD_REBOUNCE_COOLDOWN_S: 0.12,
  /** A moving solid overlapping an attached player deeper than this pushes it off the wall. */
  ATTACHED_OVERLAP_TOLERANCE: 0.75,
} as const;
