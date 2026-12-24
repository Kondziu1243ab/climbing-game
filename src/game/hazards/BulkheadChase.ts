import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { LAB_CONSTANTS as L } from './labConstants';

export interface ChaseDef {
  /** The chase starts once the player climbs above this Y. */
  triggerY: number;
  /** Once the player holds on above this Y the line comes close and waits for their next jump. */
  waitY?: number;
  /** The chase stops for good once the player climbs above this Y (the purge valve). */
  stopY: number;
  /** Optional overrides of LAB_CONSTANTS.CHASE_* for this level. */
  baseSpeed?: number;
  startGap?: number;
  /** The chase only starts after the level script armed it (`arm()`); default: armed from the start. */
  requiresArm?: boolean;
}

/**
 * How much the difficulty's hazard speed changes the chase. Only half of it: the chase speed
 * is tuned close to a fluent player's pace, so a full ×1.25 on hard would make it unwinnable.
 */
export function chaseDifficultyFactor(hazardSpeedMultiplier: number): number {
  return 1 + (hazardSpeedMultiplier - 1) * L.CHASE_DIFFICULTY_SHARE;
}

/** `waiting`: the line has shown itself below the player and holds until they jump. */
export type ChaseState = 'idle' | 'waiting' | 'running' | 'stopped';
export type ChaseEvent = 'halted' | 'started' | 'caught' | 'stopped';

/**
 * It first rushes in close below the player and stops there, so nobody misses it, then sets off
 * with the player's first jump, gathering speed.
 *
 * Closing bulkheads chasing the player up the ventilation shaft (§3.8 of the Level 1 plan).
 * Advanced with REAL time, so aim slow-motion gives no advantage. Rubber-banded both ways:
 * speeds up when the player gets far ahead and slows down briefly after the player is hit.
 * Pure logic: `lineY` is the world Y of the cut-off edge (everything below is closed).
 */
export class BulkheadChase {
  public state: ChaseState = 'idle';
  public lineY = Number.POSITIVE_INFINITY;
  public speed = 0;
  /** Whether crossing `triggerY` starts the chase. */
  public armed: boolean;
  private slowTimer = 0;
  /** Where the line stops when it shows itself. */
  private holdY = Number.POSITIVE_INFINITY;
  /** Seconds since it set off from there. */
  private rampS = 0;
  private readonly baseSpeed: number;
  private readonly startGap: number;

  constructor(
    public readonly def: ChaseDef,
    speedMultiplier = 1,
  ) {
    this.baseSpeed = (def.baseSpeed ?? L.CHASE_BASE_SPEED) * speedMultiplier;
    this.startGap = def.startGap ?? L.CHASE_START_GAP;
    this.armed = !def.requiresArm;
  }

  public arm(): void {
    this.armed = true;
  }

  public get running(): boolean {
    return this.state === 'running';
  }

  /** On show: waiting below the player or after them. */
  public get active(): boolean {
    return this.state === 'waiting' || this.state === 'running';
  }

  /** Distance from the player down to the bulkhead line (px, > 0 while safe). */
  public gap(playerY: number): number {
    return this.lineY - playerY;
  }

  /** 0 (far) … 1 (touching), for the proximity indicator. */
  public proximity(playerY: number): number {
    if (!this.active) return 0;
    const gap = this.gap(playerY);
    return Math.max(0, Math.min(1, 1 - gap / L.CHASE_NEAR_GAP));
  }

  /** Sets off after the player; a line not on show yet rushes in first. */
  public start(playerY: number): void {
    if (this.state !== 'waiting') this.appear(playerY);
    this.state = 'running';
  }

  private appear(playerY: number): void {
    this.holdY = playerY + this.startGap;
    this.lineY = this.holdY + L.CHASE_APPROACH_FROM;
    this.slowTimer = 0;
    this.rampS = 0;
  }

  /** Moves the line toward its waiting place; true while it is still on the way there. */
  private approach(realDt: number): boolean {
    if (this.lineY <= this.holdY) return false;
    this.speed = L.CHASE_APPROACH_SPEED;
    this.lineY = Math.max(this.holdY, this.lineY - this.speed * realDt);
    return true;
  }

  public stop(): void {
    if (this.active) this.state = 'stopped';
  }

  public reset(): void {
    this.state = 'idle';
    this.lineY = Number.POSITIVE_INFINITY;
    this.speed = 0;
    this.slowTimer = 0;
    this.holdY = Number.POSITIVE_INFINITY;
    this.rampS = 0;
    this.armed = !this.def.requiresArm;
  }

  /** Brief slow-down so a hit player can still recover. */
  public onPlayerHit(): void {
    this.slowTimer = L.CHASE_HIT_SLOW_S;
  }

  /**
   * Advances by real seconds. Returns what happened this step, if anything.
   * @param attached the player holds on to something (a jump lets go)
   */
  public update(realDt: number, playerY: number, attached = false): ChaseEvent | null {
    if (this.state === 'idle') {
      if (this.armed && playerY <= this.def.triggerY) {
        this.start(playerY);
        return 'started';
      }
      if (this.armed && attached && this.def.waitY !== undefined && playerY <= this.def.waitY) {
        this.appear(playerY);
        this.state = 'waiting';
      }
      return null;
    }
    if (this.state === 'waiting') {
      if (!attached || playerY <= this.def.triggerY) {
        this.start(playerY);
        return 'started';
      }
      const arrived = this.approach(realDt) && this.lineY <= this.holdY;
      if (this.lineY <= this.holdY) this.speed = 0;
      return arrived ? 'halted' : null;
    }
    if (this.state !== 'running') return null;
    if (playerY <= this.def.stopY) {
      this.stop();
      return 'stopped';
    }

    if (this.approach(realDt)) return this.touches(playerY) ? 'caught' : null;

    const gap = this.gap(playerY);
    let speed = this.baseSpeed + Math.max(0, gap - L.CHASE_FAR_GAP) * L.CHASE_CATCHUP_PER_PX;
    speed = Math.min(speed, L.CHASE_MAX_SPEED);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - realDt);
      speed *= L.CHASE_HIT_SLOW_FACTOR;
    }
    this.rampS = Math.min(L.CHASE_RAMP_S, this.rampS + realDt);
    speed *= this.rampS / L.CHASE_RAMP_S;
    this.speed = speed;
    this.lineY -= speed * realDt;

    return this.touches(playerY) ? 'caught' : null;
  }

  private touches(playerY: number): boolean {
    return playerY > this.lineY - C.PLAYER_HURTBOX_R;
  }
}
