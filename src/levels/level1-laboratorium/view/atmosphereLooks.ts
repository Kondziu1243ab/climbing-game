/**
 * Pure placement of the water atmosphere (plan 06, etap 4): light shafts from above, a deep glow
 * and drifting "marine snow". Kept free of PixiJS so it is tested; `LabParallaxView` draws it.
 */

export interface RayLook {
  /** X of the top of the shaft (world px). */
  x: number;
  /** Radians; the shafts lean like light falling from the upper left. */
  rotation: number;
  /** Width multiplier of the ray texture. */
  widthScale: number;
  alpha: number;
}

/** Where the shafts stand across the channel (fraction of its width) and how wide each is. */
export const RAYS = [
  { u: 0.14, width: 2.2, alpha: 0.75 },
  { u: 0.4, width: 1.4, alpha: 0.55 },
  { u: 0.62, width: 2.6, alpha: 0.8 },
  { u: 0.88, width: 1.6, alpha: 0.5 },
] as const;

export const RAY_LEAN = -0.16;

/** A shaft at time `t`: slow sway and a breathing brightness, each shaft on its own phase. */
export function rayLook(index: number, worldWidth: number, t: number, still = false): RayLook {
  const r = RAYS[index % RAYS.length];
  const phase = index * 1.7;
  const sway = still ? 0 : Math.sin(t * 0.13 + phase) * 0.05;
  const breath = still ? 1 : 0.6 + 0.4 * Math.sin(t * 0.35 + phase * 1.3);
  return { x: r.u * worldWidth, rotation: RAY_LEAN + sway, widthScale: r.width, alpha: r.alpha * breath };
}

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
