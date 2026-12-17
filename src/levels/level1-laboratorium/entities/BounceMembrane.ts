import gsap from 'gsap';
import { GlowFilter } from 'pixi-filters/glow';
import { Container, Graphics, Sprite } from 'pixi.js';
import type { Hero } from '../../../hero';
import { resolveCircleObb, type ObbRect } from '../../shared/LevelCollision';
import { LEVEL1_CONSTANTS } from '../constants';
import { getLoadedBounceMembraneTexture } from '../LabTextures';
import { altToY, type BounceMembraneDef } from '../types';

/**
 * Elastic pressure membrane (BOUNCE_PAD).
 * Supports horizontal and 45-degree pinball angles with GSAP squash/elastic feedback.
 */
export class BounceMembrane extends Container {
  public readonly def: BounceMembraneDef;
  public readonly obb: ObbRect;

  private readonly padContainer = new Container();
  private readonly padGfx = new Graphics();
  private readonly ringGfx = new Graphics();
  private padSprite: Sprite | null = null;

  private bounceCooldown = 0;
  private idleTween: gsap.core.Tween | null = null;
  private bounceTl: gsap.core.Timeline | null = null;

  constructor(def: BounceMembraneDef) {
    super();
    this.def = def;
    const cy = altToY(def.alt);
    const angleRad = (def.angleDeg * Math.PI) / 180;

    this.obb = {
      cx: def.cx,
      cy,
      halfW: def.w * 0.5,
      halfH: def.h * 0.5,
      angleRad,
    };

    this.position.set(def.cx, cy);
    this.rotation = angleRad;

    this.drawPad();
    this.drawRing();

    this.padGfx.filters = [
      new GlowFilter({
        color: 0x22d3ee,
        outerStrength: 1.4,
        innerStrength: 0.2,
        distance: 8,
        quality: 0.25,
      }),
    ];

    this.padContainer.addChild(this.padGfx);
    this.addChild(this.ringGfx, this.padContainer);
    this.applyLoadedTexture();

    this.idleTween = gsap.to(this.padContainer.scale, {
      x: 1.03,
      y: 1.03,
      duration: 1.0,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  }

  public applyLoadedTexture(): void {
    if (this.padSprite) return;
    const tex = getLoadedBounceMembraneTexture();
    if (!tex) return;

    const sprite = new Sprite(tex);
    sprite.anchor.set(0.5);
    sprite.width = this.def.w + 14;
    sprite.height = Math.max(this.def.h * 1.9, 32);
    sprite.filters = this.padGfx.filters ? [...this.padGfx.filters] : null;
    this.padGfx.visible = false;
    this.padSprite = sprite;
    this.padContainer.addChild(sprite);
  }

  public fixedUpdate(dt: number, worldTimeScale = 1): void {
    if (this.bounceCooldown > 0) {
      this.bounceCooldown = Math.max(0, this.bounceCooldown - dt * worldTimeScale);
    }
  }

  public checkAndResolveCollision(hero: Hero): boolean {
    if (this.bounceCooldown > 0) return false;
    if (hero.body.state === 'HURT_KNOCKBACK' && hero.hitstunTimer > 0) return false;

    const contact = resolveCircleObb(hero.body.position, hero.body.radius, this.obb);
    if (!contact) return false;

    hero.body.position.x += contact.normal.x * contact.penetration;
    hero.body.position.y += contact.normal.y * contact.penetration;

    const triggered = hero.handleSurfaceHit({
      type: 'BOUNCE_PAD',
      contactPoint: contact.contactPoint,
      normal: contact.normal,
      bounceImpulse: LEVEL1_CONSTANTS.BOUNCE_SPEED,
    });

    if (triggered) {
      this.bounceCooldown = LEVEL1_CONSTANTS.BOUNCE_COOLDOWN_S;
      this.playBounceAnimation();
    }

    return triggered;
  }

  private playBounceAnimation(): void {
    this.bounceTl?.kill();
    this.ringGfx.visible = true;
    this.ringGfx.alpha = 0.85;
    this.ringGfx.scale.set(0.6);

    this.bounceTl = gsap.timeline();
    this.bounceTl
      .to(this.padContainer.scale, {
        x: 1.12,
        y: 0.75,
        duration: 0.06,
        ease: 'power2.out',
      })
      .to(this.padContainer.scale, {
        x: 0.96,
        y: 1.15,
        duration: 0.1,
        ease: 'power2.out',
      })
      .to(this.padContainer.scale, {
        x: 1.0,
        y: 1.0,
        duration: 0.32,
        ease: 'elastic.out(1, 0.45)',
      })
      .to(
        this.ringGfx.scale,
        {
          x: 1.7,
          y: 1.7,
          duration: 0.28,
          ease: 'power2.out',
        },
        0,
      )
      .to(
        this.ringGfx,
        {
          alpha: 0,
          duration: 0.28,
          ease: 'power1.out',
          onComplete: () => {
            this.ringGfx.visible = false;
          },
        },
        0,
      );
  }

  private drawPad(): void {
    const hw = this.def.w * 0.5;
    const hh = this.def.h * 0.5;

    // Steel base housing + hydraulic side pistons
    this.padGfx
      .roundRect(-hw - 6, -hh + 4, this.def.w + 12, this.def.h, 6)
      .fill(0x1e293b)
      .stroke({ width: 1.5, color: 0x475569 })
      .rect(-hw + 6, hh - 2, 8, 6)
      .fill(0x64748b)
      .rect(hw - 14, hh - 2, 8, 6)
      .fill(0x64748b);

    // Mint elastic membrane cushion + dark rubber strap
    this.padGfx
      .roundRect(-hw, -hh, this.def.w, this.def.h, 8)
      .fill(LEVEL1_CONSTANTS.COLORS.BOUNCE_PAD_DARK)
      .stroke({ width: 2.5, color: LEVEL1_CONSTANTS.COLORS.BOUNCE_PAD_MINT })
      .rect(-hw + 4, -2, this.def.w - 8, 4)
      .fill({ color: 0x062e26, alpha: 0.55 });

    // Glossy gel highlight along top surface
    this.padGfx
      .roundRect(-hw + 8, -hh + 2.5, Math.max(8, this.def.w - 16), 3, 2)
      .fill({ color: 0xa7f3d0, alpha: 0.45 });

    // Directional chevron arrows pointing along local -Y (normal)
    const count = Math.max(1, Math.floor(this.def.w / 28));
    const step = this.def.w / (count + 1);
    for (let i = 1; i <= count; i++) {
      const x = -hw + i * step;
      this.padGfx
        .moveTo(x - 6, 3)
        .lineTo(x, -4)
        .lineTo(x + 6, 3)
        .stroke({ width: 2.2, color: 0xa7f3d0 });
    }
  }

  private drawRing(): void {
    this.ringGfx
      .ellipse(0, 0, this.def.w * 0.45, this.def.h * 0.9)
      .stroke({ width: 2, color: 0x5eead4, alpha: 0.9 });
    this.ringGfx.visible = false;
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.idleTween?.kill();
    this.bounceTl?.kill();
    super.destroy(options);
  }
}
