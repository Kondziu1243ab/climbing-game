import { Container, Graphics } from 'pixi.js';
import type { DirectionalForceZone, PhysicsBody, Vec2 } from '../../../physics/types';
import { LEVEL1_CONSTANTS } from '../constants';
import { altToY, type BubbleJetDef } from '../types';

type JetState = 'OFF' | 'TELEGRAPH' | 'ACTIVE';

interface JetBubble {
  gfx: Graphics;
  progress: number; // 0..1 along length
  lateral: number;  // -halfW..halfW
  speed: number;
  size: number;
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

    this.drawNozzle();
    this.drawStreamBg();
    this.initBubbles();

    this.addChild(this.streamBgGfx, this.bubblesContainer, this.nozzleGfx);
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
    } else if (this.state === 'TELEGRAPH') {
      this.streamBgGfx.alpha = 0.08 + Math.abs(Math.sin(this.telegraphPulse)) * 0.1;
      this.nozzleGfx.alpha = 0.85 + Math.sin(this.telegraphPulse) * 0.15;
    } else {
      this.streamBgGfx.alpha = 0.03;
      this.nozzleGfx.alpha = 0.6;
    }

    for (const b of this.bubbles) {
      if (this.state === 'ACTIVE') {
        b.progress += b.speed * scaledDt;
        b.gfx.visible = true;
        b.gfx.alpha = 0.65 * (1 - b.progress * 0.55);
      } else if (this.state === 'TELEGRAPH') {
        // A few warning bubbles escape near the grille
        b.progress += b.speed * 0.22 * scaledDt;
        if (b.progress > 0.22) b.progress = 0;
        b.gfx.visible = true;
        b.gfx.alpha = 0.45 * (1 - b.progress * 3);
      } else {
        b.gfx.visible = false;
      }

      if (b.progress >= 1) {
        b.progress -= 1;
        b.lateral = (Math.random() - 0.5) * (this.def.width - 10);
      }

      const wobble = Math.sin(b.progress * 16 + b.lateral) * 3;
      b.gfx.position.set(b.lateral + wobble, -b.progress * this.def.length);
    }
  }

  private drawNozzle(): void {
    const w = this.def.width;
    this.nozzleGfx
      .roundRect(-w * 0.54, -8, w * 1.08, 16, 4)
      .fill(0x1e293b)
      .stroke({ width: 2, color: 0x52b7d8 });

    // Grille slats + cyan glow
    this.nozzleGfx
      .rect(-w * 0.4, -3, w * 0.8, 6)
      .fill({ color: 0x38bdf8, alpha: 0.75 });

    for (let x = -w * 0.35; x <= w * 0.35; x += 9) {
      this.nozzleGfx
        .moveTo(x, -6)
        .lineTo(x, 6)
        .stroke({ width: 1.5, color: 0x0f172a });
    }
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
    const count = Math.max(10, Math.round(this.def.length / 22));
    for (let i = 0; i < count; i++) {
      const size = 2.2 + Math.random() * 3.4;
      const gfx = new Graphics()
        .circle(0, 0, size)
        .fill({ color: 0xe0f2fe, alpha: 0.7 })
        .stroke({ width: 1, color: 0x7dd3fc, alpha: 0.85 });

      const bubble: JetBubble = {
        gfx,
        progress: Math.random(),
        lateral: (Math.random() - 0.5) * (this.def.width - 10),
        speed: 0.85 + Math.random() * 0.65,
        size,
      };
      this.bubbles.push(bubble);
      this.bubblesContainer.addChild(gfx);
    }
  }
}
