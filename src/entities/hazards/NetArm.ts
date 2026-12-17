import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Collider, RectShape, SurfaceType, Vec2 } from '../../physics/types';
import { CycleTimeline, type CycleTiming } from './CycleTimeline';
import { backOut, easeInOutSine } from './easing';
import { LAB_CONSTANTS as L } from './labConstants';

export interface NetArmDef {
  /** Wall the housing is mounted on. */
  side: 'left' | 'right';
  /** Centre Y of the band the net blocks. */
  y: number;
  /** Reach of the extended head from the housing face (px). */
  reach?: number;
  /** Defaults to the level-wide standard rhythm (LAB_CONSTANTS.NET_TIMING). */
  timing?: CycleTiming;
  /** Start offset (s); a partner net uses half the cycle. */
  offset?: number;
  /** Has a lens that ink can blind (§2.4 of the enemies doc). */
  sensor?: boolean | Vec2;
  /** Machine group: a group sensor (`GroupSensor`) with this group shuts the arm down. */
  group?: string;
  /** Housing surface (default SAFE_STICKY: the housing is part of the wall). */
  housingSurface?: Exclude<SurfaceType, 'HAZARD' | 'BOUNCE_PAD'>;
}

/**
 * Capture net on a telescopic arm (`opis-przeciwnikow.md` §2): rest → telegraph → fast extend
 * with a slight overshoot → hold → smooth retract. The head is a HAZARD that throws the player
 * toward the channel centre; the shaft behind it is a bouncy NON_STICKY solid.
 * A sensor blinded by ink keeps the arm retracted, and the arm only rejoins its rhythm at the
 * next rest phase so it never extends without a warning.
 */
export class NetArm {
  public readonly housing: Collider;
  public readonly shaft: Collider;
  public readonly head: Collider;
  public readonly timeline: CycleTimeline;
  /** 0..~1.1 (overshoot) — how far the head is out, as a fraction of the reach. */
  public extension = 0;
  public readonly reach: number;
  public readonly sensorPosition: Vec2 | null;
  public blindTimer = 0;
  /** Shut down by its group sensor: stays retracted until the next reset. */
  public offline = false;
  /** After blindness the arm waits for the next rest phase before following the rhythm again. */
  private waitingForRest = false;

  private readonly housingShape: RectShape;
  private readonly shaftShape: RectShape;
  private readonly headShape: RectShape;
  /** X of the housing face (where the arm leaves the housing). */
  public readonly faceX: number;
  public readonly dir: 1 | -1;

  constructor(id: string, public readonly def: NetArmDef, speedMultiplier = 1) {
    this.reach = def.reach ?? L.NET_REACH;
    this.dir = def.side === 'left' ? 1 : -1;
    const wallX = def.side === 'left' ? 0 : C.WORLD_WIDTH;
    this.faceX = wallX + this.dir * L.NET_HOUSING_W;

    this.housingShape = {
      kind: 'rect',
      x: def.side === 'left' ? wallX : wallX - L.NET_HOUSING_W,
      y: def.y - L.NET_HOUSING_H / 2,
      w: L.NET_HOUSING_W,
      h: L.NET_HOUSING_H,
    };
    this.shaftShape = { kind: 'rect', x: this.faceX, y: def.y - L.NET_SHAFT_H / 2, w: 0, h: L.NET_SHAFT_H };
    this.headShape = { kind: 'rect', x: this.faceX, y: def.y - L.NET_HEAD_H / 2, w: L.NET_HEAD_W, h: L.NET_HEAD_H };

    this.housing = { id: `${id}-housing`, shape: this.housingShape, surface: def.housingSurface ?? 'SAFE_STICKY', enabled: true };
    this.shaft = { id: `${id}-shaft`, shape: this.shaftShape, surface: 'NON_STICKY', enabled: false };
    this.head = {
      id: `${id}-head`,
      shape: this.headShape,
      surface: 'HAZARD',
      enabled: false,
      knockback: { kind: 'toward-center' },
      tag: 'net',
    };
    this.sensorPosition =
      typeof def.sensor === 'object'
        ? { ...def.sensor }
        : def.sensor
          ? { x: wallX + this.dir * (L.NET_HOUSING_W / 2), y: def.y - L.NET_HOUSING_H / 2 + L.SENSOR_RADIUS + 3 }
          : null;

    const timing: CycleTiming = def.timing ?? L.NET_TIMING;
    this.timeline = new CycleTimeline({ ...timing, offset: def.offset ?? timing.offset }, speedMultiplier);
    this.reset();
  }

  public get blinded(): boolean {
    return this.blindTimer > 0;
  }

  /** Whether the net follows its rhythm right now (not blinded or waiting to resync). */
  public get armed(): boolean {
    return !this.offline && !this.blinded && !this.waitingForRest;
  }

  /**
   * The group sensor was shorted: the arm retracts and stays in until the next reset.
   * TODO(animacje): ramię „zdycha” — dioda gaśnie, głowica opada bezwładnie, iskra z obudowy.
   */
  public shutDown(): void {
    this.offline = true;
  }

  public blind(seconds: number = L.SENSOR_BLIND_S): void {
    if (!this.sensorPosition) return;
    this.blindTimer = Math.max(this.blindTimer, seconds);
    this.waitingForRest = true;
  }

  public update(dt: number): void {
    this.timeline.update(dt);
    if (this.blindTimer > 0) this.blindTimer = Math.max(0, this.blindTimer - dt);
    if (this.waitingForRest && this.blindTimer <= 0 && this.timeline.phase === 'rest') this.waitingForRest = false;

    if (this.armed) {
      this.extension = this.rhythmExtension();
    } else {
      // Retract at the normal recover speed and stay in.
      const recover = Math.max(0.1, this.timeline.duration('recover'));
      this.extension = Math.max(0, Math.min(this.extension, 1) - dt / recover);
    }
    this.applyGeometry();
  }

  public reset(): void {
    this.timeline.reset();
    this.blindTimer = 0;
    this.waitingForRest = false;
    this.offline = false;
    this.extension = this.rhythmExtension();
    this.applyGeometry();
  }

  private rhythmExtension(): number {
    const tl = this.timeline;
    switch (tl.phase) {
      case 'rest':
      case 'telegraph':
        return 0;
      case 'active':
        return tl.phaseTime < L.NET_EXTEND_S ? backOut(tl.phaseTime / L.NET_EXTEND_S) : 1;
      case 'recover':
        return 1 - easeInOutSine(tl.progress);
    }
  }

  private applyGeometry(): void {
    const out = Math.max(0, this.extension) * this.reach;
    const tipX = this.faceX + this.dir * out;
    // Head sits at the tip, facing the channel.
    this.headShape.x = this.dir > 0 ? Math.max(this.faceX, tipX - L.NET_HEAD_W) : Math.min(this.faceX - L.NET_HEAD_W, tipX);
    const shaftLen = Math.max(0, out - L.NET_HEAD_W);
    this.shaftShape.w = shaftLen;
    this.shaftShape.x = this.dir > 0 ? this.faceX : this.faceX - shaftLen;
    this.head.enabled = this.extension > L.NET_DANGER_FRACTION;
    this.shaft.enabled = shaftLen > 2;
  }
}
