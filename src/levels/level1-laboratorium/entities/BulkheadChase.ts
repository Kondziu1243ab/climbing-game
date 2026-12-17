import gsap from 'gsap';
import { Container, Graphics, Sprite } from 'pixi.js';
import type { Hero } from '../../../hero';
import { resolveCircleAabb, type AabbRect } from '../../shared/LevelCollision';
import { LEVEL1_CONSTANTS } from '../constants';
import { getLoadedSluiceClampTexture } from '../LabTextures';
import { altToY, type SluiceClampDef } from '../types';

type ClampState = 'OPEN' | 'TELEGRAPH' | 'CLOSED';

/**
 * Side sluice clamp in Section 5.
 * Always leaves >= 130 px clearance in the center.
 * Front edge is HAZARD (knockback upward/inward only, never downward into chase).
 */
export class SluiceClamp extends Container {
  public readonly def: SluiceClampDef;

  private readonly leftBolt = new Graphics();
  private readonly rightBolt = new Graphics();
  private readonly guideLine = new Graphics();
  private appliedTexture = false;

  private state: ClampState = 'OPEN';
  private timer = 0;
  private extendPx = 0;
  private readonly maxBoltWidth: number;
  private hazardSpeedMultiplier = 1;

  constructor(def: SluiceClampDef) {
    super();
    this.def = def;
    this.timer = def.phaseOffsetS ?? 0;

    const channelW = def.rightWallX - def.leftWallX;
    this.maxBoltWidth = Math.max(
      24,
      (channelW - LEVEL1_CONSTANTS.CLAMP_MIN_CLEARANCE_PX) * 0.5,
    );

    this.position.set(0, altToY(def.alt));
    this.drawBolts();
    this.drawGuide();

    this.addChild(this.guideLine, this.leftBolt, this.rightBolt);
    this.syncBoltPositions();
    this.applyLoadedTexture();
  }

  public applyLoadedTexture(): void {
    if (this.appliedTexture) return;
    const tex = getLoadedSluiceClampTexture();
    if (!tex) return;
    this.appliedTexture = true;

    const w = this.maxBoltWidth + 12;
    const left = new Sprite(tex);
    left.anchor.set(1, 0.5);
    left.width = w;
    left.height = 30;
    left.position.set(0, 0);
    this.leftBolt.addChild(left);

    const right = new Sprite(tex);
    right.anchor.set(1, 0.5);
    right.width = w;
    right.height = 30;
    right.scale.x = -Math.abs(right.scale.x);
    right.position.set(0, 0);
    this.rightBolt.addChild(right);
  }

  public setDifficultyMultiplier(mult: number): void {
    this.hazardSpeedMultiplier = mult;
  }

  public reset(): void {
    this.state = 'OPEN';
    this.timer = this.def.phaseOffsetS ?? 0;
    this.extendPx = 0;
    this.guideLine.visible = false;
    this.syncBoltPositions();
  }

  public fixedUpdate(dt: number, worldTimeScale = 1): void {
    const scaledDt = dt * worldTimeScale;
    this.timer += scaledDt;

    const openDur =
      LEVEL1_CONSTANTS.CLAMP_OPEN_S / Math.max(0.8, this.hazardSpeedMultiplier);
    const teleDur = Math.max(
      LEVEL1_CONSTANTS.MIN_TELEGRAPH_S,
      LEVEL1_CONSTANTS.CLAMP_TELEGRAPH_S,
    );
    const closedDur = LEVEL1_CONSTANTS.CLAMP_CLOSED_S;

    if (this.state === 'OPEN' && this.timer >= openDur) {
      this.timer -= openDur;
      this.state = 'TELEGRAPH';
      this.guideLine.visible = true;
    } else if (this.state === 'TELEGRAPH' && this.timer >= teleDur) {
      this.timer -= teleDur;
      this.state = 'CLOSED';
      this.guideLine.visible = false;
    } else if (this.state === 'CLOSED' && this.timer >= closedDur) {
      this.timer -= closedDur;
      this.state = 'OPEN';
    }

    const targetExtend = this.state === 'CLOSED' ? this.maxBoltWidth : 10;
    this.extendPx += (targetExtend - this.extendPx) * Math.min(1, scaledDt * 18);
    this.syncBoltPositions();

    if (this.state === 'TELEGRAPH') {
      this.guideLine.alpha = 0.4 + 0.5 * Math.abs(Math.sin(this.timer * 18));
    }
  }

  public resolveCollision(hero: Hero): void {
    if (this.extendPx < 16) return;

    const boltH = 28;
    const leftRect: AabbRect = {
      x: this.def.leftWallX,
      y: this.y - boltH * 0.5,
      w: this.extendPx,
      h: boltH,
    };
    const rightRect: AabbRect = {
      x: this.def.rightWallX - this.extendPx,
      y: this.y - boltH * 0.5,
      w: this.extendPx,
      h: boltH,
    };

    for (const [rect, inwardDirX] of [
      [leftRect, 1] as const,
      [rightRect, -1] as const,
    ]) {
      const contact = resolveCircleAabb(hero.body.position, hero.body.radius, rect);
      if (!contact) continue;

      // Top/side does not trap downward; front face deals HAZARD with upward-inward knockback
      if (this.state === 'CLOSED' && contact.normal.y >= -0.3) {
        hero.handleSurfaceHit({
          type: 'HAZARD',
          contactPoint: contact.contactPoint,
          normal: { x: inwardDirX * 0.7, y: -0.71 },
          damageKind: 'generic',
        });
      } else {
        hero.body.position.x += contact.normal.x * contact.penetration;
        hero.body.position.y += contact.normal.y * contact.penetration;
      }
    }
  }

  private syncBoltPositions(): void {
    this.leftBolt.x = this.def.leftWallX + this.extendPx;
    this.rightBolt.x = this.def.rightWallX - this.extendPx;
  }

  private drawBolts(): void {
    const w = this.maxBoltWidth + 12;
    this.leftBolt
      .roundRect(-w, -14, w, 28, 4)
      .fill(0x273444)
      .stroke({ width: 2, color: 0xef4444 })
      .rect(-w + 8, -10, w - 16, 20)
      .fill(0x1b2634);
    this.leftBolt.rect(-7, -12, 7, 24).fill(0xff3b30);

    this.rightBolt
      .roundRect(0, -14, w, 28, 4)
      .fill(0x273444)
      .stroke({ width: 2, color: 0xef4444 })
      .rect(8, -10, w - 16, 20)
      .fill(0x1b2634);
    this.rightBolt.rect(0, -12, 7, 24).fill(0xff3b30);
  }

  private drawGuide(): void {
    // Guide rail + pulsing red/amber telegraph line
    this.guideLine
      .moveTo(this.def.leftWallX, 0)
      .lineTo(this.def.leftWallX + this.maxBoltWidth, 0)
      .moveTo(this.def.rightWallX, 0)
      .lineTo(this.def.rightWallX - this.maxBoltWidth, 0)
      .stroke({ width: 2.5, color: 0xff3b30, alpha: 0.8 })
      .circle(this.def.leftWallX + 8, 0, 3.5)
      .fill(0xff3b30)
      .circle(this.def.rightWallX - 8, 0, 3.5)
      .fill(0xff3b30);
    this.guideLine.visible = false;
  }
}

export interface BulkheadCallbacks {
  onBulkheadSlam?: () => void;
  onBulkheadCaught?: () => void;
}

/**
 * Section 5 rising lockdown bulkhead cutoff line + visual steel doors every 350 px.
 */
export class BulkheadChase extends Container {
  public active = false;
  public bulkheadAltitude = LEVEL1_CONSTANTS.CHASE_START_BULKHEAD_ALTITUDE;

  private readonly cutoffBar = new Graphics();
  private readonly redGlow = new Graphics();
  private readonly doors: { container: Container; left: Graphics; right: Graphics; alt: number; closed: boolean }[] = [];

  private mercyTimer = 0;
  private hazardSpeedMultiplier = 1;
  private callbacks: BulkheadCallbacks = {};
  private readonly tweens: gsap.core.Tween[] = [];

  constructor(callbacks: BulkheadCallbacks = {}) {
    super();
    this.callbacks = callbacks;

    this.redGlow.blendMode = 'add';
    this.cutoffBar
      .rect(0, 0, LEVEL1_CONSTANTS.WORLD_WIDTH, 900)
      .fill({ color: 0x0b0f17, alpha: 0.96 })
      .rect(0, 0, LEVEL1_CONSTANTS.WORLD_WIDTH, 10)
      .fill(0xff3b30);

    // Hazard chevron stripe along rising bulkhead edge
    for (let x = 0; x < LEVEL1_CONSTANTS.WORLD_WIDTH; x += 28) {
      this.cutoffBar
        .poly([x, 12, x + 14, 12, x + 22, 24, x + 8, 24])
        .fill({ color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW, alpha: 0.85 });
    }

    this.redGlow
      .rect(0, -54, LEVEL1_CONSTANTS.WORLD_WIDTH, 58)
      .fill({ color: 0xff3b30, alpha: 0.32 });

    // Visual bulkhead doors every 350 px across Section 5
    for (
      let alt = LEVEL1_CONSTANTS.CHASE_START_BULKHEAD_ALTITUDE + 350;
      alt < LEVEL1_CONSTANTS.EXIT_VALVE_ALTITUDE;
      alt += LEVEL1_CONSTANTS.BULKHEAD_VISUAL_INTERVAL_PX
    ) {
      const c = new Container();
      c.y = altToY(alt);
      const left = new Graphics()
        .rect(0, -13, 160, 26)
        .fill(0x1b2330)
        .stroke({ width: 2, color: 0x475569 })
        .rect(152, -11, 6, 22)
        .fill(0xff3b30);
      const right = new Graphics()
        .rect(0, -13, 160, 26)
        .fill(0x1b2330)
        .stroke({ width: 2, color: 0x475569 })
        .rect(2, -11, 6, 22)
        .fill(0xff3b30);
      left.x = -80;
      right.x = LEVEL1_CONSTANTS.WORLD_WIDTH - 80;
      c.addChild(left, right);
      this.addChild(c);
      this.doors.push({ container: c, left, right, alt, closed: false });
    }

    this.addChild(this.redGlow, this.cutoffBar);
    this.visible = false;
  }

  public setDifficultyMultiplier(mult: number): void {
    this.hazardSpeedMultiplier = mult;
  }

  public start(startAlt = LEVEL1_CONSTANTS.CHASE_START_BULKHEAD_ALTITUDE): void {
    this.active = true;
    this.visible = true;
    this.bulkheadAltitude = startAlt;
    this.mercyTimer = 0;
    this.syncCutoffY();
  }

  public stop(): void {
    this.active = false;
  }

  public reset(): void {
    for (const t of this.tweens) t.kill();
    this.tweens.length = 0;
    this.active = false;
    this.visible = false;
    this.mercyTimer = 0;
    this.bulkheadAltitude = LEVEL1_CONSTANTS.CHASE_START_BULKHEAD_ALTITUDE;
    for (const d of this.doors) {
      d.closed = false;
      d.left.x = -80;
      d.right.x = LEVEL1_CONSTANTS.WORLD_WIDTH - 80;
    }
    this.syncCutoffY();
  }

  public notifyHeroDamaged(): void {
    if (!this.active) return;
    this.mercyTimer = LEVEL1_CONSTANTS.BULKHEAD_MERCY_DURATION_S;
  }

  public fixedUpdate(dt: number, playerAltitudePx: number, worldTimeScale = 1): void {
    if (!this.active) return;
    const scaledDt = dt * worldTimeScale;

    if (this.mercyTimer > 0) {
      this.mercyTimer = Math.max(0, this.mercyTimer - scaledDt);
    }

    const dist = playerAltitudePx - this.bulkheadAltitude;
    let speed = LEVEL1_CONSTANTS.BULKHEAD_BASE_SPEED * this.hazardSpeedMultiplier;

    if (this.mercyTimer > 0) {
      speed = LEVEL1_CONSTANTS.BULKHEAD_MERCY_SPEED * Math.min(1, this.hazardSpeedMultiplier);
    } else if (dist > LEVEL1_CONSTANTS.BULKHEAD_RUBBERBAND_DIST_PX) {
      const t = Math.min(1, (dist - LEVEL1_CONSTANTS.BULKHEAD_RUBBERBAND_DIST_PX) / 300);
      const maxSpd = LEVEL1_CONSTANTS.BULKHEAD_MAX_SPEED * this.hazardSpeedMultiplier;
      speed = speed + (maxSpd - speed) * t;
    }

    this.bulkheadAltitude += speed * scaledDt;
    this.syncCutoffY();

    // Close visual bulkhead doors as the cutoff passes them
    for (const d of this.doors) {
      if (!d.closed && this.bulkheadAltitude >= d.alt) {
        d.closed = true;
        this.tweens.push(
          gsap.to(d.left, { x: 65, duration: 0.16, ease: 'power3.in' }),
          gsap.to(d.right, { x: LEVEL1_CONSTANTS.WORLD_WIDTH - 225, duration: 0.16, ease: 'power3.in' }),
        );
        this.callbacks.onBulkheadSlam?.();
      }
    }

    if (playerAltitudePx <= this.bulkheadAltitude + 16) {
      this.active = false;
      this.callbacks.onBulkheadCaught?.();
    }
  }

  private syncCutoffY(): void {
    const y = altToY(this.bulkheadAltitude);
    this.cutoffBar.y = y;
    this.redGlow.y = y;
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    for (const t of this.tweens) t.kill();
    this.tweens.length = 0;
    super.destroy(options);
  }
}
