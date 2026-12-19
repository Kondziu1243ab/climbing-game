import type { Collider, RectShape, Vec2 } from '../../physics/types';
import { easeInOutSine } from './easing';

/**
 * Moving platform (plan 05, stage P): a kinematic solid on a straight track from `from` to `to`
 * (top-left corners of the rectangle). The player attached to it rides along (the runtime moves
 * the body by `delta`); it never crushes: a platform sliding into an attached player pushes it
 * off (`PhysicsWorld.resolveAttachedOverlap`), and level validation keeps every track clear of
 * walls.
 *
 * - `shuttle`: runs back and forth for ever: dwell at A → ride → dwell at B → ride back.
 * - `lift`: waits at A until `start()` (a script action), rides once and stays at B.
 */
export interface MovingPlatformDef {
  /** Script id (lifts are started by it). */
  id?: string;
  kind: 'shuttle' | 'lift';
  /** Top-left corner at the start and at the end of the track. */
  from: Vec2;
  to: Vec2;
  w: number;
  h: number;
  /** Default `SAFE_STICKY`; a slick platform (`NON_STICKY`) is only a place to bounce off. */
  surface?: 'SAFE_STICKY' | 'NON_STICKY';
  /** Seconds of one ride from end to end. */
  travel: number;
  /** Seconds standing still at each end (shuttle only). */
  dwell?: number;
  /** Start offset in seconds into the cycle (shuttle only). */
  offset?: number;
  /**
   * Shuttle only: stands at A, powered down, until `start()` (a script action, e.g. after a sensor
   * is shot with ink); then it runs for ever, starting with a dwell at A. Never strands the player.
   */
  idle?: boolean;
  /** Lift only: a quake striking near it starts the ride (plan 09: tables sliding in the mess). */
  quake?: boolean;
}

/** A shuttle never stands still for less than this (the player must be able to land on it). */
export const MIN_PLATFORM_DWELL_S = 0.8;
/** A ride is never faster than this, whatever the difficulty (readable motion). */
export const MIN_PLATFORM_TRAVEL_S = 1;
/** The platform trembles for this long before every ride (telegraph). */
export const PLATFORM_TELEGRAPH_S = 0.45;

export type PlatformPhase = 'dwell' | 'telegraph' | 'ride';

export class MovingPlatform {
  public readonly collider: Collider;
  public readonly shape: RectShape;
  public phase: PlatformPhase = 'dwell';
  /** 0..1 progress through the telegraph (while `phase === 'telegraph'`). */
  public telegraphProgress = 0;
  /** Position change in the last `update` (the runtime carries an attached player by it). */
  public readonly delta: Vec2 = { x: 0, y: 0 };
  /** Position along the track, 0 = at `from`, 1 = at `to`. */
  public u = 0;

  private readonly dwell: number;
  private readonly travel: number;
  private readonly period: number;
  private time = 0;
  /** Lift: -1 waiting at A, otherwise seconds into the ride (stays at B after the ride). */
  private rideTime = -1;
  /** Idle shuttle: false until started. */
  private powered = true;

  /** `speedMultiplier`: difficulty hazard speed (>1 = faster, shorter dwells and rides, within limits). */
  constructor(id: string, public readonly def: MovingPlatformDef, speedMultiplier = 1) {
    const k = speedMultiplier > 0 ? 1 / speedMultiplier : 1;
    this.travel = Math.max(Math.min(MIN_PLATFORM_TRAVEL_S, def.travel), def.travel * k);
    const dwell = def.dwell ?? MIN_PLATFORM_DWELL_S;
    this.dwell = Math.max(Math.min(MIN_PLATFORM_DWELL_S, dwell), dwell * k);
    this.period = 2 * (this.dwell + this.travel);
    this.shape = { kind: 'rect', x: def.from.x, y: def.from.y, w: def.w, h: def.h };
    this.collider = { id, shape: this.shape, surface: def.surface ?? 'SAFE_STICKY', enabled: true };
    this.reset();
  }

  public get id(): string {
    return this.collider.id;
  }

  /** True while the platform is travelling. */
  public get moving(): boolean {
    return this.phase === 'ride';
  }

  /** False while an idle shuttle waits to be started. */
  public get running(): boolean {
    return this.def.kind === 'shuttle' ? this.powered : this.rideTime >= 0;
  }

  public reset(): void {
    this.powered = !this.def.idle;
    this.time = this.def.kind === 'shuttle' && this.powered ? this.wrap(this.def.offset ?? 0) : 0;
    this.rideTime = -1;
    if (this.def.kind === 'shuttle') this.updateShuttle(0);
    else this.apply(0, true);
    this.delta.x = 0;
    this.delta.y = 0;
  }

  /** Lift: starts the ride; idle shuttle: powers it up (no effect otherwise). */
  public start(): void {
    if (this.def.kind === 'lift' && this.rideTime < 0) this.rideTime = 0;
    if (this.def.kind === 'shuttle' && !this.powered) {
      this.powered = true;
      this.time = 0;
    }
  }

  /** Lift: jumps to the end of the track at once (restart past the ride); idle shuttle: starts. */
  public finishRide(): void {
    if (this.def.kind === 'shuttle') {
      this.start();
      return;
    }
    this.rideTime = this.travel;
    this.apply(1, true);
  }

  public update(dt: number): void {
    const before = { x: this.shape.x, y: this.shape.y };
    if (this.def.kind === 'shuttle') {
      if (this.powered) this.updateShuttle(dt);
    } else this.updateLift(dt);
    this.delta.x = this.shape.x - before.x;
    this.delta.y = this.shape.y - before.y;
  }

  private wrap(t: number): number {
    return ((t % this.period) + this.period) % this.period;
  }

  private updateShuttle(dt: number): void {
    this.time = this.wrap(this.time + dt);
    const t = this.time;
    const { dwell, travel } = this;
    let u: number;
    let wait = -1; // seconds left of the current dwell (-1: riding)
    if (t < dwell) {
      u = 0;
      wait = dwell - t;
    } else if (t < dwell + travel) {
      u = easeInOutSine((t - dwell) / travel);
    } else if (t < 2 * dwell + travel) {
      u = 1;
      wait = 2 * dwell + travel - t;
    } else {
      u = 1 - easeInOutSine((t - 2 * dwell - travel) / travel);
    }
    this.setPhase(wait, u);
  }

  private updateLift(dt: number): void {
    if (this.rideTime < 0) {
      this.apply(0, true); // waiting at A: no telegraph
      return;
    }
    this.rideTime = Math.min(this.travel, this.rideTime + dt);
    const u = easeInOutSine(this.rideTime / this.travel);
    this.phase = this.rideTime < this.travel ? 'ride' : 'dwell';
    this.telegraphProgress = 0;
    this.apply(u);
  }

  private setPhase(wait: number, u: number): void {
    if (wait < 0) {
      this.phase = 'ride';
      this.telegraphProgress = 0;
    } else if (wait < PLATFORM_TELEGRAPH_S) {
      this.phase = 'telegraph';
      this.telegraphProgress = 1 - wait / PLATFORM_TELEGRAPH_S;
    } else {
      this.phase = 'dwell';
      this.telegraphProgress = 0;
    }
    this.apply(u);
  }

  private apply(u: number, resetPhase = false): void {
    this.u = u;
    this.shape.x = this.def.from.x + (this.def.to.x - this.def.from.x) * u;
    this.shape.y = this.def.from.y + (this.def.to.y - this.def.from.y) * u;
    if (resetPhase) {
      this.phase = 'dwell';
      this.telegraphProgress = 0;
    }
  }
}
