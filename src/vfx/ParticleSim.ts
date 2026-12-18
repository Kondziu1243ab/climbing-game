/**
 * Particle simulation as pure data (plan 03, M1): fixed-size typed arrays, no objects per particle,
 * nothing allocated after construction. `ParticlePool` copies the state into Pixi `Particle`s;
 * the tests drive this class alone.
 *
 * Every particle: position, velocity, drag, buoyancy (upward acceleration), wobble, life, scale and
 * alpha curves (start → end), rotation and spin, a frame index (texture of the atlas) and a tint.
 */
export interface SpawnSpec {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  /** Seconds. */
  life: number;
  frame: number;
  scaleFrom?: number;
  scaleTo?: number;
  alpha?: number;
  /** Velocity damping per second (e.g. 2 = quickly slowed by the water). */
  drag?: number;
  /** Upward acceleration (px/s², bubbles). */
  rise?: number;
  /** Sideways wobble amplitude (px/s). */
  wobble?: number;
  rotation?: number;
  spin?: number;
  tint?: number;
}

export class ParticleSim {
  public readonly capacity: number;
  /** Particles alive (≤ `limit`). */
  public alive = 0;
  /** Current budget (quality preset); never above `capacity`. */
  public limit: number;

  public readonly x: Float32Array;
  public readonly y: Float32Array;
  public readonly vx: Float32Array;
  public readonly vy: Float32Array;
  public readonly age: Float32Array;
  public readonly life: Float32Array;
  public readonly scaleFrom: Float32Array;
  public readonly scaleTo: Float32Array;
  public readonly alpha0: Float32Array;
  public readonly drag: Float32Array;
  public readonly rise: Float32Array;
  public readonly wobble: Float32Array;
  public readonly phase: Float32Array;
  public readonly rotation: Float32Array;
  public readonly spin: Float32Array;
  public readonly frame: Uint8Array;
  public readonly tint: Uint32Array;
  /** Output of `step`: current scale and alpha (0 = dead / hidden). */
  public readonly scale: Float32Array;
  public readonly alpha: Float32Array;
  /** Next slot to reuse when everything is alive (round robin over the oldest). */
  private cursor = 0;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.limit = capacity;
    const f = () => new Float32Array(capacity);
    this.x = f();
    this.y = f();
    this.vx = f();
    this.vy = f();
    this.age = f();
    this.life = f();
    this.scaleFrom = f();
    this.scaleTo = f();
    this.alpha0 = f();
    this.drag = f();
    this.rise = f();
    this.wobble = f();
    this.phase = f();
    this.rotation = f();
    this.spin = f();
    this.scale = f();
    this.alpha = f();
    this.frame = new Uint8Array(capacity);
    this.tint = new Uint32Array(capacity);
  }

  /** Sets the budget (quality); particles above it are dropped at once. */
  public setLimit(limit: number): void {
    this.limit = Math.max(0, Math.min(this.capacity, Math.floor(limit)));
    for (let i = this.limit; i < this.capacity; i++) this.kill(i);
    this.recount();
  }

  /** Spawns one particle; when the budget is full, the oldest-progressed one is replaced. */
  public spawn(s: SpawnSpec): number {
    let i = -1;
    for (let k = 0; k < this.limit; k++) {
      if (this.life[k] <= 0) {
        i = k;
        break;
      }
    }
    if (i < 0) {
      if (this.limit === 0) return -1;
      // Full: take the one closest to its end, scanning from a moving cursor (cheap and fair).
      let best = this.cursor % this.limit;
      let bestK = -1;
      for (let n = 0; n < this.limit; n++) {
        const k = (this.cursor + n) % this.limit;
        const p = this.age[k] / this.life[k];
        if (p > bestK) {
          bestK = p;
          best = k;
        }
      }
      i = best;
      this.cursor = (best + 1) % this.limit;
    } else {
      this.alive++;
    }
    this.x[i] = s.x;
    this.y[i] = s.y;
    this.vx[i] = s.vx ?? 0;
    this.vy[i] = s.vy ?? 0;
    this.age[i] = 0;
    this.life[i] = Math.max(0.01, s.life);
    this.scaleFrom[i] = s.scaleFrom ?? 1;
    this.scaleTo[i] = s.scaleTo ?? s.scaleFrom ?? 1;
    this.alpha0[i] = s.alpha ?? 1;
    this.drag[i] = s.drag ?? 0;
    this.rise[i] = s.rise ?? 0;
    this.wobble[i] = s.wobble ?? 0;
    this.phase[i] = (i * 2.399) % (Math.PI * 2);
    this.rotation[i] = s.rotation ?? 0;
    this.spin[i] = s.spin ?? 0;
    this.frame[i] = s.frame;
    this.tint[i] = s.tint ?? 0xffffff;
    this.scale[i] = this.scaleFrom[i];
    this.alpha[i] = 0;
    return i;
  }

  public step(dt: number): void {
    if (dt <= 0) return;
    let alive = 0;
    for (let i = 0; i < this.limit; i++) {
      if (this.life[i] <= 0) continue;
      const age = this.age[i] + dt;
      const k = age / this.life[i];
      if (k >= 1) {
        this.kill(i);
        continue;
      }
      alive++;
      this.age[i] = age;
      const damp = Math.exp(-this.drag[i] * dt);
      this.vx[i] *= damp;
      this.vy[i] = this.vy[i] * damp - this.rise[i] * dt;
      this.phase[i] += dt * 7;
      this.x[i] += (this.vx[i] + Math.sin(this.phase[i]) * this.wobble[i]) * dt;
      this.y[i] += this.vy[i] * dt;
      this.rotation[i] += this.spin[i] * dt;
      const ease = 1 - (1 - k) * (1 - k);
      this.scale[i] = this.scaleFrom[i] + (this.scaleTo[i] - this.scaleFrom[i]) * ease;
      // Quick fade-in, slow fade-out.
      this.alpha[i] = this.alpha0[i] * Math.min(1, k * 8) * (1 - k * k);
    }
    this.alive = alive;
  }

  public clear(): void {
    for (let i = 0; i < this.capacity; i++) this.kill(i);
    this.alive = 0;
  }

  private kill(i: number): void {
    this.life[i] = 0;
    this.alpha[i] = 0;
  }

  private recount(): void {
    let n = 0;
    for (let i = 0; i < this.limit; i++) if (this.life[i] > 0) n++;
    this.alive = n;
  }
}
