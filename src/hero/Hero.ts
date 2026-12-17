import { PHYSICS_CONSTANTS } from '../physics/constants';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { PhysicsBody, Vec2 } from '../physics/types';
import { HeroVfx } from './HeroVfx';
import { HeroView } from './HeroView';
import type {
  HeroAnimationState,
  HeroDamageKind,
  HeroEyeExpression,
  HeroSlingshotAim,
  HeroStateSnapshot,
  HeroSurfaceHit,
  HeroVfxCallbacks,
  InkLevelTier,
} from './types';

const DEG_TO_RAD = Math.PI / 180;
const WALL_MIN_ANGLE_SIN = Math.sin(10 * DEG_TO_RAD);
const HITSTUN_DURATION_S = 0.22;
const HITSTOP_DURATION_S = 0.045;
const NON_STICKY_RESTITUTION = 0.55;
const DEFAULT_BOUNCE_PAD_IMPULSE = 740;
const KNOCKBACK_SPEED = 360;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Complete hero module controller for Oktuś (Obiekt #08).
 * Owns physics body state, slingshot aiming, trajectory prediction,
 * ink economy, health/invulnerability, VFX emission, and HeroView animation sync.
 */
export class Hero {
  public readonly view = new HeroView();
  public readonly vfx = new HeroVfx();

  public maxHp: number = PHYSICS_CONSTANTS.PLAYER_MAX_HP;
  public hp: number = PHYSICS_CONSTANTS.PLAYER_MAX_HP;
  public maxInk: number = PHYSICS_CONSTANTS.INK_MAX;
  public ink: number = PHYSICS_CONSTANTS.INK_MAX;
  public infiniteInk = false;

  public invulnerabilityTimer = 0;
  public hitstunTimer = 0;
  public hitstopTimer = 0;
  public reattachCooldown = 0;
  public bulletTimeRemaining: number = PHYSICS_CONSTANTS.MAX_AIM_SLOWMO_S;

  public readonly body: PhysicsBody = {
    position: { x: PHYSICS_CONSTANTS.WORLD_WIDTH / 2, y: 0 },
    velocity: { x: 0, y: 0 },
    mass: 1,
    radius: PHYSICS_CONSTANTS.PLAYER_PHYSICS_R,
    state: 'ATTACHED',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
  };

  private animationOverride: HeroAnimationState | null = null;
  private isDragging = false;
  private dragStart: Vec2 = { x: 0, y: 0 };
  private dragCurrent: Vec2 = { x: 0, y: 0 };
  private dragViewportWidth: number = PHYSICS_CONSTANTS.WORLD_WIDTH;
  private worldTimeScale = 1;
  private swimBubbleTimer = 0;
  private vfxCallbacks: HeroVfxCallbacks = {};

  public setVfxCallbacks(callbacks: HeroVfxCallbacks): void {
    this.vfxCallbacks = callbacks;
  }

  public setPosition(x: number, y: number): void {
    this.body.position.x = x;
    this.body.position.y = y;
    this.view.position.set(x, y);
  }

  public reset(x: number, y: number, maxHp = this.maxHp): void {
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.ink = this.maxInk;
    this.invulnerabilityTimer = 0;
    this.hitstunTimer = 0;
    this.hitstopTimer = 0;
    this.reattachCooldown = 0;
    this.bulletTimeRemaining = PHYSICS_CONSTANTS.MAX_AIM_SLOWMO_S;
    this.worldTimeScale = 1;
    this.animationOverride = null;
    this.isDragging = false;

    this.body.position.x = x;
    this.body.position.y = y;
    this.body.velocity.x = 0;
    this.body.velocity.y = 0;
    this.body.state = 'ATTACHED';
    this.body.surfaceNormal.x = 0;
    this.body.surfaceNormal.y = -1;
    this.body.speedMultiplier = 1;

    this.view.setEyeExpressionOverride(null);
    this.view.position.set(x, y);
    this.vfx.clear();
  }

  /**
   * Forces a non-physics narrative state (IDLE_TANK, TRAPPED_IN_NET, FINALE)
   * or pass null to resume physics-driven animation.
   */
  public setAnimationOverride(state: HeroAnimationState | null): void {
    this.animationOverride = state;
    if (state === 'FINALE') {
      this.body.velocity.x = 0;
      this.body.velocity.y = 0;
      this.body.state = 'ATTACHED';
      this.body.surfaceNormal.x = 0;
      this.body.surfaceNormal.y = -1;
      this.view.playFinaleLanding();
    } else if (state === 'TRAPPED_IN_NET') {
      this.body.velocity.x = 0;
      this.body.velocity.y = 0;
    }
  }

  public getAnimationOverride(): HeroAnimationState | null {
    return this.animationOverride;
  }

  public setEyeExpressionOverride(expression: HeroEyeExpression | null): void {
    this.view.setEyeExpressionOverride(expression);
  }

  public setInk(value: number): void {
    this.ink = clamp(value, 0, this.maxInk);
  }

  public setHp(value: number): void {
    this.hp = clamp(value, 0, this.maxHp);
  }

  public getInkTier(): InkLevelTier {
    const ratio = this.maxInk > 0 ? this.ink / this.maxInk : 0;
    if (ratio <= 0.001) return 'empty';
    if (ratio <= 0.35) return 'low';
    if (ratio < 0.7) return 'medium';
    return 'full';
  }

  public getWorldTimeScale(): number {
    return this.worldTimeScale;
  }

  public isInvulnerable(): boolean {
    return this.invulnerabilityTimer > 0;
  }

  // --- Slingshot Controls ---

  public beginAim(x: number, y: number, viewportWidth: number = PHYSICS_CONSTANTS.WORLD_WIDTH): void {
    if (this.animationOverride === 'IDLE_TANK' || this.animationOverride === 'FINALE') {
      return;
    }
    if (this.animationOverride === 'TRAPPED_IN_NET') {
      this.struggleInNet();
      return;
    }
    if (this.body.state === 'HURT_KNOCKBACK' && this.hitstunTimer > 0) {
      return;
    }

    this.isDragging = true;
    this.dragStart = { x, y };
    this.dragCurrent = { x, y };
    this.dragViewportWidth = Math.max(240, viewportWidth);
  }

  public updateAim(x: number, y: number): void {
    if (!this.isDragging) return;
    this.dragCurrent = { x, y };
  }

  public cancelAim(): void {
    this.isDragging = false;
  }

  public releaseAim(): boolean {
    if (!this.isDragging) return false;
    const aim = this.getAimState();
    this.isDragging = false;

    if (!aim.isActive || aim.isWithinDeadzone) {
      return false;
    }

    return this.tryLaunch(aim);
  }

  public getAimState(): HeroSlingshotAim {
    if (!this.isDragging) {
      return {
        isActive: false,
        isWithinDeadzone: true,
        power: 0,
        direction: { x: 0, y: -1 },
        launchVelocity: { x: 0, y: 0 },
        inkCost: 0,
        isAngleClamped: false,
      };
    }

    const pullX = this.dragStart.x - this.dragCurrent.x;
    const pullY = this.dragStart.y - this.dragCurrent.y;
    const pullDist = Math.hypot(pullX, pullY);

    if (pullDist < PHYSICS_CONSTANTS.MIN_DRAG_PX) {
      return {
        isActive: true,
        isWithinDeadzone: true,
        power: 0,
        direction: { x: 0, y: -1 },
        launchVelocity: { x: 0, y: 0 },
        inkCost: 0,
        isAngleClamped: false,
      };
    }

    const maxDragPx = Math.max(
      PHYSICS_CONSTANTS.MIN_DRAG_PX + 20,
      this.dragViewportWidth * PHYSICS_CONSTANTS.MAX_DRAG_FACTOR,
    );
    const raw = clamp(
      (pullDist - PHYSICS_CONSTANTS.MIN_DRAG_PX) / (maxDragPx - PHYSICS_CONSTANTS.MIN_DRAG_PX),
      0,
      1,
    );
    const power = Math.pow(raw, 0.85);

    let dirX = pullX / pullDist;
    let dirY = pullY / pullDist;
    let isAngleClamped = false;

    // Enforce >= 10 deg away from wall plane while ATTACHED
    if (this.body.state === 'ATTACHED') {
      const nx = this.body.surfaceNormal.x;
      const ny = this.body.surfaceNormal.y;
      const dot = dirX * nx + dirY * ny;
      if (dot < WALL_MIN_ANGLE_SIN) {
        isAngleClamped = true;
        // Project onto plane, then tilt outward by at least 10 deg
        const tangX = -ny;
        const tangY = nx;
        const tangDot = dirX * tangX + dirY * tangY;
        const sign = tangDot >= 0 ? 1 : -1;
        const cos10 = Math.cos(10 * DEG_TO_RAD);
        dirX = nx * WALL_MIN_ANGLE_SIN + tangX * sign * cos10;
        dirY = ny * WALL_MIN_ANGLE_SIN + tangY * sign * cos10;
        const len = Math.hypot(dirX, dirY) || 1;
        dirX /= len;
        dirY /= len;
      }
    }

    const inkCost = lerp(PHYSICS_CONSTANTS.INK_COST_MIN, PHYSICS_CONSTANTS.INK_COST_MAX, power);

    // Forgiveness rule scaling preview if ink > 0 but < inkCost
    let effectiveRatio = 1;
    if (!this.infiniteInk && this.ink > 0 && this.ink < inkCost) {
      effectiveRatio = clamp(this.ink / inkCost, 0.35, 1);
    }

    const launchSpeed =
      lerp(PHYSICS_CONSTANTS.MIN_IMPULSE, PHYSICS_CONSTANTS.MAX_IMPULSE, power) * effectiveRatio;

    return {
      isActive: true,
      isWithinDeadzone: false,
      power,
      direction: { x: dirX, y: dirY },
      launchVelocity: { x: dirX * launchSpeed, y: dirY * launchSpeed },
      inkCost,
      isAngleClamped,
    };
  }

  /**
   * Executes a slingshot jump using current ink & forgiveness rules.
   */
  public tryLaunch(aim: HeroSlingshotAim): boolean {
    if (!this.infiniteInk && this.ink <= 0.01) {
      this.vfx.emitInkEmpty(this.body.position);
      this.vfxCallbacks.onInkEmpty?.(this.body.position);
      return false;
    }

    if (!this.infiniteInk) {
      this.ink = Math.max(0, this.ink - aim.inkCost);
    }

    const wasAttached = this.body.state === 'ATTACHED';
    if (wasAttached) {
      this.reattachCooldown = PHYSICS_CONSTANTS.REATTACH_COOLDOWN_S;
    }

    this.animationOverride = null;
    this.body.state = 'SWIMMING';
    // Mid-air shots overwrite velocity for crisp directional rescue
    this.body.velocity.x = aim.launchVelocity.x;
    this.body.velocity.y = aim.launchVelocity.y;

    const inkRatio = this.maxInk > 0 ? this.ink / this.maxInk : 1;
    this.view.clearManualLookTarget();
    this.view.playLaunchStretch(aim.power);
    this.vfx.emitLaunch(this.body.position, aim.direction, aim.power, inkRatio);
    this.vfxCallbacks.onLaunch?.(
      { ...this.body.position },
      { ...aim.direction },
      aim.power,
      inkRatio,
    );

    return true;
  }

  /**
   * Simulates trajectory dots ahead (~0.45 s) using the exact same PhysicsWorld step loop.
   */
  public predictTrajectory(
    physics: PhysicsWorld,
    aim: HeroSlingshotAim,
    dotCount = 9,
    stepSeconds = 0.05,
  ): Vec2[] {
    if (!aim.isActive || aim.isWithinDeadzone) return [];
    if (!this.infiniteInk && this.ink <= 0.01) return [];

    const simBody: PhysicsBody = {
      position: { x: this.body.position.x, y: this.body.position.y },
      velocity: { x: aim.launchVelocity.x, y: aim.launchVelocity.y },
      mass: this.body.mass,
      radius: this.body.radius,
      state: 'SWIMMING',
      surfaceNormal: { ...this.body.surfaceNormal },
      speedMultiplier: this.body.speedMultiplier,
    };

    const subStepsPerDot = Math.max(1, Math.round(stepSeconds / PHYSICS_CONSTANTS.FIXED_DT));
    const points: Vec2[] = [];

    for (let i = 0; i < dotCount; i++) {
      for (let s = 0; s < subStepsPerDot; s++) {
        physics.step(simBody, PHYSICS_CONSTANTS.FIXED_DT, 1);
      }
      points.push({ x: simBody.position.x, y: simBody.position.y });
    }

    return points;
  }

  // --- Surface & World Interactions ---

  public handleSurfaceHit(hit: HeroSurfaceHit): boolean {
    const nx = hit.normal.x;
    const ny = hit.normal.y;
    const len = Math.hypot(nx, ny) || 1;
    const norm = { x: nx / len, y: ny / len };

    switch (hit.type) {
      case 'SAFE_STICKY': {
        if (this.reattachCooldown > 0) return false;
        this.animationOverride = null;
        this.body.state = 'ATTACHED';
        this.body.velocity.x = 0;
        this.body.velocity.y = 0;
        this.body.surfaceNormal.x = norm.x;
        this.body.surfaceNormal.y = norm.y;
        this.ink = this.maxInk;
        this.bulletTimeRemaining = PHYSICS_CONSTANTS.MAX_AIM_SLOWMO_S;

        this.view.playAttachSquash();
        this.vfx.emitAttach(hit.contactPoint, norm);
        this.vfxCallbacks.onAttach?.(hit.contactPoint, norm);
        return true;
      }

      case 'NON_STICKY': {
        const dot = this.body.velocity.x * norm.x + this.body.velocity.y * norm.y;
        if (dot < 0) {
          this.body.velocity.x -= (1 + NON_STICKY_RESTITUTION) * dot * norm.x;
          this.body.velocity.y -= (1 + NON_STICKY_RESTITUTION) * dot * norm.y;
          this.view.playBounceSquash(false);
          this.vfx.emitBounce(hit.contactPoint, norm, false);
          this.vfxCallbacks.onBounce?.(hit.contactPoint, norm, false);
          return true;
        }
        return false;
      }

      case 'BOUNCE_PAD': {
        const impulse = hit.bounceImpulse ?? DEFAULT_BOUNCE_PAD_IMPULSE;
        this.animationOverride = null;
        this.body.state = 'SWIMMING';
        const tx = -norm.y;
        const ty = norm.x;
        const tangSpeed = this.body.velocity.x * tx + this.body.velocity.y * ty;
        const preservedTang = tangSpeed * 0.3;
        this.body.velocity.x = norm.x * impulse + tx * preservedTang;
        this.body.velocity.y = norm.y * impulse + ty * preservedTang;
        this.bulletTimeRemaining = PHYSICS_CONSTANTS.MAX_AIM_SLOWMO_S;
        this.reattachCooldown = 0.08;

        this.view.playBounceSquash(true);
        this.vfx.emitBounce(hit.contactPoint, norm, true);
        this.vfxCallbacks.onBounce?.(hit.contactPoint, norm, true);
        return true;
      }

      case 'HAZARD': {
        return this.applyDamage(norm, hit.damageKind ?? 'generic');
      }
    }
  }

  public applyDamage(normal: Vec2, kind: HeroDamageKind = 'generic'): boolean {
    if (this.invulnerabilityTimer > 0) return false;

    const len = Math.hypot(normal.x, normal.y) || 1;
    const nx = normal.x / len;
    const ny = normal.y / len;

    this.animationOverride = null;
    this.isDragging = false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnerabilityTimer = PHYSICS_CONSTANTS.INVULNERABILITY_S;
    this.hitstunTimer = HITSTUN_DURATION_S;
    this.hitstopTimer = HITSTOP_DURATION_S;
    this.reattachCooldown = 0.2;

    this.body.state = 'HURT_KNOCKBACK';
    this.body.velocity.x = nx * KNOCKBACK_SPEED;
    this.body.velocity.y = Math.min(ny * KNOCKBACK_SPEED, -140);

    this.view.playHurtReaction();
    this.vfx.emitHurt(this.body.position, { x: nx, y: ny }, kind);
    this.vfxCallbacks.onHurt?.({ ...this.body.position }, { x: nx, y: ny }, kind);
    return true;
  }

  public collectShrimp(
    shrimpPos: Vec2,
    restoreAmount: number = PHYSICS_CONSTANTS.SHRIMP_INK_RESTORE,
  ): void {
    this.ink = Math.min(this.maxInk, this.ink + restoreAmount);
    // Gentle fall cancellation / micro-lift on shrimp pickup
    if (this.body.state === 'SWIMMING' && this.body.velocity.y > -75) {
      this.body.velocity.y = -75;
    }

    this.vfx.emitShrimpPickup(shrimpPos, this.body.position);
    this.vfxCallbacks.onShrimpPickup?.(shrimpPos, { ...this.body.position });
  }

  public struggleInNet(): void {
    this.view.playStrugglePulse();
    this.vfx.emitBounce(this.body.position, { x: 0, y: -1 }, false);
  }

  // --- Simulation & Visual Tick ---

  /**
   * Fixed-timestep physics update (60 Hz).
   * Respects hitstop, hitstun, bullet-time aim slow-motion, and sub-stepping to prevent tunneling.
   */
  public fixedUpdate(physics: PhysicsWorld, dt: number): void {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.invulnerabilityTimer > 0) {
      this.invulnerabilityTimer = Math.max(0, this.invulnerabilityTimer - dt);
    }

    if (this.reattachCooldown > 0) {
      this.reattachCooldown = Math.max(0, this.reattachCooldown - dt);
    }

    // Bullet-time aim slow-motion in SWIMMING
    const aim = this.getAimState();
    const canSlowMo =
      this.body.state === 'SWIMMING' &&
      aim.isActive &&
      !aim.isWithinDeadzone &&
      (this.infiniteInk || this.ink > 0.01) &&
      this.bulletTimeRemaining > 0;

    if (canSlowMo) {
      this.bulletTimeRemaining = Math.max(0, this.bulletTimeRemaining - dt);
      this.worldTimeScale += (PHYSICS_CONSTANTS.AIM_TIME_SCALE - this.worldTimeScale) * 0.35;
    } else {
      this.worldTimeScale += (1 - this.worldTimeScale) * 0.25;
    }

    if (this.animationOverride === 'IDLE_TANK' || this.animationOverride === 'FINALE' || this.animationOverride === 'TRAPPED_IN_NET') {
      return;
    }

    if (this.body.state === 'HURT_KNOCKBACK') {
      this.hitstunTimer = Math.max(0, this.hitstunTimer - dt);
      if (this.hitstunTimer <= 0) {
        this.body.state = 'SWIMMING';
      }
    }

    // Sub-step if displacement exceeds 0.5 * radius (tunneling prevention from design spec)
    const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);
    const stepDisp = speed * dt * this.worldTimeScale;
    const maxStep = 0.5 * this.body.radius;
    const subSteps = stepDisp > maxStep ? Math.min(8, Math.ceil(stepDisp / maxStep)) : 1;
    const subDt = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      physics.step(this.body, subDt, this.worldTimeScale);
    }
  }

  /**
   * Per-frame visual update for HeroView and HeroVfx.
   */
  public updateVisuals(dt: number, currentFlow?: Vec2): void {
    const aim = this.getAimState();
    const isAiming = aim.isActive && !aim.isWithinDeadzone;

    let animState: HeroAnimationState;
    if (this.animationOverride) {
      animState = this.animationOverride;
    } else if (this.body.state === 'HURT_KNOCKBACK') {
      animState = 'HURT_KNOCKBACK';
    } else if (isAiming) {
      animState = 'AIMING';
    } else if (this.body.state === 'ATTACHED') {
      animState = 'ATTACHED';
    } else {
      animState = 'SWIMMING';
    }

    this.view.setAnimationState(animState);
    this.view.setInkState(
      this.maxInk > 0 ? this.ink / this.maxInk : 1,
      this.getInkTier(),
    );
    this.view.setPhysicsContext({
      velocity: this.body.velocity,
      surfaceNormal: this.body.surfaceNormal,
      aimPower: aim.power,
      aimDir: aim.direction,
      isAiming,
      invulnerabilityTimer: this.invulnerabilityTimer,
      currentFlow,
    });

    this.view.position.set(this.body.position.x, this.body.position.y);
    this.view.update(dt);

    // Emit occasional swim bubbles when moving quickly
    if (animState === 'SWIMMING') {
      const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);
      if (speed > 260) {
        this.swimBubbleTimer -= dt * this.worldTimeScale;
        if (this.swimBubbleTimer <= 0) {
          this.swimBubbleTimer = 0.085;
          this.vfx.emitSwimBubble(this.body.position, this.body.velocity);
        }
      }
    }

    this.vfx.update(dt);
  }

  public getSnapshot(): HeroStateSnapshot {
    const aim = this.getAimState();
    return {
      animationState: this.view.getAnimationState(),
      physicsState: this.body.state,
      hp: this.hp,
      maxHp: this.maxHp,
      ink: this.ink,
      maxInk: this.maxInk,
      inkTier: this.getInkTier(),
      invulnerabilityTimer: this.invulnerabilityTimer,
      isInvulnerable: this.invulnerabilityTimer > 0,
      hitstunTimer: this.hitstunTimer,
      reattachCooldown: this.reattachCooldown,
      bulletTimeRemaining: this.bulletTimeRemaining,
      worldTimeScale: this.worldTimeScale,
      isAiming: aim.isActive && !aim.isWithinDeadzone,
      aimPower: aim.power,
      aimDirection: { ...aim.direction },
      surfaceNormal: { ...this.body.surfaceNormal },
      velocity: { ...this.body.velocity },
      position: { ...this.body.position },
      eyeExpression: this.view.getActiveEyeExpression(),
    };
  }

  public destroy(): void {
    this.view.destroy({ children: true });
    this.vfx.destroy({ children: true });
  }
}
