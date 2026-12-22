import type { Vec2 } from '../../physics/types';
import { flashStrength } from '../light/LightField';
import { MORAY as M } from './morayConstants';

export interface SeenLight {
  kind: 'flash' | 'hero';
  x: number;
  y: number;
  /** How brightly the moray sees it. */
  power: number;
}

export interface HuntedLights {
  flashes: readonly { x: number; y: number; age: number }[];
  hero: Vec2;
  /** The hero is in a hide: their own light does not count (their flashes still do). */
  heroHidden: boolean;
  /** At full glow they outshine everything, hide or not. */
  heroGlows?: boolean;
}

/**
 * What the moray attacks: the brightest light it can reach. A fresh ink flash outshines the hero,
 * so a shot is bait; as it fades the hero wins again. The level's own lamps are not prey.
 * Null = nothing shines, the moray waits.
 */
export function brightestLight(lights: HuntedLights, reach: (p: Vec2) => boolean): SeenLight | null {
  let best: SeenLight | null = null;
  for (const f of lights.flashes) {
    const power = M.FLASH_POWER * flashStrength(f.age);
    if (power <= 0 || (best && power <= best.power) || !reach(f)) continue;
    best = { kind: 'flash', x: f.x, y: f.y, power };
  }
  const power = lights.heroGlows ? M.GLOW_POWER : lights.heroHidden ? 0 : M.HERO_POWER;
  if (power > (best?.power ?? 0) && reach(lights.hero)) {
    best = { kind: 'hero', x: lights.hero.x, y: lights.hero.y, power };
  }
  return best;
}
