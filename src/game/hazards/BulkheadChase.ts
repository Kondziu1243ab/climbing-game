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
  /** Level 2 (the moray): what the chase looks like in the greybox. Default: the lab bulkheads. */
  look?: 'bulkhead' | 'moray';
  /** Optional overrides of the rubber band (default: the LAB_CONSTANTS). */
  farGap?: number;
  catchupPerPx?: number;
  maxSpeed?: number;
  hitSlowFactor?: number;
  hitSlowS?: number;
  /** Closer than this the chase eases off for `mercyS` (the player has little room left). */
  mercyGap?: number;
  mercyS?: number;
  mercyFactor?: number;
  /** A lunge now and then (the moray's bite): the cut-off line jumps up for a moment. */
  lunge?: LungeDef;
}

export interface LungeDef {
  telegraph: number;
  active: number;
  /** How far the line jumps up (px). */
  reach: number;
  /** Seconds between lunges. */
  cooldown: number;
  /** A lunge starts only while the gap is in this range (px). */
  minGap: number;
  maxGap: number;
}

export type LungePhase = 'none' | 'telegraph' | 'lunge' | 'back';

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
  /** Lunge state (Level 2): the line jumps up by `lungeOffset` px while it bites. */
  public lungePhase: LungePhase = 'none';
  public lungeProgress = 0;
  public lungeOffset = 0;
  private lungeTimer = 0;
  private lungeCooldown = 0;
  private mercyLeft = 0;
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

  /** The line that kills: the cut-off line, lifted by a lunge in progress. */
  public get killY(): number {
    return this.lineY - this.lungeOffset;
  }

  public stop(): void {
    if (this.state === 'running') this.state = 'stopped';
    this.lungePhase = 'none';
    this.lungeOffset = 0;
    this.lungeProgress = 0;
  }

  public reset(): void {
    this.state = 'idle';
    this.lineY = Number.POSITIVE_INFINITY;
    this.speed = 0;
    this.slowTimer = 0;
    this.armed = !this.def.requiresArm;
    this.lungePhase = 'none';
    this.lungeProgress = 0;
    this.lungeOffset = 0;
    this.lungeTimer = 0;
    this.lungeCooldown = this.def.lunge?.cooldown ?? 0;
    this.mercyLeft = 0;
  }

  /** Brief slow-down so a hit player can still recover. */
  public onPlayerHit(): void {
    this.slowTimer = this.def.hitSlowS ?? L.CHASE_HIT_SLOW_S;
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
    const def = this.def;
    let speed = this.baseSpeed + Math.max(0, gap - (def.farGap ?? L.CHASE_FAR_GAP)) * (def.catchupPerPx ?? L.CHASE_CATCHUP_PER_PX);
    speed = Math.min(speed, def.maxSpeed ?? L.CHASE_MAX_SPEED);
    // The player has hardly any room left: the chase eases off for a moment (level 2).
    if (def.mercyGap !== undefined && gap < def.mercyGap) this.mercyLeft = def.mercyS ?? 2;
    if (this.mercyLeft > 0) {
      this.mercyLeft = Math.max(0, this.mercyLeft - realDt);
      speed *= def.mercyFactor ?? L.CHASE_HIT_SLOW_FACTOR;
    }
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - realDt);
      speed *= def.hitSlowFactor ?? L.CHASE_HIT_SLOW_FACTOR;
    }
    this.speed = speed;
    this.lineY -= speed * realDt;
    this.updateLunge(realDt, this.gap(playerY));

    if (playerY > this.killY - C.PLAYER_HURTBOX_R) return 'caught';
    return null;
  }

  /** The lunge: telegraph (jaws flare), a quick jump of the line, then it settles back. */
  private updateLunge(dt: number, gap: number): void {
    const lunge = this.def.lunge;
    if (!lunge) return;
    switch (this.lungePhase) {
      case 'none':
        this.lungeCooldown = Math.max(0, this.lungeCooldown - dt);
        if (this.lungeCooldown <= 0 && gap >= lunge.minGap && gap <= lunge.maxGap) {
          this.lungePhase = 'telegraph';
          this.lungeTimer = lunge.telegraph;
        }
        break;
      case 'telegraph':
        this.lungeTimer -= dt;
        this.lungeProgress = Math.min(1, 1 - Math.max(0, this.lungeTimer) / lunge.telegraph);
        if (this.lungeTimer <= 0) {
          this.lungePhase = 'lunge';
          this.lungeTimer = lunge.active;
          this.lungeProgress = 0;
        }
        break;
      case 'lunge': {
        this.lungeTimer -= dt;
        this.lungeProgress = Math.min(1, 1 - Math.max(0, this.lungeTimer) / lunge.active);
        // Fast out (ease-out), so the bite snaps.
        this.lungeOffset = lunge.reach * (1 - Math.pow(1 - this.lungeProgress, 3));
        if (this.lungeTimer <= 0) {
          this.lungePhase = 'back';
          this.lungeTimer = 0.5;
        }
        break;
      }
      case 'back':
        this.lungeTimer -= dt;
        this.lungeOffset = lunge.reach * Math.max(0, this.lungeTimer / 0.5);
        if (this.lungeTimer <= 0) {
          this.lungeOffset = 0;
          this.lungePhase = 'none';
          this.lungeProgress = 0;
          this.lungeCooldown = lunge.cooldown;
        }
        break;
    }
  }
}
