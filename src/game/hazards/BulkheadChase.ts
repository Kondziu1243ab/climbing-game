import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { LAB_CONSTANTS as L } from './labConstants';

export interface ChaseDef {
  /** The chase starts once the player climbs above this Y. */
  triggerY: number;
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

export type ChaseState = 'idle' | 'running' | 'stopped';

/**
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

  /** Distance from the player down to the bulkhead line (px, > 0 while safe). */
  public gap(playerY: number): number {
    return this.lineY - playerY;
  }

  /** 0 (far) … 1 (touching), for the proximity indicator. */
  public proximity(playerY: number): number {
    if (!this.running) return 0;
    const gap = this.gap(playerY);
    return Math.max(0, Math.min(1, 1 - gap / L.CHASE_NEAR_GAP));
  }

  public start(playerY: number): void {
    this.state = 'running';
    this.lineY = playerY + this.startGap;
    this.slowTimer = 0;
  }

  public stop(): void {
    if (this.state === 'running') this.state = 'stopped';
  }

  public reset(): void {
    this.state = 'idle';
    this.lineY = Number.POSITIVE_INFINITY;
    this.speed = 0;
    this.slowTimer = 0;
    this.armed = !this.def.requiresArm;
  }

  /** Brief slow-down so a hit player can still recover. */
  public onPlayerHit(): void {
    this.slowTimer = L.CHASE_HIT_SLOW_S;
  }

  /**
   * Advances by real seconds. Returns 'started', 'caught', 'stopped' when that happened this step.
   */
  public update(realDt: number, playerY: number): 'started' | 'caught' | 'stopped' | null {
    if (this.state === 'idle') {
      if (this.armed && playerY <= this.def.triggerY) {
        this.start(playerY);
        return 'started';
      }
      return null;
    }
    if (this.state !== 'running') return null;
    if (playerY <= this.def.stopY) {
      this.stop();
      return 'stopped';
    }

    const gap = this.gap(playerY);
    let speed = this.baseSpeed + Math.max(0, gap - L.CHASE_FAR_GAP) * L.CHASE_CATCHUP_PER_PX;
    speed = Math.min(speed, L.CHASE_MAX_SPEED);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - realDt);
      speed *= L.CHASE_HIT_SLOW_FACTOR;
    }
    this.speed = speed;
    this.lineY -= speed * realDt;

    if (playerY > this.lineY - C.PLAYER_HURTBOX_R) return 'caught';
    return null;
  }
}
