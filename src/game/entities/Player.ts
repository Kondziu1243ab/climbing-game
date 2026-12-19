import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { evaluateShot, type ShotOutcome } from '../../physics/slingshot';
import type { PhysicsBody, Vec2 } from '../../physics/types';

export interface PlayerOptions {
  maxHp?: number;
  /** Multiplies ink restored by shrimps (difficulty setting). */
  inkRestoreMultiplier?: number;
}

export interface PlayerStats {
  jumps: number;
  shrimps: number;
  hits: number;
}

/**
 * Player entity ("Oktuś" / Obiekt #08): state machine ATTACHED / SWIMMING / HURT_KNOCKBACK,
 * ink and HP from `designs/physics-main-mechanics.md` §3, §6, §8. Pure logic, no rendering.
 */
export class Player {
  public readonly maxHp: number;
  public readonly inkRestoreMultiplier: number;

  public hp: number;
  public ink: number = C.INK_MAX;
  public invulnerabilityTimer = 0;
  public hitstunTimer = 0;
  public reattachCooldown = 0;
  /** Remaining real seconds of aim slow-motion for the current flight. */
  public slowmoBudget: number = C.MAX_AIM_SLOWMO_S;

  /** Debug toggles. */
  public infiniteInk = false;
  private strandedTimer = 0;
  /** Set when the stranded reserve was just granted; the scene reads and clears it (feedback). */
  public reserveGranted = false;
  public godMode = false;

  public readonly stats: PlayerStats = { jumps: 0, shrimps: 0, hits: 0 };

  public readonly body: PhysicsBody = {
    position: { x: C.WORLD_WIDTH / 2, y: 0 },
    velocity: { x: 0, y: 0 },
    mass: 1,
    radius: C.PLAYER_PHYSICS_R,
    state: 'ATTACHED',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
    impulseMultiplier: 1,
    canAttach: false,
  };

  private inkRefillRate = 0;

  constructor(options: PlayerOptions = {}) {
    this.maxHp = options.maxHp ?? C.PLAYER_MAX_HP;
    this.inkRestoreMultiplier = options.inkRestoreMultiplier ?? 1;
    this.hp = this.maxHp;
  }

  public get state(): PhysicsBody['state'] {
    return this.body.state;
  }

  public get isDead(): boolean {
    return this.hp <= 0;
  }

  /** Whether a pull should show the aim (and slow time in water). */
  public get canAim(): boolean {
    return this.body.state !== 'HURT_KNOCKBACK' && (this.ink > 0 || this.infiniteInk);
  }

  /** Advances timers by the (scaled) world dt. Call before the physics step. */
  public update(dt: number): void {
    this.invulnerabilityTimer = Math.max(0, this.invulnerabilityTimer - dt);
    this.reattachCooldown = Math.max(0, this.reattachCooldown - dt);

    if (this.body.state === 'HURT_KNOCKBACK') {
      this.hitstunTimer -= dt;
      if (this.hitstunTimer <= 0) {
        this.hitstunTimer = 0;
        this.body.state = 'SWIMMING';
      }
    }

    // Safety net: stranded with no ink on a non-sticky surface (glass) -> a small reserve appears.
    if (this.ink <= 0 && !this.infiniteInk && this.body.state === 'SWIMMING' && Math.hypot(this.body.velocity.x, this.body.velocity.y) < C.STRANDED_SPEED) {
      this.strandedTimer += dt;
      if (this.strandedTimer >= C.STRANDED_RESERVE_DELAY_S) {
        this.strandedTimer = 0;
        this.ink = C.INK_COST_MAX;
        this.reserveGranted = true;
      }
    } else {
      this.strandedTimer = 0;
    }

    if (this.body.state === 'ATTACHED' && this.ink < C.INK_MAX) {
      this.ink = Math.min(C.INK_MAX, this.ink + this.inkRefillRate * dt);
    }

    this.body.canAttach = this.body.state === 'SWIMMING' && this.reattachCooldown <= 0;
  }

  /**
   * Releases the slingshot with the given pull vector. Launches from a wall or dashes
   * mid-water (overwriting the current velocity). Returns what happened.
   */
  public tryLaunch(pull: Vec2, maxDrag: number): ShotOutcome {
    if (this.body.state === 'HURT_KNOCKBACK') return { kind: 'cancelled' };

    const attached = this.body.state === 'ATTACHED';
    const outcome = evaluateShot({
      pull,
      maxDrag,
      ink: this.ink,
      attachedNormal: attached ? this.body.surfaceNormal : null,
      impulseMultiplier: this.body.impulseMultiplier,
      infiniteInk: this.infiniteInk,
    });

    if (outcome.kind !== 'launch') return outcome;

    this.ink = Math.max(0, this.ink - outcome.inkCost);
    this.body.velocity.x = outcome.velocity.x;
    this.body.velocity.y = outcome.velocity.y;
    if (attached) {
      this.reattachCooldown = C.REATTACH_COOLDOWN_S;
    }
    this.body.state = 'SWIMMING';
    this.body.canAttach = false;
    this.stats.jumps++;
    return outcome;
  }

  /** Called by the scene after the physics world attached the body to a SAFE_STICKY surface. */
  public onAttached(noInkRefill = false): void {
    this.slowmoBudget = C.MAX_AIM_SLOWMO_S;
    // Clinging refills the ink at once — except on a surface that gives no rest (the river's jellies).
    this.inkRefillRate = noInkRefill ? 0 : C.INK_MAX / C.ATTACH_INK_REFILL_S;
  }

  /**
   * Applies a hit from a hazard. `awayNormal` points from the hazard toward the player.
   * Returns false when the hit was ignored (invulnerable or god mode).
   */
  public takeHit(awayNormal: Vec2): boolean {
    if (this.invulnerabilityTimer > 0 || this.isDead) return false;

    if (!this.godMode) this.hp -= 1;
    this.stats.hits++;
    this.invulnerabilityTimer = C.INVULNERABILITY_S;
    this.hitstunTimer = C.HITSTUN_S;
    this.body.state = 'HURT_KNOCKBACK';
    this.body.canAttach = false;

    // Knock away from the hazard, nudged slightly upward toward safety.
    let kx = awayNormal.x;
    let ky = awayNormal.y - 0.25;
    const len = Math.hypot(kx, ky) || 1;
    kx /= len;
    ky /= len;
    this.body.velocity.x = kx * C.KNOCKBACK_SPEED;
    this.body.velocity.y = ky * C.KNOCKBACK_SPEED;
    return true;
  }

  /** §6.2: shrimp restores ink and cancels the current fall. */
  public collectShrimp(): void {
    this.ink = Math.min(C.INK_MAX, this.ink + C.SHRIMP_INK_RESTORE * this.inkRestoreMultiplier);
    if (this.body.state !== 'ATTACHED' && this.body.velocity.y > 0) {
      this.body.velocity.y = 0;
    }
    this.stats.shrimps++;
  }

  /** Spends real time of aim slow-motion; returns whether any budget is left. */
  public consumeSlowmo(realDt: number): boolean {
    if (this.slowmoBudget <= 0) return false;
    this.slowmoBudget = Math.max(0, this.slowmoBudget - realDt);
    return true;
  }

  public respawn(position: Vec2, normal: Vec2 = { x: 0, y: -1 }): void {
    this.hp = this.maxHp;
    this.ink = C.INK_MAX;
    this.invulnerabilityTimer = 0;
    this.hitstunTimer = 0;
    this.reattachCooldown = 0;
    this.slowmoBudget = C.MAX_AIM_SLOWMO_S;
    this.body.position.x = position.x;
    this.body.position.y = position.y;
    this.body.velocity.x = 0;
    this.body.velocity.y = 0;
    this.body.surfaceNormal = { x: normal.x, y: normal.y };
    this.body.state = 'ATTACHED';
    this.body.canAttach = false;
  }
}
