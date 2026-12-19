import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';

/** A static light of the level (a wreck lamp, a crystal, an ember, a glowing barnacle). */
export interface LightDef {
  x: number;
  y: number;
  r: number;
  /** 0..1 brightness (default 1). */
  strength?: number;
  /** A tired lamp that dips for a moment every few seconds. */
  blink?: boolean;
}

/** Darkness at a height: `opacity` is how much of the water is hidden (0 = clear, 1 = black). */
export interface DarknessStop {
  y: number;
  opacity: number;
}

/** One light handed to the darkness view. */
export interface LightSource {
  x: number;
  y: number;
  r: number;
  /** 0..1. */
  a: number;
}

/**
 * Darkness (ordered bottom → top, like depth stops), interpolated between stops and clamped at
 * both ends.
 */
export function darknessAt(stops: readonly DarknessStop[], y: number): number {
  if (stops.length === 0) return 0;
  if (y >= stops[0].y) return stops[0].opacity;
  for (let i = 1; i < stops.length; i++) {
    const lo = stops[i - 1];
    const hi = stops[i];
    if (y >= hi.y) {
      const u = (lo.y - y) / (lo.y - hi.y);
      return lo.opacity + (hi.opacity - lo.opacity) * u;
    }
  }
  return stops[stops.length - 1].opacity;
}

/** The hero's own light: full size above 35 % ink, shrinking to the minimum at 0 %; it never goes out. */
export function auraRadius(ink01: number): number {
  const k = Math.max(0, Math.min(1, ink01 / T.AURA_LOW_INK));
  return T.AURA_MIN + (T.AURA_MAX - T.AURA_MIN) * k;
}

/** Radius of an ink flash `age` seconds old: it swells in 0.15 s and then dims for the rest of its life. */
export function flashRadius(age: number): number {
  if (age < 0 || age >= T.INK_FLASH_S) return 0;
  const grow = Math.min(1, age / T.INK_FLASH_GROW_S);
  return T.INK_FLASH_RADIUS * (1 - Math.pow(1 - grow, 2));
}

/** Brightness of a flash: full, then fading out over its life. */
export function flashStrength(age: number): number {
  return Math.max(0, 1 - age / T.INK_FLASH_S);
}

/** Blinking lamp brightness at time `t` (a dip of ~0.12 s every ~4 s, offset per lamp). */
export function blinkLevel(t: number, seed: number): number {
  const period = 3.4 + (seed % 5) * 0.4;
  const phase = (t + seed * 1.7) % period;
  return phase < 0.12 ? 0.25 : 1;
}
