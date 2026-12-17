import { Container, Graphics, Sprite } from 'pixi.js';
import type { DirectionalForceZone, PhysicsBody, Vec2 } from '../../../physics/types';
import { LEVEL1_CONSTANTS } from '../constants';
import {
  getLabBubbleTexture,
  getLabGlowDiscTexture,
  getLoadedBubbleNozzleTexture,
} from '../LabTextures';
import { altToY, type BubbleJetDef } from '../types';

type JetState = 'OFF' | 'TELEGRAPH' | 'ACTIVE';

interface JetBubble {
  sprite: Sprite;
  progress: number; // 0..1 along length
  lateral: number;  // -halfW..halfW
  speed: number;
  baseScale: number;
  isLarge: boolean;
}

/**
 * High-pressure bubble vent jet (continuous or pulsing).
 * Registers a DirectionalForceZone and applies gentle lateral centering while active.
 */
export class BubbleJet extends Container {
  public readonly def: BubbleJetDef;
  public readonly nozzlePos: Vec2;
  public readonly dir: Vec2;
  public readonly perp: Vec2;
  public readonly forceZone: DirectionalForceZone;

  private readonly nozzleGfx = new Graphics();
  private readonly ledGfx = new Graphics();
  private nozzleSprite: Sprite | null = null;
  private readonly nozzleGlow: Sprite;
  private readonly streamBgGfx = new Graphics();
  private readonly bubblesContainer = new Container();
  private readonly bubbles: JetBubble[] = [];

  private state: JetState = 'ACTIVE';
  private timer = 0;
  private hazardSpeedMultiplier = 1;
  private telegraphPulse = 0;

  constructor(def: BubbleJetDef) {
    super();
    this.def = def;
    this.nozzlePos = { x: def.x, y: altToY(def.alt) };

    const rad = (def.angleDeg * Math.PI) / 180;
    // 0 deg = straight up (0, -1), +deg tilts right
    this.dir = { x: Math.sin(rad), y: -Math.cos(rad) };
    this.perp = { x: Math.cos(rad), y: Math.sin(rad) };

    this.state = def.mode === 'continuous' ? 'ACTIVE' : 'OFF';
    this.timer = def.phaseOffsetS ?? 0;

    this.forceZone = {
      kind: 'directional',
      id: `jet_${def.id}`,
      force: {
        x: this.dir.x * LEVEL1_CONSTANTS.JET_ACCEL,
        y: this.dir.y * LEVEL1_CONSTANTS.JET_ACCEL,
      },
      contains: (point: Vec2) => this.state === 'ACTIVE' && this.containsPoint(point),
    };

    this.position.set(this.nozzlePos.x, this.nozzlePos.y);
    this.rotation = rad;

    this.nozzleGlow = new Sprite(getLabGlowDiscTexture());
    this.nozzleGlow.anchor.set(0.5);
    this.nozzleGlow.blendMode = 'add';
    this.nozzleGlow.tint = 0x38bdf8;
    this.nozzleGlow.scale.set(def.width / 22, 0.9);
    this.nozzleGlow.position.set(0, -6);

    this.drawNozzle();
    this.drawStreamBg();
    this.initBubbles();

    this.addChild(this.streamBgGfx, this.nozzleGlow, this.bubblesContainer, this.nozzleGfx, this.ledGfx);
    this.applyLoadedTexture();
  }

  public applyLoadedTexture(): void {
    if (this.nozzleSprite) return;
    const tex = getLoadedBubbleNozzleTexture();
    if (!tex) return;

    const sprite = new Sprite(tex);
    sprite.anchor.set(0.5, 0.5);
    sprite.width = this.def.width * 1.1;
    sprite.height = 30;
    sprite.position.set(0, 6);
    this.nozzleGfx.visible = false;
    this.nozzleSprite = sprite;
    this.addChildAt(sprite, this.getChildIndex(this.nozzleGfx));
  }

  public setDifficultyMultiplier(mult: number): void {
    this.hazardSpeedMultiplier = mult;
  }

  public reset(): void {
    this.state = this.def.mode === 'continuous' ? 'ACTIVE' : 'OFF';
    this.timer = this.def.phaseOffsetS ?? 0;
    this.telegraphPulse = 0;
  }

  public isActive(): boolean {
    return this.state === 'ACTIVE';
  }

  public containsPoint(point: Vec2): boolean {
    const dx = point.x - this.nozzlePos.x;
    const dy = point.y - this.nozzlePos.y;
    // Project onto local stream axes (dir is -Y in local space)
    const along = dx * this.dir.x + dy * this.dir.y;
    const across = dx * this.perp.x + dy * this.perp.y;
    return (
      along >= 0 &&
      along <= this.def.length &&
      Math.abs(across) <= this.def.width * 0.5
    );
  }

  /**
   * Applies gentle lateral centering toward the jet axis when the hero is inside the stream.
   */
  public applyLateralCentering(body: PhysicsBody, dt: number): boolean {
    if (this.state !== 'ACTIVE' || body.state !== 'SWIMMING') return false;
    if (!this.containsPoint(body.position)) return false;

    const dx = body.position.x - this.nozzlePos.x;
    const dy = body.position.y - this.nozzlePos.y;
    const across = dx * this.perp.x + dy * this.perp.y;

    // Pull gently toward center axis
    const centeringAccel = -across * LEVEL1_CONSTANTS.JET_LATERAL_CENTERING * 8;
    body.velocity.x += this.perp.x * centeringAccel * dt;
    body.velocity.y += this.perp.y * centeringAccel * dt;
    return true;
  }

  public fixedUpdate(dt: number, worldTimeScale = 1): void {
    const scaledDt = dt * worldTimeScale;

    if (this.def.mode === 'pulsing') {
      const offDur = LEVEL1_CONSTANTS.JET_PULSE_OFF_S / Math.max(0.8, this.hazardSpeedMultiplier);
      // Telegraph must NEVER drop below 0.70 s
      const teleDur = Math.max(
        LEVEL1_CONSTANTS.MIN_TELEGRAPH_S,
        LEVEL1_CONSTANTS.JET_PULSE_TELEGRAPH_S,
      );
      const actDur = LEVEL1_CONSTANTS.JET_PULSE_ACTIVE_S;

      this.timer += scaledDt;
      if (this.state === 'OFF' && this.timer >= offDur) {
        this.timer -= offDur;
        this.state = 'TELEGRAPH';
      } else if (this.state === 'TELEGRAPH' && this.timer >= teleDur) {
        this.timer -= teleDur;
        this.state = 'ACTIVE';
      } else if (this.state === 'ACTIVE' && this.timer >= actDur) {
        this.timer -= actDur;
        this.state = 'OFF';
      }
    }

    this.telegraphPulse += scaledDt * 12;
  }

  public updateVisuals(dt: number, worldTimeScale = 1): void {
    const scaledDt = dt * worldTimeScale;

    if (this.state === 'ACTIVE') {
      this.streamBgGfx.alpha = 0.24;
      this.nozzleGfx.alpha = 1;
      this.nozzleGfx.x = Math.sin(this.telegraphPulse * 3.1) * 0.8;
      this.nozzleGlow.alpha = 0.65;
      this.ledGfx.tint = 0x3ae8ff;
      this.ledGfx.alpha = 1;
    } else if (this.state === 'TELEGRAPH') {
      this.streamBgGfx.alpha = 0.08 + Math.abs(Math.sin(this.telegraphPulse)) * 0.1;
      this.nozzleGfx.alpha = 0.9;
      this.nozzleGfx.x = 0;
      this.nozzleGlow.alpha = 0.2 + Math.abs(Math.sin(this.telegraphPulse)) * 0.35;
      this.ledGfx.tint = 0xffae33;
      this.ledGfx.alpha = 0.5 + 0.5 * Math.sin(this.telegraphPulse * 1.5);
    } else {
      this.streamBgGfx.alpha = 0.03;
      this.nozzleGfx.alpha = 0.65;
      this.nozzleGfx.x = 0;
      this.nozzleGlow.alpha = 0.08;
      this.ledGfx.tint = 0x334155;
      this.ledGfx.alpha = 0.6;
    }

    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (this.state === 'ACTIVE') {
        b.progress += b.speed * scaledDt;
        b.sprite.visible = true;
        b.sprite.alpha = 0.78 * (1 - b.progress * 0.55);
        b.sprite.scale.set(b.baseScale * (1 + b.progress * 0.15));
      } else if (this.state === 'TELEGRAPH') {
        // 3 larger slow warning bubbles escape near the grille
        if (b.isLarge && i < 6) {
          b.progress += b.speed * 0.24 * scaledDt;
          if (b.progress > 0.24) b.progress = 0;
          b.sprite.visible = true;
          b.sprite.alpha = 0.65 * (1 - b.progress * 3.2);
          b.sprite.scale.set(b.baseScale * 1.15);
        } else {
          b.sprite.visible = false;
        }
      } else {
        b.sprite.visible = false;
      }

      if (b.progress >= 1) {
        b.progress -= 1;
        b.lateral = (Math.random() - 0.5) * (this.def.width - 10);
      }

      const wobble = Math.sin(b.progress * 16 + b.lateral) * 3;
      b.sprite.position.set(b.lateral + wobble, -b.progress * this.def.length);
    }
  }

  private drawNozzle(): void {
    const w = this.def.width;
    // Flared steel bell housing
    this.nozzleGfx
      .poly([-w * 0.6, 6, -w * 0.52, -9, w * 0.52, -9, w * 0.6, 6])
      .fill(0x1e293b)
      .stroke({ width: 2, color: 0x52b7d8 });

    // Grille slats + cyan interior core
    this.nozzleGfx
      .rect(-w * 0.42, -5, w * 0.84, 7)
      .fill({ color: 0x38bdf8, alpha: 0.8 });

    for (let x = -w * 0.36; x <= w * 0.36; x += 8) {
      this.nozzleGfx
        .moveTo(x, -7)
        .lineTo(x, 4)
        .stroke({ width: 1.6, color: 0x0f172a });
    }

    // Base status LED
    this.ledGfx.circle(-w * 0.44, 1, 2.8).fill(0xffffff);
  }

  private drawStreamBg(): void {
    const w = this.def.width;
    const len = this.def.length;
    this.streamBgGfx
      .rect(-w * 0.5, -len, w, len)
      .fill({ color: 0x38bdf8, alpha: 0.5 });

    // Side flow guide lines
    this.streamBgGfx
      .moveTo(-w * 0.48, 0)
      .lineTo(-w * 0.48, -len)
      .moveTo(w * 0.48, 0)
      .lineTo(w * 0.48, -len)
      .stroke({ width: 1, color: 0x7dd3fc, alpha: 0.45 });
  }

  private initBubbles(): void {
    const tex = getLabBubbleTexture();
    const count = Math.max(12, Math.round(this.def.length / 20));
    for (let i = 0; i < count; i++) {
      const isLarge = i % 3 === 0;
      // 4-7 px small & 8-14 px large on a 16 px logical texture
      const baseScale = isLarge ? 0.52 + Math.random() * 0.34 : 0.26 + Math.random() * 0.18;
      const sprite = new Sprite(tex);
      sprite.anchor.set(0.5);
      sprite.scale.set(baseScale);

      const bubble: JetBubble = {
        sprite,
        progress: Math.random(),
        lateral: (Math.random() - 0.5) * (this.def.width - 10),
        speed: isLarge ? 0.75 + Math.random() * 0.45 : 0.95 + Math.random() * 0.65,
        baseScale,
        isLarge,
      };
      this.bubbles.push(bubble);
      this.bubblesContainer.addChild(sprite);
    }
  }
}
