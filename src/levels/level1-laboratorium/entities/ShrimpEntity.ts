import gsap from 'gsap';
import { GlowFilter } from 'pixi-filters/glow';
import { Container, Graphics, Text } from 'pixi.js';
import type { Hero } from '../../../hero';
import { PHYSICS_CONSTANTS } from '../../../physics/constants';
import { drawShrimpGraphic } from '../../shared/shrimpVisuals';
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
  private collectTween: gsap.core.Tween | null = null;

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
    this.collectTween?.kill();
    this.collectTween = null;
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
    const pulse = 1 + Math.sin(this.elapsed * 3.8) * 0.04;
    this.bodyGfx.scale.set(pulse);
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
    this.collectTween?.kill();
    this.collectTween = gsap.to(this, {
      alpha: 0,
      duration: 0.16,
      ease: 'power2.out',
      onUpdate: () => {
        const s = 1 + (1 - this.alpha) * 0.45;
        this.scale.set(s);
      },
      onComplete: () => {
        this.visible = false;
      },
    });
    const amount = Math.round(PHYSICS_CONSTANTS.SHRIMP_INK_RESTORE * inkRestoreMultiplier);
    hero.collectShrimp({ x: this.x, y: this.y }, amount);
    return true;
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.collectTween?.kill();
    super.destroy(options);
  }

  private drawShrimp(): void {
    drawShrimpGraphic(this.bodyGfx, { withAura: true });

    // Trailing micro-bubbles behind tail
    this.tailBubbles
      .circle(-16, -2, 1.5)
      .fill({ color: 0xe0f2fe, alpha: 0.75 })
      .circle(-20, -6, 1.1)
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
