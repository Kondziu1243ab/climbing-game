import { HERO_FX } from '../art/palette';
import type { OctopusTrail } from '../game/entities/skins';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { bubbles, type Rand, type Spawn } from './emitters';
import type { SpawnSpec } from './ParticleSim';
import { VFX_FRAME } from './vfxAtlas';

/** Slower than this (px/s) the hero leaves nothing behind. */
const TRAIL_FROM = 140;

/** Particles per second at a speed: none when drifting, the full rate at full speed; half with reduced motion. */
export function trailRate(style: OctopusTrail, speed: number, reducedMotion: boolean): number {
  if (speed <= TRAIL_FROM) return 0;
  const k = Math.min(1, (speed - TRAIL_FROM) / (C.MAX_SPEED * 0.6 - TRAIL_FROM));
  return style.rate * (0.35 + 0.65 * k) * (reducedMotion ? 0.5 : 1);
}

const mote: SpawnSpec = { x: 0, y: 0, life: 1, frame: VFX_FRAME.mote };
const smoke: SpawnSpec = { x: 0, y: 0, life: 1, frame: VFX_FRAME.soft };

/**
 * The trail of a skin: `count` pieces just behind a body at (x, y) moving at (vx, vy). Bubbles and
 * smoke go to `normal`, what glows to `glow`. Decoration only: small, short-lived and behind the hero.
 */
export function heroTrail(normal: Spawn, glow: Spawn, rand: Rand, style: OctopusTrail, x: number, y: number, vx: number, vy: number, count: number): void {
  const speed = Math.hypot(vx, vy) || 1;
  const bx = x - (vx / speed) * C.PLAYER_PHYSICS_R;
  const by = y - (vy / speed) * C.PLAYER_PHYSICS_R;
  for (let i = 0; i < count; i++) {
    const tint = style.tints[Math.floor(rand() * style.tints.length) % style.tints.length];
    if (style.kind === 'bubbles') {
      bubbles(normal, rand, bx, by, 1, { frame: VFX_FRAME.bubble, size: style.size, spread: 7, tint });
      continue;
    }
    mote.x = bx + (rand() - 0.5) * 18;
    mote.y = by + (rand() - 0.5) * 18;
    mote.vx = vx * 0.08 + (rand() - 0.5) * 24;
    mote.vy = vy * 0.08 + (rand() - 0.5) * 24;
    mote.life = 0.7 + 0.7 * rand();
    mote.scaleFrom = style.size * (1.3 + 1.1 * rand());
    mote.scaleTo = 0.3;
    mote.drag = 2;
    mote.rise = style.kind === 'embers' ? 30 : -8;
    mote.wobble = 10;
    mote.tint = tint;
    glow(mote);
    if (style.kind === 'embers' && rand() < 0.6) {
      smoke.x = bx;
      smoke.y = by;
      smoke.life = 0.7 + 0.4 * rand();
      smoke.scaleFrom = 0.35 * style.size;
      smoke.scaleTo = 1.1 * style.size;
      smoke.alpha = 0.45;
      smoke.drag = 3;
      smoke.tint = HERO_FX.ink;
      normal(smoke);
    }
  }
}
