/**
 * Where a ceiling lamp's light lands (plan 06, etap 4): a pool of light on the first surface under
 * the lamp and a grazing wash on the wall faces its cone reaches. Pure geometry, tested; the art
 * view `LabLighting` draws it.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LightPool {
  x: number;
  y: number;
  width: number;
  /** 1 right under the lamp, fading with the distance the light travels. */
  strength: number;
}

export interface WallWash {
  /** X of the lit wall face. */
  x: number;
  /** The wall lies on this side of its face. */
  side: 'left' | 'right';
  top: number;
  bottom: number;
  strength: number;
}

export interface LampLight {
  pool: LightPool | null;
  washes: WallWash[];
}

/** Half-width of the cone `d` px below the lamp (the cone widens linearly to `half` at `length`). */
export function coneHalfAt(d: number, half: number, length: number): number {
  return (half * Math.max(0, d)) / length;
}

/**
 * Scattered light reaches wider than the drawn cone: wall faces within this multiple of the cone's
 * half-width still get a (fainter) wash.
 */
export const SCATTER = 1.6;

/** Light of a lamp at (x, y) shining down with a cone of `half` × `length`, over `solids`. */
export function lampLight(x: number, y: number, solids: readonly Box[], half: number, length: number): LampLight {
  // The pool: the nearest top surface under the lamp that the cone reaches.
  let pool: LightPool | null = null;
  for (const s of solids) {
    const d = s.y - y;
    if (d < 4 || d > length) continue;
    const hw = coneHalfAt(d, half, length);
    const left = Math.max(s.x, x - hw);
    const right = Math.min(s.x + s.w, x + hw);
    if (right - left < 4) continue;
    if (pool && s.y >= pool.y) continue;
    pool = { x: (left + right) / 2, y: s.y, width: right - left, strength: 1 - 0.6 * (d / length) };
  }
  const floor = pool ? pool.y : y + length;

  // Washes: wall faces beside the lamp that the widening cone touches before the floor.
  const washes: WallWash[] = [];
  for (const s of solids) {
    if (s.h < s.w) continue;
    const faces: { fx: number; side: 'left' | 'right' }[] = [];
    if (s.x + s.w <= x) faces.push({ fx: s.x + s.w, side: 'left' });
    if (s.x >= x) faces.push({ fx: s.x, side: 'right' });
    for (const { fx, side } of faces) {
      const reach = (Math.abs(x - fx) / (half * SCATTER)) * length;
      const top = Math.max(y + reach, s.y);
      const bottom = Math.min(floor, s.y + s.h, y + length);
      if (bottom - top < 12) continue;
      // Fainter the further the face is from the lamp and the lower the light lands.
      const near = 1 - Math.min(1, Math.abs(x - fx) / (half * SCATTER));
      washes.push({ x: fx, side, top, bottom, strength: (0.45 + 0.55 * near) * (1 - 0.5 * ((top - y) / length)) });
    }
  }
  return { pool, washes };
}
