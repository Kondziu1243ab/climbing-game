import { Container, Sprite, type Texture } from 'pixi.js';
import { bubbleTexture, inkPuffTexture, ringTexture, sparkTexture, suctionMarksTexture } from '../../art/heroTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import type { Vec2 } from '../../physics/types';

/**
 * Hero effects in the world (plan 03, I3): the ink cone of a shot and the bubbles it leaves.
 *
 * A fixed pool of sprites with baked textures (`hero/fx/…`), moved by hand in `update` with the
 * world's dt: nothing is allocated per shot and no particle is tweened (plan §2.2). It stops with
 * the world (tips, debug pause). `ParticlePool` (M1) can take this over later; the API stays.
 */
export class HeroFx extends Container {
  private readonly marks: Particle[];
  private readonly ink: Particle[];
  private readonly rings: Particle[];
  private readonly bubbles: Particle[];
  private readonly sparks: Particle[];
  private readonly pools: Particle[][];
  /** Additive layer: every glow in one batch, above the normal sprites (plan §2.1, batching). */
  private readonly glowLayer = new Container();
  /** Emission timers of the continuous effects (jet swirl, failure bubbles). */
  private swirlIn = 0;
  private swirlAngle = 0;
  private sinkIn = 0;

  constructor(textures: TextureFactory) {
    super();
    // Back to front: marks on the glass, ink, rings, bubbles; all under the hero (the scene adds
    // this before `PlayerView`).
    this.marks = makePool(this, suctionMarksTexture(textures), MARK_POOL);
    this.ink = makePool(this, inkPuffTexture(textures), INK_POOL);
    this.rings = makePool(this, ringTexture(textures), RING_POOL);
    this.bubbles = makePool(this, bubbleTexture(textures), BUBBLE_POOL);
    this.addChild(this.glowLayer);
    this.sparks = makePool(this.glowLayer, sparkTexture(textures), SPARK_POOL);
    for (const p of this.sparks) p.sprite.blendMode = 'add';
    this.pools = [this.marks, this.ink, this.rings, this.bubbles, this.sparks];
  }

  /** Number of particles alive (tests, perf overlay). */
  public get active(): number {
    let n = 0;
    for (const pool of this.pools) for (const p of pool) if (p.life > 0) n++;
    return n;
  }

  /**
   * A ring spreading over the surface at a contact (`normal` points away from it): flattened along
   * the surface, tinted with the surface's contact colour (suction ring, membrane bounce).
   */
  public ring(point: Vec2, normal: Vec2, color: number, strength = 1): void {
    const p = take(this.rings);
    if (!p) return;
    p.spawn(point.x + normal.x * 2, point.y + normal.y * 2, 0, 0, 0.42 + 0.15 * strength, 0.35, 1.1 + 0.7 * strength, 0.95);
    p.drag = 0;
    p.rise = 0;
    // Lie along the surface: the ring is squashed across the normal.
    p.sprite.rotation = Math.atan2(normal.y, normal.x);
    p.flatten = 0.45;
    p.sprite.tint = color;
  }

  /** Suction marks left on glass, fading over ~1.5 s. */
  public suctionMarks(point: Vec2, normal: Vec2, color: number): void {
    const p = take(this.marks);
    if (!p) return;
    p.spawn(point.x + normal.x, point.y + normal.y, 0, 0, MARK_LIFE_S, 1, 1, 0.75);
    p.drag = 0;
    p.rise = 0;
    // x of the texture runs along the surface, y away from it.
    p.sprite.rotation = Math.atan2(-normal.x, normal.y);
    p.sprite.tint = color;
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

  /** Blue-white sparks wrapping around the body (electric shock). */
  public shockSparks(center: Vec2, radius: number): void {
    for (let i = 0; i < SHOCK_SPARKS; i++) {
      const p = take(this.sparks);
      if (!p) return;
      const a = (i / SHOCK_SPARKS) * Math.PI * 2 + Math.random() * 0.5;
      const r = radius * (0.8 + Math.random() * 0.5);
      // Tangential velocity plus a little outward: the sparks run around the body.
      const tangent = 140 + Math.random() * 120;
      p.spawn(
        center.x + Math.cos(a) * r,
        center.y + Math.sin(a) * r,
        -Math.sin(a) * tangent + Math.cos(a) * 60,
        Math.cos(a) * tangent + Math.sin(a) * 60,
        0.22 + Math.random() * 0.2,
        0.9,
        0.4,
        1,
      );
      p.drag = 3;
      p.rise = 0;
      p.sprite.rotation = a + Math.PI / 2;
      p.spin = 14 * (Math.random() < 0.5 ? -1 : 1);
    }
  }

  /**
   * In a bubble jet: bubbles swirl around the mantle. Call every frame while inside; emits at a
   * steady rate from the world dt.
   */
  public jetSwirl(center: Vec2, dt: number): void {
    this.swirlIn -= dt;
    this.swirlAngle += dt * 9;
    while (this.swirlIn <= 0) {
      this.swirlIn += 0.07;
      const a = this.swirlAngle + Math.random() * 0.6;
      const r = 14 + Math.random() * 6;
      this.bubble(center.x + Math.cos(a) * r, center.y + Math.sin(a) * r, -Math.sin(a) * 120, Math.cos(a) * 120, 0.4 + Math.random() * 0.4);
    }
  }

  /** Failure: the sinking body lets out small bubbles. Call every frame while failing. */
  public sinkBubbles(center: Vec2, dt: number): void {
    this.sinkIn -= dt;
    while (this.sinkIn <= 0) {
      this.sinkIn += 0.12;
      this.bubble(center.x + (Math.random() - 0.5) * 16, center.y - 6, (Math.random() - 0.5) * 20, -30, 0.35 + Math.random() * 0.35);
    }
  }

  public update(dt: number): void {
    if (dt <= 0) return;
    for (const pool of this.pools) for (const p of pool) p.step(dt);
  }

  /** Restart / respawn: nothing left over. */
  public clear(): void {
    for (const pool of this.pools) for (const p of pool) p.kill();
  }

  public override destroy(): void {
    // The textures belong to the factory: never `destroy(true)` here.
    super.destroy({ children: true });
  }
}

const INK_POOL = 24;
const BUBBLE_POOL = 32;
const RING_POOL = 6;
const SPARK_POOL = 16;
const SHOCK_SPARKS = 10;
/** White multiplies nothing: the texture's own colours. */
const NO_TINT = 0xffffff;
const MARK_POOL = 8;
/** How long suction marks stay on glass (plan 03, I4: ~1.5 s). */
export const MARK_LIFE_S = 1.5;

class Particle {
  public life = 0;
  public drag = 0;
  /** Upward acceleration (bubbles, px/s²). */
  public rise = 0;
  public wobble = 0;
  /** Scale across the sprite's x axis relative to along it (rings lying on a surface). */
  public flatten = 1;
  /** Rotation speed (rad/s). */
  public spin = 0;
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
    this.flatten = 1;
    this.spin = 0;
    this.sprite.tint = NO_TINT;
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
    s.rotation += this.spin * dt;
    const scale = this.scaleFrom + (this.scaleTo - this.scaleFrom) * (1 - (1 - k) * (1 - k));
    s.scale.set(scale * this.flatten, scale);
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
