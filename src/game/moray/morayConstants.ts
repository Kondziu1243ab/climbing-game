/**
 * The moray of Level 3 (plan 13 §3.1). Starting values — tuned in the reef polygon.
 * Times are for Normal; `morayTuning` scales them with the difficulty.
 */
export const MORAY = {
  // --- What it sees ---
  /** An ink flash outshines the hero (× its fading strength). */
  FLASH_POWER: 3,
  HERO_POWER: 1,
  /** At full glow the hero outshines even a fresh flash. */
  GLOW_POWER: 4,
  /** The hero's own light while hidden (share of its radius), so the player sees the hide works. */
  HIDDEN_AURA: 0.35,
  /** Seconds for the light to dim or come back. */
  HIDDEN_FADE_S: 0.25,

  // --- Glowing while standing still (the full time is in `morayTuning`) ---
  /** Moving on by this much puts the glow out. */
  GLOW_ANCHOR_R: 90,
  /** Share of the time without any effect. */
  GLOW_CALM_SHARE: 0.46,
  GLOW_FADE_S: 0.2,
  GLOW_HIDDEN_RATE: 1 / 3,
  /** The hero's light at full glow (× its normal radius). */
  GLOW_AURA: 1.5,

  // --- Burrows: one brain for all of them ---
  /** Pauses between attacks, taken in turn (never random: the same in every run). */
  PROWL_S: [1.2, 1.65, 1.35, 1.5],
  TELEGRAPH_S: 0.85,
  STRIKE_S: 0.2,
  HOLD_S: 0.4,
  RETREAT_S: 0.6,
  /** A burrow reaches lights at most this far above or below it. */
  BURROW_REACH_Y: 260,

  // --- The chase ---
  CHASE_SPEED: 128,
  /** Left behind by more than `CHASE_FAR` it takes a short cut. */
  CHASE_CATCH_UP: 260,
  CHASE_FAR: 420,
  /** It never comes closer below the hero than this. */
  CHASE_NEAR: 140,
  CHASE_REACH_Y: 420,
  /** It strikes from a burrow this far ahead of it already. */
  CHASE_AT_BURROW: 30,
  CHASE_PAUSE_NEAR: 0.6,
  CHASE_PAUSE_FAR: 1.2,
  /** A bite in the chase throws the hero up the canyon. */
  CHASE_TOSS: 620,

  // --- What it breaks ---
  /** A ledge in the way of the jaws cracks this long before it falls. */
  BITE_FUSE_S: 0.25,
  /** Ledges of the arena down at once, at most. */
  BITE_MAX_DOWN: 2,
  /** The holds of the arena go with its roof this long after the last crack. */
  ROOF_FALL_FUSE_S: 0.9,

  // --- The free moray ---
  CIRCLE_S: 1.4,
  /** A flash in sight: it hurries, so the bait does not fade before it comes. */
  CIRCLE_BAIT_S: 0.4,
  /** It may circle this much longer while it looks for a clear line of attack. */
  CIRCLE_EXTRA_S: 1.6,
  CIRCLE_R: 230,
  CIRCLE_SPEED: 220,
  /** It never starts an attack from nearer than this (the line must have time to be read). */
  MIN_ATTACK_DIST: 150,
  AIM_S: 0.75,
  /** Warning of the second attack of a series. */
  AIM_AGAIN_S: 0.6,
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
  /** An ink flash this near the glowing crack draws the lunge right into it. */
  CRACK_R: 110,
  STUN_S: 1.6,
  /** Before the last phase: time for the bubbles to come. */
  STUN_TURN_S: 2.4,
  /** The bubbles show this long before they carry. */
  BUBBLES_WARN_S: 1.2,

  // --- The roar ---
  ROAR_WARN_S: 0.8,
  ROAR_SPEED: 480,
  ROAR_WIDTH: 40,
  ROAR_REACH: 700,
  ROAR_PUSH: 260,
  ROAR_NO_HOLD_S: 0.25,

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
  /** Seconds of staying in one place until the hero glows fully. */
  glowS: number;
  /** Scales the speed of the chase. */
  chase: number;
  /** Phase of the arena (0..2) from which it attacks twice in a row. */
  secondStrikeFrom: number;
  /** The jaws of the free moray and of the chase end the attempt at once instead of costing a heart. */
  lethal: boolean;
}

/** Difficulty rank: 0 easy, 1 normal, 2 hard. */
export function morayTuning(rank: number): MorayTuning {
  if (rank <= 0) return { warning: 1.3, pause: 1.3, glowS: 3.6, chase: 0.8, secondStrikeFrom: 2, lethal: false };
  if (rank >= 2) return { warning: 0.85, pause: 0.8, glowS: 2.1, chase: 1.15, secondStrikeFrom: 1, lethal: true };
  return { warning: 1, pause: 1, glowS: 2.6, chase: 1, secondStrikeFrom: 1, lethal: false };
}

/** Length of a warning after the difficulty scale, never below the fair minimum. */
export function warningS(base: number, scale: number): number {
  return Math.max(MORAY.MIN_WARNING_S, base * scale);
}
