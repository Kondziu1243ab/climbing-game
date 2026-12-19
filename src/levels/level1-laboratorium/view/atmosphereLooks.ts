/**
 * Pure placement of the water atmosphere (plan 06, etap 4): drifting "marine snow".
 * Kept free of PixiJS so it is tested; `LabParallaxView` draws it.
 */

/** Depth planes of the marine snow: parallax factor, opacity and size. */
export const SNOW_PLANES = [
  { factor: 0.35, alpha: 0.35, scale: 0.7, fall: 6 },
  { factor: 0.7, alpha: 0.6, scale: 1.1, fall: 11 },
] as const;

/** `v` wrapped into `[0, size)`. */
export function wrap(v: number, size: number): number {
  return ((v % size) + size) % size;
}

/**
 * Screen-relative Y of a fleck (0 at the top of the band): its seeded place, moved by the camera
 * at its plane's parallax factor and sinking slowly, wrapped to the band so flecks never run out.
 */
export function snowY(seed: number, bandHeight: number, cameraY: number, factor: number, t: number, fall: number): number {
  return wrap(seed * bandHeight - cameraY * factor + t * fall, bandHeight);
}

/** A fixed pseudo-random number in [0, 1) for fleck `i` (same look on every run). */
export function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}
