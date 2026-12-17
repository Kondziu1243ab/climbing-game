import { Container, Sprite, type Texture } from 'pixi.js';
import { bubbleTexture, inkPuffTexture } from '../art/heroTextures';
import type { TextureFactory } from '../art/TextureFactory';
import type { Vec2 } from '../physics/types';

/**
 * Hero effects in the world (plan 03, I3): the ink cone of a shot and the bubbles it leaves.
 *
 * A fixed pool of sprites with baked textures (`hero/fx/…`), moved by hand in `update` with the
 * world's dt: nothing is allocated per shot and no particle is tweened (plan §2.2). It stops with
 * the world (tips, debug pause). `ParticlePool` (M1) can take this over later; the API stays.
 */
export class HeroFx extends Container {
  private readonly ink: Particle[];
  private readonly bubbles: Particle[];

  constructor(textures: TextureFactory) {
    super();
    // Ink under the bubbles; both under the hero (the scene adds this before `PlayerView`).
    this.ink = makePool(this, inkPuffTexture(textures), INK_POOL);
    this.bubbles = makePool(this, bubbleTexture(textures), BUBBLE_POOL);
  }

  /** Number of particles alive (tests, perf overlay). */
  public get active(): number {
    let n = 0;
    for (const p of this.ink) if (p.life > 0) n++;
    for (const p of this.bubbles) if (p.life > 0) n++;
    return n;
  }

  /**
   * A shot: an ink cone pushed out opposite to the shot direction (the jet that propels the
   * octopus) and 3–6 bubbles, more for a stronger shot.
   */
  public shot(position: Vec2, direction: Vec2, power: number): void {
    const back = Math.atan2(-direction.y, -direction.x);
    const puffs = 5 + Math.round(4 * power);
    for (let i = 0; i < puffs; i++) {
      const p = take(this.ink);
      if (!p) break;
      const angle = back + (Math.random() - 0.5) * 0.9;
      const speed = (70 + Math.random() * 120) * (0.6 + 0.6 * power);
      const offset = 8 + Math.random() * 6;
      p.spawn(
        position.x + Math.cos(angle) * offset,
        position.y + Math.sin(angle) * offset,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        0.45 + Math.random() * 0.3,
        0.35 + Math.random() * 0.2,
        1.2 + Math.random() * 0.5 + 0.4 * power,
        0.85,
      );
      p.drag = 4.5;
      p.rise = 0;
      p.sprite.rotation = Math.random() * Math.PI * 2;
    }
    const count = 3 + Math.round(3 * power);
    for (let i = 0; i < count; i++) {
      const angle = back + (Math.random() - 0.5) * 1.4;
      this.bubble(position.x + Math.cos(angle) * 10, position.y + Math.sin(angle) * 10, Math.cos(angle) * 50, Math.sin(angle) * 50);
    }
  }

  /** One bubble that drifts up and wobbles (also used by contact effects, I4). */
  public bubble(x: number, y: number, vx = 0, vy = 0, size = 0.6 + Math.random() * 0.6): void {
    const p = take(this.bubbles);
    if (!p) return;
    p.spawn(x, y, vx, vy, 0.9 + Math.random() * 0.6, size, size, 0.9);
    p.drag = 2.2;
    p.rise = 70 + Math.random() * 50;
    p.wobble = Math.random() * Math.PI * 2;
  }

  public update(dt: number): void {
    if (dt <= 0) return;
    for (const p of this.ink) p.step(dt);
    for (const p of this.bubbles) p.step(dt);
  }

  /** Restart / respawn: nothing left over. */
  public clear(): void {
    for (const p of this.ink) p.kill();
    for (const p of this.bubbles) p.kill();
  }

  public override destroy(): void {
    // The textures belong to the factory: never `destroy(true)` here.
    super.destroy({ children: true });
  }
}

const INK_POOL = 24;
const BUBBLE_POOL = 32;

class Particle {
  public life = 0;
  public drag = 0;
  /** Upward acceleration (bubbles, px/s²). */
  public rise = 0;
  public wobble = 0;
  private age = 0;
  private vx = 0;
  private vy = 0;
  private scaleFrom = 1;
  private scaleTo = 1;
  private alphaFrom = 1;

  constructor(public readonly sprite: Sprite) {}

  /** 0 = just born … 1 = about to die. */
  public get progress(): number {
    return this.life > 0 ? this.age / this.life : 1;
  }

  public spawn(x: number, y: number, vx: number, vy: number, life: number, scaleFrom: number, scaleTo: number, alpha: number): void {
    this.sprite.position.set(x, y);
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.age = 0;
    this.scaleFrom = scaleFrom;
    this.scaleTo = scaleTo;
    this.alphaFrom = alpha;
    this.wobble = 0;
    this.sprite.visible = true;
    this.step(0);
  }

  public step(dt: number): void {
    if (this.life <= 0) return;
    this.age += dt;
    const k = this.age / this.life;
    if (k >= 1) {
      this.kill();
      return;
    }
    const damp = Math.exp(-this.drag * dt);
    this.vx *= damp;
    this.vy = this.vy * damp - this.rise * dt;
    this.wobble += dt * 7;
    const s = this.sprite;
    s.x += (this.vx + (this.rise > 0 ? Math.sin(this.wobble) * 14 : 0)) * dt;
    s.y += this.vy * dt;
    s.scale.set(this.scaleFrom + (this.scaleTo - this.scaleFrom) * (1 - (1 - k) * (1 - k)));
    // Quick fade-in, slow fade-out.
    s.alpha = this.alphaFrom * Math.min(1, k * 8) * (1 - k * k);
  }

  public kill(): void {
    this.life = 0;
    this.sprite.visible = false;
  }
}

function makePool(parent: Container, texture: Texture, size: number): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < size; i++) {
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.visible = false;
    parent.addChild(sprite);
    pool.push(new Particle(sprite));
  }
  return pool;
}

/** A free particle, or the one closest to its end when the pool is full (an effect never fails). */
function take(pool: Particle[]): Particle | null {
  let oldest: Particle | null = null;
  for (const p of pool) {
    if (p.life <= 0) return p;
    if (oldest === null || p.progress > oldest.progress) oldest = p;
  }
  return oldest;
}
