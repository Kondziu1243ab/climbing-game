import { Container, Rectangle } from 'pixi.js';
import { HAZARD_PALETTE, HERO_FX } from '../art/palette';
import type { TextureFactory } from '../art/TextureFactory';
import type { OctopusTrail } from '../game/entities/skins';
import { heroTrail } from './heroTrail';
import { bubbles, cloud, sparks, type Rand } from './emitters';
import { ParticlePool } from './ParticlePool';
import type { SpawnSpec } from './ParticleSim';
import { VFX_FRAME, vfxFrames } from './vfxAtlas';

/** Share of the particle budget for the normal pool; the rest goes to the additive glows. */
const NORMAL_SHARE = 0.7;
/** Capacity = the `high` preset budget; lower presets only lower the limit. */
const CAPACITY = 400;

/**
 * Particles of the world (plan 03, M1): two pools on one atlas, `normal` (bubbles, ink, steam) and
 * `add` (sparks, glints). The budget follows the quality preset (`setBudget`) and every effect is
 * stepped with world time, so it freezes with the pause and the tip bubble.
 */
export class WorldVfx {
  public readonly container = new Container({ label: 'world-vfx' });
  private readonly normal: ParticlePool;
  private readonly glow: ParticlePool;
  private budget = -1;

  constructor(
    textures: TextureFactory,
    private readonly rand: Rand = Math.random,
  ) {
    const frames = vfxFrames(textures);
    // Culling of the world is done by bands (worldBand); the pools just need non-empty bounds.
    const bounds = new Rectangle(-100_000, -100_000, 200_000, 200_000);
    this.normal = new ParticlePool(frames, Math.round(CAPACITY * NORMAL_SHARE), 'normal', bounds);
    this.glow = new ParticlePool(frames, CAPACITY - Math.round(CAPACITY * NORMAL_SHARE), 'add', bounds);
    this.container.addChild(this.normal.container, this.glow.container);
  }

  public get alive(): number {
    return this.normal.alive + this.glow.alive;
  }

  /** Budget from the quality preset (`QualitySettings.particles`). */
  public setBudget(particles: number): void {
    if (particles === this.budget) return;
    this.budget = particles;
    const n = Math.round(particles * NORMAL_SHARE);
    this.normal.setLimit(n);
    this.glow.setLimit(particles - n);
  }

  public bubbles(x: number, y: number, count: number, size = 1, vx = 0, vy = 0, spread = 6): void {
    bubbles(this.spawnNormal, this.rand, x, y, count, { frame: VFX_FRAME.bubble, size, vx, vy, spread });
  }

  /**
   * One bubble of a stream (jets): given velocity, acceleration up (`rise`), life and size.
   * The bubble wobbles more and grows a little as it slows, so a stream disperses at its end.
   */
  public streamBubble(x: number, y: number, vx: number, vy: number, rise: number, life: number, size: number, alpha = 0.85): void {
    const s = this.stream;
    s.x = x;
    s.y = y;
    s.vx = vx;
    s.vy = vy;
    s.rise = rise;
    s.life = life;
    s.scaleFrom = size;
    s.scaleTo = size * 1.35;
    s.alpha = alpha;
    s.wobble = 8 + 10 * this.rand();
    this.normal.spawn(s);
  }

  /** Ink cloud pushed along a direction (M3 makes it the shot's main look). */
  public ink(x: number, y: number, dirX: number, dirY: number, strength = 1): void {
    cloud(this.spawnNormal, this.rand, x, y, {
      frame: VFX_FRAME.soft,
      tint: HERO_FX.ink,
      dirX,
      dirY,
      speed: 140 * strength,
      count: Math.round(5 + 5 * strength),
      grow: 2.6,
      life: 1.4 + 0.6 * strength,
      alpha: 0.7,
    });
  }

  /** Ink splashing over a lens it hit (net sensor, group sensor): a burst in every direction. */
  public inkSplash(x: number, y: number, size = 1): void {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + this.rand() * 0.8;
      cloud(this.spawnNormal, this.rand, x, y, {
        frame: VFX_FRAME.soft,
        tint: HERO_FX.ink,
        dirX: Math.cos(a),
        dirY: Math.sin(a),
        speed: 170 * size,
        count: 2,
        grow: 1.8,
        life: 0.9,
        alpha: 0.85,
      });
    }
    // A cyan glint of the wet ink.
    sparks(this.spawnGlow, this.rand, x, y, Math.round(4 * size), { frame: VFX_FRAME.mote, tint: HERO_FX.inkGlow, speed: 120, life: 0.5 });
  }

  /** Steam or pump puff (airlock, machines). */
  public puff(x: number, y: number, dirX: number, dirY: number, tint: number, count = 4): void {
    cloud(this.spawnNormal, this.rand, x, y, { frame: VFX_FRAME.puff, tint, dirX, dirY, speed: 90, count, grow: 2, life: 1.2, alpha: 0.5 });
  }

  public sparks(x: number, y: number, count: number, tint: number = HAZARD_PALETTE.electric): void {
    sparks(this.spawnGlow, this.rand, x, y, count, { frame: VFX_FRAME.spark, tint });
  }

  /** `count` pieces of the hero's trail (`heroTrail`), left at (x, y) by a body moving at (vx, vy). */
  public trail(style: OctopusTrail, x: number, y: number, vx: number, vy: number, count: number): void {
    heroTrail(this.spawnNormal, this.spawnGlow, this.rand, style, x, y, vx, vy, count);
  }

  public update(dt: number): void {
    if (dt <= 0) return;
    this.normal.update(dt);
    this.glow.update(dt);
  }

  public clear(): void {
    this.normal.clear();
    this.glow.clear();
  }

  public destroy(): void {
    this.normal.destroy();
    this.glow.destroy();
    this.container.destroy();
  }

  private readonly stream: SpawnSpec = { x: 0, y: 0, life: 1, frame: VFX_FRAME.bubble, drag: 0.4 };
  private readonly spawnNormal = (s: Parameters<ParticlePool['spawn']>[0]) => this.normal.spawn(s);
  private readonly spawnGlow = (s: Parameters<ParticlePool['spawn']>[0]) => this.glow.spawn(s);
}
