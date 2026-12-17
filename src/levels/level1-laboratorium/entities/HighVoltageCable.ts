import { GlowFilter } from 'pixi-filters/glow';
import { Container, Graphics, Sprite } from 'pixi.js';
import type { Hero } from '../../../hero';
import { PHYSICS_CONSTANTS } from '../../../physics/constants';
import { distancePointToSegment } from '../../shared/LevelCollision';
import { LEVEL1_CONSTANTS } from '../constants';
import {
  getLoadedCableElectrodeTipTexture,
  getLoadedCableJunctionBoxTexture,
} from '../LabTextures';
import { altToY, type HighVoltageCableDef } from '../types';

export type CableState = 'SAFE' | 'TELEGRAPH' | 'ACTIVE';

export interface CableCallbacks {
  onTelegraph?: () => void;
  onActive?: () => void;
}

/**
 * Live high-voltage cable obstacle.
 * Variants: hanging, spanned, pendulum (±20 deg sinusoidal).
 * SAFE -> TELEGRAPH (0.85s) -> ACTIVE (0.95s, procedural arc every 50 ms).
 */
export class HighVoltageCable extends Container {
  public readonly def: HighVoltageCableDef;

  private readonly anchorA = { x: 0, y: 0 };
  private readonly anchorB = { x: 0, y: 0 };
  private readonly currentEnd = { x: 0, y: 0 };

  private readonly cableGfx = new Graphics();
  private readonly glowGfx = new Graphics();
  private readonly arcGfx = new Graphics();
  private readonly sparkGfx = new Graphics();
  private readonly boxASprite: Sprite | null = null;
  private readonly boxBSprite: Sprite | null = null;
  private readonly tipSprite: Sprite | null = null;

  private state: CableState = 'SAFE';
  private timer = 0;
  private swayPhase = Math.random() * Math.PI * 2;
  private arcRefreshTimer = 0;
  private hazardSpeedMultiplier = 1;
  private callbacks: CableCallbacks = {};

  constructor(def: HighVoltageCableDef, callbacks: CableCallbacks = {}) {
    super();
    this.def = def;
    this.callbacks = callbacks;
    this.timer = def.phaseOffsetS ?? 0;

    this.anchorA.x = def.x1;
    this.anchorA.y = altToY(def.alt1);
    this.anchorB.x = def.x2;
    this.anchorB.y = altToY(def.alt2);
    this.currentEnd.x = this.anchorB.x;
    this.currentEnd.y = this.anchorB.y;

    this.glowGfx.blendMode = 'add';
    this.arcGfx.blendMode = 'add';
    this.arcGfx.filters = [
      new GlowFilter({
        color: 0x38bdf8,
        outerStrength: 2.2,
        innerStrength: 0.5,
        distance: 10,
        quality: 0.25,
      }),
    ];

    this.addChild(this.glowGfx, this.cableGfx, this.arcGfx, this.sparkGfx);

    const boxTex = getLoadedCableJunctionBoxTexture();
    if (boxTex) {
      this.boxASprite = new Sprite(boxTex);
      this.boxASprite.anchor.set(0.5);
      this.boxASprite.width = 20;
      this.boxASprite.height = 20;
      this.boxASprite.position.set(this.anchorA.x, this.anchorA.y);
      this.addChild(this.boxASprite);

      if (def.variant === 'spanned') {
        this.boxBSprite = new Sprite(boxTex);
        this.boxBSprite.anchor.set(0.5);
        this.boxBSprite.width = 20;
        this.boxBSprite.height = 20;
        this.boxBSprite.position.set(this.anchorB.x, this.anchorB.y);
        this.addChild(this.boxBSprite);
      }
    }

    const tipTex = getLoadedCableElectrodeTipTexture();
    if (tipTex && def.variant !== 'spanned') {
      this.tipSprite = new Sprite(tipTex);
      this.tipSprite.anchor.set(0.5, 0.25);
      this.tipSprite.width = 16;
      this.tipSprite.height = 16;
      this.tipSprite.position.set(this.currentEnd.x, this.currentEnd.y);
      this.addChild(this.tipSprite);
    }

    this.redrawCableBody();
  }

  public setDifficultyMultiplier(mult: number): void {
    this.hazardSpeedMultiplier = mult;
  }

  public reset(): void {
    this.state = 'SAFE';
    this.timer = this.def.phaseOffsetS ?? 0;
    this.arcRefreshTimer = 0;
    this.arcGfx.clear();
    this.sparkGfx.clear();
    this.glowGfx.clear();
  }

  public getState(): CableState {
    return this.state;
  }

  public getEndpoints(): { a: { x: number; y: number }; b: { x: number; y: number } } {
    return { a: this.anchorA, b: this.currentEnd };
  }

  public fixedUpdate(dt: number, worldTimeScale = 1): void {
    const scaledDt = dt * worldTimeScale;
    this.timer += scaledDt;
    this.swayPhase += scaledDt * 2.2;

    const safeDur =
      (this.def.safeDurationS ?? LEVEL1_CONSTANTS.CABLE_SAFE_S) /
      Math.max(0.8, this.hazardSpeedMultiplier);
    const teleDur = Math.max(
      LEVEL1_CONSTANTS.MIN_TELEGRAPH_S,
      LEVEL1_CONSTANTS.CABLE_TELEGRAPH_S,
    );
    const actDur = LEVEL1_CONSTANTS.CABLE_ACTIVE_S;

    if (this.state === 'SAFE' && this.timer >= safeDur) {
      this.timer -= safeDur;
      this.state = 'TELEGRAPH';
      this.callbacks.onTelegraph?.();
    } else if (this.state === 'TELEGRAPH' && this.timer >= teleDur) {
      this.timer -= teleDur;
      this.state = 'ACTIVE';
      this.arcRefreshTimer = 0;
      this.callbacks.onActive?.();
    } else if (this.state === 'ACTIVE' && this.timer >= actDur) {
      this.timer -= actDur;
      this.state = 'SAFE';
      this.arcGfx.clear();
      this.glowGfx.clear();
    }

    this.updateGeometry();

    if (this.state === 'ACTIVE') {
      this.arcRefreshTimer -= scaledDt;
      if (this.arcRefreshTimer <= 0) {
        this.arcRefreshTimer = 0.05; // 50 ms procedural lightning refresh
        this.redrawElectricArc();
      }
    } else if (this.state === 'TELEGRAPH') {
      this.redrawTelegraphSparks();
    } else {
      this.sparkGfx.clear();
      this.glowGfx.clear();
    }
  }

  public checkAndResolveCollision(hero: Hero, preventDownwardKnockback = false): boolean {
    if (this.state !== 'ACTIVE') return false;

    const res = distancePointToSegment(
      hero.body.position,
      this.anchorA,
      this.currentEnd,
    );
    const hitDist =
      PHYSICS_CONSTANTS.PLAYER_HURTBOX_R + LEVEL1_CONSTANTS.CABLE_HAZARD_RADIUS;
    if (res.dist > hitDist) return false;

    const normal = { ...res.normal };
    if (preventDownwardKnockback && normal.y > -0.2) {
      normal.y = -0.5;
      const len = Math.hypot(normal.x, normal.y) || 1;
      normal.x /= len;
      normal.y /= len;
    }

    return hero.handleSurfaceHit({
      type: 'HAZARD',
      contactPoint: res.closest,
      normal,
      damageKind: 'electric',
    });
  }

  private updateGeometry(): void {
    if (this.def.variant === 'pendulum') {
      const length = Math.hypot(
        this.anchorB.x - this.anchorA.x,
        this.anchorB.y - this.anchorA.y,
      );
      const maxAngle = (20 * Math.PI) / 180;
      const angle = Math.sin(this.swayPhase) * maxAngle;
      this.currentEnd.x = this.anchorA.x + Math.sin(angle) * length;
      this.currentEnd.y = this.anchorA.y + Math.cos(angle) * length;
      this.redrawCableBody();
    } else if (this.def.variant === 'hanging') {
      const length = Math.hypot(
        this.anchorB.x - this.anchorA.x,
        this.anchorB.y - this.anchorA.y,
      );
      const maxAngle = (3 * Math.PI) / 180;
      const vib = this.state === 'TELEGRAPH' ? Math.sin(this.swayPhase * 14) * 0.04 : 0;
      const angle = Math.sin(this.swayPhase * 0.8) * maxAngle + vib;
      this.currentEnd.x = this.anchorA.x + Math.sin(angle) * length;
      this.currentEnd.y = this.anchorA.y + Math.cos(angle) * length;
      this.redrawCableBody();
    } else {
      this.currentEnd.x = this.anchorB.x;
      this.currentEnd.y = this.anchorB.y;
    }
  }

  private redrawCableBody(): void {
    this.cableGfx.clear();

    // Thick black/yellow BHP insulated cable
    this.cableGfx
      .moveTo(this.anchorA.x, this.anchorA.y)
      .lineTo(this.currentEnd.x, this.currentEnd.y)
      .stroke({ width: 6.5, color: LEVEL1_CONSTANTS.COLORS.HAZARD_DARK, cap: 'round' });

    this.cableGfx
      .moveTo(this.anchorA.x, this.anchorA.y)
      .lineTo(this.currentEnd.x, this.currentEnd.y)
      .stroke({ width: 2.2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW, cap: 'round', alpha: 0.85 });

    // Junction boxes with BHP warning border (procedural fallback if sprite not loaded)
    if (!this.boxASprite) {
      this.cableGfx
        .roundRect(this.anchorA.x - 8, this.anchorA.y - 8, 16, 16, 3)
        .fill(0x14181f)
        .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });
    }
    this.cableGfx
      .circle(this.anchorA.x, this.anchorA.y, 2.5)
      .fill(this.state === 'ACTIVE' ? 0x7dd3fc : this.state === 'TELEGRAPH' ? 0xffd13b : 0x34d399);

    if (this.def.variant === 'spanned' && !this.boxBSprite) {
      this.cableGfx
        .roundRect(this.currentEnd.x - 8, this.currentEnd.y - 8, 16, 16, 3)
        .fill(0x14181f)
        .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });
    }

    // Exposed copper core at hanging tip
    if (this.def.variant !== 'spanned') {
      if (this.tipSprite) {
        this.tipSprite.position.set(this.currentEnd.x, this.currentEnd.y);
        this.tipSprite.rotation = Math.atan2(
          this.currentEnd.y - this.anchorA.y,
          this.currentEnd.x - this.anchorA.x,
        ) - Math.PI / 2;
      } else {
        this.cableGfx
          .circle(this.currentEnd.x, this.currentEnd.y, 5)
          .fill(0xf97316)
          .stroke({ width: 1.5, color: 0xfef08a });
      }
    }
  }

  private redrawTelegraphSparks(): void {
    this.sparkGfx.clear();
    const teleDur = Math.max(
      LEVEL1_CONSTANTS.MIN_TELEGRAPH_S,
      LEVEL1_CONSTANTS.CABLE_TELEGRAPH_S,
    );
    const rawT = Math.min(1, this.timer / teleDur);
    // 2-3 accelerating charge pulses along cable
    const t = (rawT * 2.5) % 1;
    const pulseX = this.anchorA.x + (this.currentEnd.x - this.anchorA.x) * t;
    const pulseY = this.anchorA.y + (this.currentEnd.y - this.anchorA.y) * t;

    this.sparkGfx
      .circle(pulseX, pulseY, 8)
      .fill({ color: 0xfef08a, alpha: 0.55 })
      .circle(pulseX, pulseY, 4)
      .fill({ color: 0xffffff, alpha: 0.95 });

    // Tip warning sparks (2-4 sparks)
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 5 + Math.random() * 12;
      this.sparkGfx
        .moveTo(this.currentEnd.x, this.currentEnd.y)
        .lineTo(
          this.currentEnd.x + Math.cos(ang) * dist,
          this.currentEnd.y + Math.sin(ang) * dist,
        )
        .stroke({ width: 1.5, color: 0xfde047, alpha: 0.9 });
    }
  }

  private redrawElectricArc(): void {
    this.sparkGfx.clear();
    this.glowGfx.clear();
    this.arcGfx.clear();

    // Outer glow aura (34 px visual radius vs 26 px fair hitbox)
    this.glowGfx
      .moveTo(this.anchorA.x, this.anchorA.y)
      .lineTo(this.currentEnd.x, this.currentEnd.y)
      .stroke({
        width: LEVEL1_CONSTANTS.CABLE_VISUAL_GLOW_RADIUS * 1.4,
        color: 0x38bdf8,
        alpha: 0.24,
        cap: 'round',
      });

    // Procedural jagged lightning polyline (4 segments) + secondary micro-branch
    const segments = 4;
    const dx = this.currentEnd.x - this.anchorA.x;
    const dy = this.currentEnd.y - this.anchorA.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    this.arcGfx.moveTo(this.anchorA.x, this.anchorA.y);
    for (let i = 1; i < segments; i++) {
      const frac = i / segments;
      const jitter = (Math.random() - 0.5) * 24;
      const px = this.anchorA.x + dx * frac + nx * jitter;
      const py = this.anchorA.y + dy * frac + ny * jitter;
      this.arcGfx.lineTo(px, py);

      if (i === 2) {
        this.sparkGfx
          .moveTo(px, py)
          .lineTo(px + nx * ((Math.random() - 0.5) * 26), py + ny * ((Math.random() - 0.5) * 26))
          .stroke({ width: 1.2, color: 0x7dd3fc, alpha: 0.85 });
      }
    }
    this.arcGfx.lineTo(this.currentEnd.x, this.currentEnd.y);
    this.arcGfx.stroke({ width: 4.2, color: 0x7dd3fc, alpha: 0.92 });
    this.arcGfx.stroke({ width: 1.8, color: 0xf0f9ff, alpha: 1 });
  }
}
