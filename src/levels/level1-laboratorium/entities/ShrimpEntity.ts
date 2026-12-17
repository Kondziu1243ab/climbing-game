import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { Hero } from '../../../hero';
import { PHYSICS_CONSTANTS } from '../../../physics/constants';
import { LEVEL1_CONSTANTS } from '../constants';
import { altToY, type FeedPipeDef, type ShrimpDef } from '../types';

/**
 * Collectible bio-shrimp (+45 ink scaled by difficulty + micro-lift).
 */
export class ShrimpEntity extends Container {
  public readonly def: ShrimpDef;
  public collected = false;

  private readonly bodyGfx = new Graphics();
  private readonly baseY: number;
  private elapsed = Math.random() * Math.PI * 2;

  constructor(def: ShrimpDef) {
    super();
    this.def = def;
    this.baseY = altToY(def.alt);
    this.position.set(def.x, this.baseY);

    this.drawShrimp();
    this.addChild(this.bodyGfx);
  }

  public reset(): void {
    this.collected = false;
    this.visible = true;
    this.alpha = 1;
    this.scale.set(1);
    this.position.set(this.def.x, this.baseY);
  }

  public update(dt: number, worldTimeScale = 1): void {
    if (this.collected) return;
    this.elapsed += dt * worldTimeScale;
    this.y = this.baseY + Math.sin(this.elapsed * 3.1) * 6;
    this.bodyGfx.rotation = Math.sin(this.elapsed * 4.5) * 0.12;
  }

  public tryCollect(hero: Hero, inkRestoreMultiplier: number): boolean {
    if (this.collected) return false;
    const dx = hero.body.position.x - this.x;
    const dy = hero.body.position.y - this.y;
    const r = PHYSICS_CONSTANTS.PLAYER_PICKUP_R + 8;
    if (dx * dx + dy * dy > r * r) {
      return false;
    }

    this.collected = true;
    this.visible = false;
    const amount = Math.round(PHYSICS_CONSTANTS.SHRIMP_INK_RESTORE * inkRestoreMultiplier);
    hero.collectShrimp({ x: this.x, y: this.y }, amount);
    return true;
  }

  private drawShrimp(): void {
    // Soft bioluminescent aura
    this.bodyGfx
      .circle(0, 0, 14)
      .fill({ color: LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL, alpha: 0.16 });

    // Curved shrimp body
    this.bodyGfx
      .ellipse(0, 0, 8, 5)
      .fill(LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL)
      .stroke({ width: 1.5, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_OUTLINE });

    // Tail fan
    this.bodyGfx
      .poly([-7, -1, -13, -4, -12, 0, -13, 4, -7, 1])
      .fill(0xfb7185);

    // Antennae + tiny eye
    this.bodyGfx
      .moveTo(6, -2)
      .quadraticCurveTo(12, -7, 15, -4)
      .moveTo(6, 0)
      .quadraticCurveTo(13, -2, 16, 2)
      .stroke({ width: 1, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_OUTLINE, alpha: 0.85 });

    this.bodyGfx.circle(4, -1.5, 1.3).fill(0x0f172a);
  }
}

/**
 * Decorative FEED dispenser pipe in Layer 2/3 explaining shrimp presence.
 */
export class FeedPipe extends Container {
  private pulseTween: gsap.core.Tween | null = null;

  constructor(def: FeedPipeDef) {
    super();
    const y = altToY(def.alt);
    this.position.set(def.x, y);
    if (def.side === 'right') {
      this.scale.x = -1;
    }

    const pipe = new Graphics()
      .roundRect(-6, -12, 34, 14, 4)
      .fill(0x1e293b)
      .stroke({ width: 1.5, color: 0x475569 })
      .rect(18, -14, 10, 18)
      .fill(0x334155);

    const led = new Graphics().circle(10, -5, 2.5).fill(0xff9e7d);
    this.addChild(pipe, led);

    this.pulseTween = gsap.to(led, {
      alpha: 0.3,
      duration: 1.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.pulseTween?.kill();
    super.destroy(options);
  }
}
