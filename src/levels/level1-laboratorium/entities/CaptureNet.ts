import gsap from 'gsap';
import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import type { Hero } from '../../../hero';
import { resolveCircleAabb, type AabbRect } from '../../shared/LevelCollision';
import { LEVEL1_CONSTANTS } from '../constants';
import {
  getLoadedCaptureNetHeadTexture,
  getLoadedCaptureNetHousingTexture,
  getLoadedCaptureNetShaftTexture,
} from '../LabTextures';
import { altToY, type CaptureNetDef } from '../types';

export type CaptureNetState = 'IDLE' | 'TELEGRAPH' | 'EXTEND' | 'ACTIVE' | 'RETRACT';

export interface CaptureNetCallbacks {
  onTelegraph?: () => void;
  onExtend?: () => void;
  onRetract?: () => void;
}

/**
 * Robotic capture net on a telescopic boom.
 * Housing is SAFE_STICKY; extended shaft is NON_STICKY; net hoop head is HAZARD in ACTIVE.
 */
export class CaptureNet extends Container {
  public readonly def: CaptureNetDef;
  private readonly dirX: number; // +1 if mounted on left wall, -1 if mounted on right wall

  private readonly housingGfx = new Graphics();
  private readonly ledGfx = new Graphics();
  private readonly rangePreviewGfx = new Graphics();
  private readonly armContainer = new Container();
  private readonly shaftGfx = new Graphics();
  private readonly headGfx = new Graphics();
  private housingSprite: Sprite | null = null;
  private shaftSprite: TilingSprite | null = null;
  private headSprite: Sprite | null = null;

  private state: CaptureNetState = 'IDLE';
  private timer = 0;
  private extendRatio = 0;
  private hazardSpeedMultiplier = 1;
  private callbacks: CaptureNetCallbacks = {};

  private ledPulseTween: gsap.core.Tween | null = null;
  private extendTl: gsap.core.Timeline | null = null;
  private retractTween: gsap.core.Tween | null = null;
  private telegraphPulse = 0;

  constructor(def: CaptureNetDef, callbacks: CaptureNetCallbacks = {}) {
    super();
    this.def = def;
    this.dirX = def.side === 'left' ? 1 : -1;
    this.callbacks = callbacks;
    this.timer = def.phaseOffsetS ?? 0;

    this.position.set(def.wallX, altToY(def.alt));

    this.drawHousing();
    this.drawRangePreview();
    this.drawArm();

    this.armContainer.addChild(this.shaftGfx, this.headGfx);
    this.armContainer.visible = false;
    this.syncArmExtend(0);

    this.addChild(this.rangePreviewGfx, this.armContainer, this.housingGfx, this.ledGfx);
    this.applyLoadedTexture();

    this.ledPulseTween = gsap.to(this.ledGfx, {
      alpha: 0.35,
      duration: 0.9,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  }

  public applyLoadedTexture(): void {
    const housingTex = getLoadedCaptureNetHousingTexture();
    if (housingTex && !this.housingSprite) {
      const hs = new Sprite(housingTex);
      hs.anchor.set(0, 0.5);
      hs.width = 24;
      hs.height = 48;
      hs.position.set(this.dirX > 0 ? -4 : 4, 0);
      if (this.dirX < 0) {
        hs.scale.x = -Math.abs(hs.scale.x);
      }
      this.housingGfx.visible = false;
      this.housingSprite = hs;
      this.addChildAt(hs, this.getChildIndex(this.housingGfx));
    }

    const shaftTex = getLoadedCaptureNetShaftTexture();
    if (shaftTex && !this.shaftSprite) {
      const shaftLen = Math.max(10, this.def.reach - 20);
      const ss = new TilingSprite({
        texture: shaftTex,
        width: shaftLen,
        height: 14,
      });
      ss.anchor.set(0, 0.5);
      ss.position.set(this.dirX > 0 ? 0 : -shaftLen, 0);
      ss.tileScale.set(0.5, 14 / shaftTex.height);
      this.shaftGfx.visible = false;
      this.shaftSprite = ss;
      this.armContainer.addChildAt(ss, this.armContainer.getChildIndex(this.shaftGfx));
    }

    if (this.headSprite) return;
    const tex = getLoadedCaptureNetHeadTexture();
    if (!tex) return;

    const tipX = this.dirX * (this.def.reach - 16);
    const sprite = new Sprite(tex);
    sprite.anchor.set(0.5);
    sprite.position.set(tipX, 0);
    sprite.width = 48;
    sprite.height = 48;
    if (this.dirX < 0) {
      sprite.scale.x = -Math.abs(sprite.scale.x);
    }
    this.headGfx.visible = false;
    this.headSprite = sprite;
    this.armContainer.addChild(sprite);
  }

  public setDifficultyMultiplier(mult: number): void {
    this.hazardSpeedMultiplier = mult;
  }

  public reset(): void {
    this.extendTl?.kill();
    this.retractTween?.kill();
    this.state = 'IDLE';
    this.timer = this.def.phaseOffsetS ?? 0;
    this.extendRatio = 0;
    this.armContainer.visible = false;
    this.syncArmExtend(0);
    this.rangePreviewGfx.visible = false;
    this.housingGfx.x = 0;
  }

  public getState(): CaptureNetState {
    return this.state;
  }

  public getHousingAabb(): AabbRect {
    const w = 18;
    const h = 44;
    return {
      x: this.def.side === 'left' ? this.def.wallX - 2 : this.def.wallX - w + 2,
      y: this.y - h * 0.5,
      w,
      h,
    };
  }

  public fixedUpdate(dt: number, worldTimeScale = 1): void {
    const scaledDt = dt * worldTimeScale;
    this.timer += scaledDt;
    this.telegraphPulse += scaledDt * Math.PI * 16; // ~8 Hz flash

    const idleDur =
      (this.def.idleDurationS ?? LEVEL1_CONSTANTS.NET_IDLE_S) /
      Math.max(0.8, this.hazardSpeedMultiplier);
    const teleDur = Math.max(
      LEVEL1_CONSTANTS.MIN_TELEGRAPH_S,
      LEVEL1_CONSTANTS.NET_TELEGRAPH_S,
    );
    const extDur = LEVEL1_CONSTANTS.NET_EXTEND_S;
    const actDur = LEVEL1_CONSTANTS.NET_ACTIVE_S;
    const retDur = LEVEL1_CONSTANTS.NET_RETRACT_S;

    if (this.extendTl) this.extendTl.timeScale(worldTimeScale);
    if (this.retractTween) this.retractTween.timeScale(worldTimeScale);

    switch (this.state) {
      case 'IDLE':
        if (this.timer >= idleDur) {
          this.timer -= idleDur;
          this.state = 'TELEGRAPH';
          this.callbacks.onTelegraph?.();
        }
        break;

      case 'TELEGRAPH':
        if (this.timer >= teleDur) {
          this.timer -= teleDur;
          this.state = 'EXTEND';
          this.housingGfx.x = 0;
          this.playExtendTimeline();
          this.callbacks.onExtend?.();
        }
        break;

      case 'EXTEND':
        if (this.timer >= extDur) {
          this.timer -= extDur;
          this.state = 'ACTIVE';
          this.extendRatio = 1;
        }
        break;

      case 'ACTIVE':
        if (this.timer >= actDur) {
          this.timer -= actDur;
          this.state = 'RETRACT';
          this.playRetractTween();
          this.callbacks.onRetract?.();
        }
        break;

      case 'RETRACT':
        if (this.timer >= retDur) {
          this.timer -= retDur;
          this.state = 'IDLE';
          this.extendRatio = 0;
          this.armContainer.visible = false;
        }
        break;
    }
  }

  public updateVisuals(): void {
    if (this.state === 'IDLE') {
      this.ledGfx.tint = 0x34d399;
      this.housingGfx.x = 0;
    } else if (this.state === 'TELEGRAPH') {
      const flashOn = Math.sin(this.telegraphPulse) > 0;
      this.ledGfx.tint = flashOn ? 0xff3b30 : 0xfbbf24;
      this.housingGfx.x = Math.sin(this.telegraphPulse * 1.7) * 1.5;
    } else {
      this.ledGfx.tint = 0xff3b30;
      this.housingGfx.x = 0;
    }
  }

  /**
   * Resolves collision against housing (SAFE_STICKY), extended shaft (NON_STICKY),
   * and active net head (HAZARD).
   */
  public resolveCollision(hero: Hero): void {
    // 1. Housing SAFE_STICKY
    const housingContact = resolveCircleAabb(
      hero.body.position,
      hero.body.radius,
      this.getHousingAabb(),
    );
    if (housingContact) {
      hero.body.position.x += housingContact.normal.x * housingContact.penetration;
      hero.body.position.y += housingContact.normal.y * housingContact.penetration;
      hero.handleSurfaceHit({
        type: 'SAFE_STICKY',
        contactPoint: housingContact.contactPoint,
        normal: housingContact.normal,
      });
    }

    if (this.state !== 'ACTIVE' && this.state !== 'EXTEND') {
      return;
    }

    const currentReach = this.def.reach * Math.min(1, this.extendRatio);
    if (currentReach < 18) return;

    // 2. Net hoop head HAZARD (18% smaller than visual hoop for fair arcade hitboxes)
    if (this.state === 'ACTIVE') {
      const headCenterX = this.def.wallX + this.dirX * (currentReach - 14);
      const headCenterY = this.y;
      const headHitboxR = 16; // visual hoop radius is ~20 px

      const dx = hero.body.position.x - headCenterX;
      const dy = hero.body.position.y - headCenterY;
      const hurtR = 11 + headHitboxR; // hero hurtboxRadius (11) + headHitboxR
      if (dx * dx + dy * dy <= hurtR * hurtR) {
        // Knockback diagonally inward & slightly downward so it doesn't trap player
        hero.handleSurfaceHit({
          type: 'HAZARD',
          contactPoint: { x: headCenterX, y: headCenterY },
          normal: { x: this.dirX * 0.85, y: 0.52 },
          damageKind: 'generic',
        });
        return;
      }
    }

    // 3. Telescope shaft NON_STICKY behind head
    const shaftLen = Math.max(0, currentReach - 28);
    if (shaftLen > 8) {
      const shaftRect: AabbRect = {
        x: this.dirX > 0 ? this.def.wallX : this.def.wallX - shaftLen,
        y: this.y - 6,
        w: shaftLen,
        h: 12,
      };
      const shaftContact = resolveCircleAabb(
        hero.body.position,
        hero.body.radius,
        shaftRect,
      );
      if (shaftContact) {
        hero.body.position.x += shaftContact.normal.x * shaftContact.penetration;
        hero.body.position.y += shaftContact.normal.y * shaftContact.penetration;
        hero.handleSurfaceHit({
          type: 'NON_STICKY',
          contactPoint: shaftContact.contactPoint,
          normal: shaftContact.normal,
        });
      }
    }
  }

  private playExtendTimeline(): void {
    this.extendTl?.kill();
    this.retractTween?.kill();
    this.armContainer.visible = true;
    this.extendRatio = 0;
    this.syncArmExtend(0);

    const proxy = { ratio: 0 };
    this.extendTl = gsap.timeline();
    this.extendTl
      .to(proxy, {
        ratio: 1.05,
        duration: 0.12,
        ease: 'power3.out',
        onUpdate: () => {
          this.extendRatio = proxy.ratio;
          this.syncArmExtend(proxy.ratio);
        },
      })
      .to(proxy, {
        ratio: 1.0,
        duration: 0.06,
        ease: 'power1.inOut',
        onUpdate: () => {
          this.extendRatio = proxy.ratio;
          this.syncArmExtend(proxy.ratio);
        },
      });
  }

  private playRetractTween(): void {
    this.extendTl?.kill();
    this.retractTween?.kill();

    const proxy = { ratio: this.extendRatio };
    this.retractTween = gsap.to(proxy, {
      ratio: 0,
      duration: LEVEL1_CONSTANTS.NET_RETRACT_S,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.extendRatio = proxy.ratio;
        this.syncArmExtend(proxy.ratio);
      },
      onComplete: () => {
        this.armContainer.visible = false;
      },
    });
  }

  private drawHousing(): void {
    const x = this.dirX > 0 ? -2 : -16;
    this.housingGfx
      .roundRect(x, -22, 18, 44, 4)
      .fill(LEVEL1_CONSTANTS.COLORS.SAFE_STEEL_DARK)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.SAFE_RIM_CYAN });

    // Port nozzle accent + rivets
    const portX = this.dirX > 0 ? 11 : -15;
    this.housingGfx
      .rect(portX, -8, 4, 16)
      .fill(LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW)
      .circle(x + 9, 15, 1.8)
      .fill({ color: 0x52b7d8, alpha: 0.6 });

    const ledX = this.dirX > 0 ? 7 : -7;
    this.ledGfx.circle(ledX, -13, 3.8).fill(0xffffff);
  }

  private syncArmExtend(ratio: number): void {
    const shaftLen = Math.max(1, (this.def.reach - 20) * ratio);
    if (this.shaftSprite) {
      this.shaftSprite.width = shaftLen;
      this.shaftSprite.position.set(this.dirX > 0 ? 0 : -shaftLen, 0);
    } else {
      this.shaftGfx.scale.x = ratio;
    }

    const tipX = this.dirX * (this.def.reach - 16) * ratio;
    if (this.headSprite) {
      this.headSprite.x = tipX;
    } else {
      this.headGfx.x = tipX - this.dirX * (this.def.reach - 14);
    }
  }

  private drawRangePreview(): void {
    const reach = this.def.reach;
    const xEnd = this.dirX > 0 ? reach : -reach;

    // Subtle laser-line telegraph instead of noisy background box
    this.rangePreviewGfx
      .moveTo(0, 0)
      .lineTo(xEnd, 0)
      .stroke({ width: 1.5, color: 0xff3b30, alpha: 0.45 });
    this.rangePreviewGfx
      .moveTo(xEnd, -10)
      .lineTo(xEnd, 10)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW, alpha: 0.7 });
    this.rangePreviewGfx.visible = false;
  }

  private drawArm(): void {
    const reach = this.def.reach;
    const shaftLen = Math.max(10, reach - 20);
    const sx = this.dirX > 0 ? 0 : -shaftLen;

    // Segmented telescopic shaft
    this.shaftGfx
      .rect(sx, -5, shaftLen, 10)
      .fill(0x475569)
      .stroke({ width: 1.5, color: 0x94a3b8 });
    for (let j = 18; j < shaftLen - 8; j += 22) {
      const jx = this.dirX > 0 ? j : -j;
      this.shaftGfx.rect(jx - 1.5, -6, 3, 12).fill(0x94a3b8);
    }

    // Net hoop head at tip with red danger rim
    const tipX = this.dirX * (reach - 14);
    this.headGfx
      .circle(tipX, 0, 20)
      .fill({ color: 0xff3b30, alpha: 0.18 })
      .stroke({ width: 3.5, color: 0xf87171 })
      .circle(tipX, 0, 22)
      .stroke({ width: 1.2, color: 0xff3b30, alpha: 0.45 });

    // Crossed net mesh lines
    for (let offset = -12; offset <= 12; offset += 8) {
      this.headGfx
        .moveTo(tipX - 12, offset)
        .lineTo(tipX + 12, offset)
        .moveTo(tipX + offset, -12)
        .lineTo(tipX + offset, 12)
        .stroke({ width: 1.1, color: 0xfecaca, alpha: 0.78 });
    }
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.ledPulseTween?.kill();
    this.extendTl?.kill();
    this.retractTween?.kill();
    super.destroy(options);
  }
}
