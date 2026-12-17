import gsap from 'gsap';
import { GlowFilter } from 'pixi-filters/glow';
import { Container, Graphics, Text } from 'pixi.js';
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
  private readonly tailBubbles = new Graphics();
  private readonly baseY: number;
  private elapsed = Math.random() * Math.PI * 2;

  constructor(def: ShrimpDef) {
    super();
    this.def = def;
    this.baseY = altToY(def.alt);
    this.position.set(def.x, this.baseY);

    this.drawShrimp();
    this.bodyGfx.filters = [
      new GlowFilter({
        color: LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL,
        outerStrength: 1.5,
        innerStrength: 0.2,
        distance: 8,
        quality: 0.25,
      }),
    ];
    this.addChild(this.tailBubbles, this.bodyGfx);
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
    this.tailBubbles.y = -((this.elapsed * 14) % 10);
    this.tailBubbles.alpha = 0.7 - ((this.elapsed * 1.4) % 0.6);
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
      .circle(0, 0, 15)
      .fill({ color: LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL, alpha: 0.18 });

    // Segmented curved shrimp body + tiny swimmeret legs
    this.bodyGfx
      .ellipse(1, 0, 8, 5)
      .fill(LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL)
      .stroke({ width: 1.5, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_OUTLINE })
      .moveTo(-2, -4)
      .lineTo(-2, 4)
      .moveTo(2, -4.5)
      .lineTo(2, 4.5)
      .stroke({ width: 1, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_OUTLINE, alpha: 0.45 })
      .moveTo(-1, 5)
      .lineTo(-2, 8)
      .moveTo(2, 5)
      .lineTo(1, 8)
      .stroke({ width: 1, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_CORAL });

    // Tail fan
    this.bodyGfx
      .poly([-7, -1, -13, -4.5, -12, 0, -13, 4.5, -7, 1])
      .fill(0xfb7185);

    // Antennae + tiny eye
    this.bodyGfx
      .moveTo(6, -2)
      .quadraticCurveTo(12, -7, 15, -4)
      .moveTo(6, 0)
      .quadraticCurveTo(13, -2, 16, 2)
      .stroke({ width: 1, color: LEVEL1_CONSTANTS.COLORS.SHRIMP_OUTLINE, alpha: 0.85 });

    this.bodyGfx.circle(4, -1.5, 1.3).fill(0x0f172a);

    // Trailing micro-bubbles behind tail
    this.tailBubbles
      .circle(-16, -2, 1.4)
      .fill({ color: 0xe0f2fe, alpha: 0.75 })
      .circle(-20, -6, 1)
      .fill({ color: 0x7dd3fc, alpha: 0.65 });
  }
}

/**
 * Decorative transparent glass FEED dispenser tube in Layer 2/3 explaining shrimp presence.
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

    // Transparent glass tube with visible shrimp silhouettes + metal collars
    const pipe = new Graphics()
      .roundRect(-4, -12, 38, 16, 6)
      .fill({ color: 0x7adbf0, alpha: 0.22 })
      .stroke({ width: 1.5, color: 0x94a3b8 })
      .rect(-6, -13, 8, 18)
      .fill(0x1e293b)
      .rect(28, -14, 8, 20)
      .fill(0x334155)
      // Tiny shrimp silhouette inside tube
      .ellipse(10, -4, 4, 2.2)
      .fill({ color: 0xff9e7d, alpha: 0.85 })
      .ellipse(20, -5, 3.5, 2)
      .fill({ color: 0xff9e7d, alpha: 0.75 });

    const lbl = new Text({
      text: 'FEED',
      style: { fontFamily: 'system-ui, sans-serif', fontSize: 6.5, fontWeight: '800', fill: 0xffe2b8 },
    });
    lbl.anchor.set(0.5);
    lbl.position.set(14, -20);
    if (def.side === 'right') {
      lbl.scale.x = -1;
    }

    const led = new Graphics().circle(32, -4, 2.2).fill(0xff9e7d);
    this.addChild(pipe, lbl, led);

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
