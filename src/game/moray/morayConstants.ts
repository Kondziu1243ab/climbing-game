/**
 * The moray of Level 3 (plan 13 §3.1). Starting values — tuned in the reef polygon.
 * Times are for Normal; `morayTuning` scales them with the difficulty.
 */
export const MORAY = {
  // --- What it sees ---
  /** An ink flash outshines the hero (× its fading strength). */
  FLASH_POWER: 3,
  HERO_POWER: 1,
  /** The hero's own light while hidden (share of its radius), so the player sees the hide works. */
  HIDDEN_AURA: 0.35,
  /** Seconds for the light to dim or come back. */
  HIDDEN_FADE_S: 0.25,

  // --- Burrows: one brain for all of them ---
  /** Pauses between attacks, taken in turn (never random: the same in every run). */
  PROWL_S: [1.6, 2.2, 1.8, 2.0],
  TELEGRAPH_S: 0.85,
  STRIKE_S: 0.2,
  HOLD_S: 0.4,
  RETREAT_S: 0.6,
  /** A burrow reaches lights at most this far above or below it. */
  BURROW_REACH_Y: 260,

  // --- The free moray ---
  CIRCLE_S: 1.4,
  /** It may circle this much longer while it looks for a clear line of attack. */
  CIRCLE_EXTRA_S: 1.6,
  CIRCLE_R: 230,
  CIRCLE_SPEED: 220,
  /** It never starts an attack from nearer than this (the line must have time to be read). */
  MIN_ATTACK_DIST: 150,
  AIM_S: 0.75,
  LUNGE_SPEED: 900,
  LUNGE_MAX_S: 0.65,
  /** How far past its target a lunge goes. */
  LUNGE_PAST: 120,
  RECOVER_S: 1.1,
  RECOVER_SPEED: 110,
  /** Nothing to see for this long: back to the middle of its water. */
  LOST_S: 3,
  /** Hiding this long: it noses closer (never a blind attack). */
  SNIFF_S: 6,
  SNIFF_R: 150,
  LEAVE_SPEED: 420,

  // --- The cracked roof ---
  /** A light this near a crack draws the lunge right into it. */
  CRACK_R: 110,
  STUN_S: 1.6,
  /** Each broken crack makes it angrier. */
  RAGE_CIRCLE: 0.85,
  RAGE_AIM: 0.9,

  /** Radius of the head: the jaws' hitbox, and how far the head keeps from walls. */
  HEAD_R: 18,
  /** The head keeps this far from sunlight, so the jaws never reach a hero inside it. */
  SUN_MARGIN: 30,
  /** No warning is ever shorter than this. */
  MIN_WARNING_S: 0.6,
} as const;

export interface MorayTuning {
  /** Scales warnings (telegraph, aim); the floor `MIN_WARNING_S` always holds. */
  warning: number;
  /** Scales the pauses between attacks (prowl, circle, recover). */
  pause: number;
  /** The free moray's jaws end the attempt at once instead of costing a heart. */
  lethal: boolean;
}

/** Difficulty rank: 0 easy, 1 normal, 2 hard. */
export function morayTuning(rank: number): MorayTuning {
  if (rank <= 0) return { warning: 1.3, pause: 1.3, lethal: false };
  if (rank >= 2) return { warning: 0.85, pause: 0.8, lethal: true };
  return { warning: 1, pause: 1, lethal: false };
}

/** Length of a warning after the difficulty scale, never below the fair minimum. */
export function warningS(base: number, scale: number): number {
  return Math.max(MORAY.MIN_WARNING_S, base * scale);
}
