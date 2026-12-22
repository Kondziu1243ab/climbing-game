/** The helpful creatures of the Living Garden and the Currents (plan 13 §3.3–3.7). */
export const REEF = {
  // --- Pufferfish ---
  PUFF_CALM_R: 14,
  PUFF_R: 38,
  PUFF_SPEED: 900,
  /** The hero this near, or an ink flash this near, startles it. */
  PUFF_HERO_R: 85,
  PUFF_FLASH_R: 140,
  PUFF_GROW_S: 0.25,
  PUFF_HOLD_S: 3,
  PUFF_WARN_S: 0.6,
  PUFF_SHRINK_S: 0.4,
  /** The one that corks a passage: puffed until left without a flash this long, then small for a while. */
  CORK_HOLD_S: 2,
  CORK_OPEN_S: 3.5,

  // --- Clam catapult ---
  CLAM_W: 64,
  CLAM_H: 14,
  CLAM_CHARGE_S: 0.75,
  CLAM_SPEED: 1200,
  CLAM_SHUT_S: 1.2,
  CLAM_NO_HOLD_S: 0.15,

  // --- Turtle and manta ---
  TURTLE: { w: 76, h: 18, speed: 95 },
  MANTA: { w: 100, h: 14, speed: 130 },
  /** After a hop off its back it swims on this long, so the hero can jump an urchin and come down on it. */
  TURTLE_GLIDE_S: 1.4,
  /** A turtle without its rider waits this long, then swims back for them. */
  TURTLE_WAIT_S: 3,
  TURTLE_FETCH_SPEED: 160,

  // --- Bubble water: gravity upward (twice the water's gravity, the other way) ---
  BUBBLE_FORCE: -840,
} as const;

/** Difficulty of the creatures: 0 easy, 1 normal, 2 hard. */
export function puffHoldS(rank: number): number {
  return rank <= 0 ? 4 : rank >= 2 ? 2.4 : REEF.PUFF_HOLD_S;
}
