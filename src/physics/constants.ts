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
  INK_COST_MIN: 22,
  INK_COST_MAX: 34,
  SHRIMP_INK_RESTORE: 45,

  PLAYER_PHYSICS_R: 16,
  PLAYER_HURTBOX_R: 11,
  PLAYER_PICKUP_R: 24,
  PLAYER_MAX_HP: 3,
  INVULNERABILITY_S: 1.2,
} as const;
