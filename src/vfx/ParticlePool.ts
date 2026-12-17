import { Particle, ParticleContainer, type Rectangle, type Texture } from 'pixi.js';
import { ParticleSim, type SpawnSpec } from './ParticleSim';

/**
 * A fixed pool of particles on one `ParticleContainer` (plan 03, M1, §2.1):
 * - the state lives in `ParticleSim` (typed arrays, no allocation after construction);
 * - every particle is added once and recycled (an add/remove re-uploads the whole buffer);
 * - all frames come from one atlas source; `dynamicProperties` cover everything changed per frame;
 * - `boundsArea` is set (empty bounds would get the container culled);
 * - one blend mode per pool: the scene keeps a `normal` pool and an `add` pool so glows never break
 *   the batch of the normal sprites. No particle is ever tweened.
 */
export class ParticlePool {
  public readonly container: ParticleContainer<Particle>;
  public readonly sim: ParticleSim;
  private readonly particles: Particle[] = [];
  private readonly shownFrame: Int16Array;

  constructor(
    private readonly frames: readonly Texture[],
    capacity: number,
    blendMode: 'normal' | 'add',
    boundsArea: Rectangle,
  ) {
    this.sim = new ParticleSim(capacity);
    this.shownFrame = new Int16Array(capacity).fill(-1);
    this.container = new ParticleContainer<Particle>({
      texture: frames[0],
      boundsArea,
      dynamicProperties: { position: true, rotation: true, vertex: true, uvs: true, color: true },
    });
    this.container.blendMode = blendMode;
    for (let i = 0; i < capacity; i++) {
      this.particles.push(new Particle({ texture: frames[0], anchorX: 0.5, anchorY: 0.5, alpha: 0 }));
    }
    this.container.addParticle(...this.particles);
  }

  public get alive(): number {
    return this.sim.alive;
  }

  public setLimit(limit: number): void {
    if (limit !== this.sim.limit) this.sim.setLimit(limit);
  }

  public spawn(spec: SpawnSpec): void {
    this.sim.spawn(spec);
  }

  /** Steps the simulation and writes it into the particles (dead ones are fully transparent). */
  public update(dt: number): void {
    const s = this.sim;
    s.step(dt);
    for (let i = 0; i < s.capacity; i++) {
      const p = this.particles[i];
      const a = s.alpha[i];
      if (a <= 0) {
        if (p.alpha !== 0) p.alpha = 0;
        continue;
      }
      const frame = s.frame[i];
      if (this.shownFrame[i] !== frame) {
        p.texture = this.frames[frame] ?? this.frames[0];
        this.shownFrame[i] = frame;
      }
      p.x = s.x[i];
      p.y = s.y[i];
      p.scaleX = s.scale[i];
      p.scaleY = s.scale[i];
      p.rotation = s.rotation[i];
      p.tint = s.tint[i];
      p.alpha = a;
    }
  }

  public clear(): void {
    this.sim.clear();
    for (const p of this.particles) p.alpha = 0;
  }

  public destroy(): void {
    // The frames belong to the texture factory's atlas: never destroy them here.
    this.container.destroy({ children: true });
  }
}
