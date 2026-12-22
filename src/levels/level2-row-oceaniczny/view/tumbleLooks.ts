/**
 * Pure motion of the loose things in the roll-over and the righting of the wreck (plan 11 D): they
 * are let go, drop the old way, and then the new way down takes them. No PixiJS: tested;
 * `TumbleView` draws it.
 */
export type TumbleWay = 'over' | 'upright';

/** Length of one tumble (s); the pieces fade over its last part. */
export const TUMBLE_S = 2.6;
const FADE_S = 0.7;
/** When the pull swings from the old way down to the new one (s from the start): with the gravity. */
export const SWING_S = { over: 0.8, upright: 0.3 } as const;
const PULL = 620;

/** Offset from where a piece started, `t` seconds after it was let go. +X = the lying floor. */
export function tumbleOffset(way: TumbleWay, t: number): { x: number; y: number } {
  const age = Math.max(0, t);
  const swing = SWING_S[way];
  const before = Math.min(age, swing);
  const after = Math.max(0, age - swing);
  // Distance under the first pull (it keeps its speed when the pull swings), then under the second.
  const first = 0.5 * PULL * before * before + PULL * before * after * 0.25;
  const second = 0.5 * PULL * after * after;
  // Rolling over: down the map first, then to the side. Righting: to the side first, then down.
  return way === 'over' ? { x: second, y: first } : { x: first, y: second };
}

export function tumbleAlpha(t: number): number {
  if (t < 0 || t >= TUMBLE_S) return 0;
  return Math.min(1, t / 0.15, (TUMBLE_S - t) / FADE_S);
}
