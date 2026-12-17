import type { SpawnSpec } from './ParticleSim';

/**
 * Emitters as plain functions (plan 03, M1): each one turns an event into `SpawnSpec`s and hands
 * them to `spawn`. The spec object is reused, so a burst allocates nothing; `rand` is injectable
 * for the tests. Frames are indices of the `vfx` atlas (`VFX_FRAME`).
 */
export type Spawn = (spec: SpawnSpec) => void;
export type Rand = () => number;

const spec: Required<SpawnSpec> = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 1,
  frame: 0,
  scaleFrom: 1,
  scaleTo: 1,
  alpha: 1,
  drag: 0,
  rise: 0,
  wobble: 0,
  rotation: 0,
  spin: 0,
  tint: 0xffffff,
};

function reset(): Required<SpawnSpec> {
  spec.vx = 0;
  spec.vy = 0;
  spec.scaleFrom = 1;
  spec.scaleTo = 1;
  spec.alpha = 1;
  spec.drag = 0;
  spec.rise = 0;
  spec.wobble = 0;
  spec.rotation = 0;
  spec.spin = 0;
  spec.tint = 0xffffff;
  return spec;
}

const between = (rand: Rand, a: number, b: number) => a + (b - a) * rand();

export interface BubbleOptions {
  frame: number;
  /** Horizontal spread of the source (px). */
  spread?: number;
  /** Size multiplier. */
  size?: number;
  /** Initial velocity (e.g. along a contact normal). */
  vx?: number;
  vy?: number;
  tint?: number;
}

/** Rising bubbles: they wobble, slow down in the water and fade near the end. */
export function bubbles(spawn: Spawn, rand: Rand, x: number, y: number, count: number, o: BubbleOptions): void {
  const spread = o.spread ?? 6;
  const size = o.size ?? 1;
  for (let i = 0; i < count; i++) {
    const s = reset();
    s.x = x + (rand() - 0.5) * spread * 2;
    s.y = y + (rand() - 0.5) * spread;
    s.vx = (o.vx ?? 0) + (rand() - 0.5) * 30;
    s.vy = (o.vy ?? 0) - between(rand, 20, 50);
    s.life = between(rand, 1.1, 2.2);
    s.frame = o.frame;
    s.scaleFrom = size * between(rand, 0.35, 0.8);
    s.scaleTo = s.scaleFrom * 1.15;
    s.alpha = between(rand, 0.6, 0.95);
    s.drag = 1.6;
    s.rise = between(rand, 40, 70);
    s.wobble = between(rand, 12, 26);
    if (o.tint !== undefined) s.tint = o.tint;
    spawn(s);
  }
}

export interface CloudOptions {
  frame: number;
  tint: number;
  /** Direction the cloud is pushed (unit vector) and its speed. */
  dirX: number;
  dirY: number;
  speed: number;
  /** Puffs in the cloud. */
  count: number;
  /** Final size multiplier (clouds grow as they diffuse). */
  grow?: number;
  life?: number;
  alpha?: number;
}

/**
 * A diffusing cloud (ink, steam, dust): puffs leave in a cone, slow down hard in the water and
 * grow while they fade, so the cloud spreads instead of flying away.
 */
export function cloud(spawn: Spawn, rand: Rand, x: number, y: number, o: CloudOptions): void {
  for (let i = 0; i < o.count; i++) {
    const s = reset();
    const angle = Math.atan2(o.dirY, o.dirX) + (rand() - 0.5) * 1.1;
    const speed = o.speed * between(rand, 0.35, 1);
    s.x = x + (rand() - 0.5) * 8;
    s.y = y + (rand() - 0.5) * 8;
    s.vx = Math.cos(angle) * speed;
    s.vy = Math.sin(angle) * speed;
    s.life = (o.life ?? 1.6) * between(rand, 0.75, 1.2);
    s.frame = o.frame;
    s.scaleFrom = between(rand, 0.35, 0.6);
    s.scaleTo = s.scaleFrom * (o.grow ?? 2.4);
    s.alpha = (o.alpha ?? 0.75) * between(rand, 0.7, 1);
    s.drag = 3.2;
    s.rise = 6;
    s.wobble = 6;
    s.rotation = rand() * Math.PI * 2;
    s.spin = (rand() - 0.5) * 0.8;
    s.tint = o.tint;
    spawn(s);
  }
}

export interface SparkOptions {
  frame: number;
  tint?: number;
  speed?: number;
  life?: number;
}

/** Sparks flying out radially; rotated along their velocity, shrinking as they die. */
export function sparks(spawn: Spawn, rand: Rand, x: number, y: number, count: number, o: SparkOptions): void {
  const speed = o.speed ?? 220;
  for (let i = 0; i < count; i++) {
    const s = reset();
    const angle = rand() * Math.PI * 2;
    const v = speed * between(rand, 0.5, 1);
    s.x = x;
    s.y = y;
    s.vx = Math.cos(angle) * v;
    s.vy = Math.sin(angle) * v;
    s.rotation = angle;
    s.life = (o.life ?? 0.35) * between(rand, 0.7, 1.2);
    s.frame = o.frame;
    s.scaleFrom = between(rand, 0.7, 1.1);
    s.scaleTo = 0.2;
    s.drag = 5;
    if (o.tint !== undefined) s.tint = o.tint;
    spawn(s);
  }
}

/**
 * Continuous emission at a rate (particles per second) without drift: the fractional remainder is
 * carried to the next frame. A source that is off keeps no backlog.
 */
export class RateEmitter {
  private carry = 0;

  constructor(public rate: number) {}

  /** How many particles to spawn this frame. */
  public tick(dt: number, on = true): number {
    if (!on || this.rate <= 0) {
      this.carry = 0;
      return 0;
    }
    this.carry += this.rate * dt;
    const n = Math.floor(this.carry + 1e-9);
    this.carry -= n;
    // A frame hitch must not dump a wall of particles at once.
    return Math.min(n, Math.ceil(this.rate * 0.25));
  }
}
