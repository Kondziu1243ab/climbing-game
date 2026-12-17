import type { PlayerPhysicsState, SurfaceType, Vec2 } from '../physics/types';

/**
 * Full visual/behavioral animation state of Oktuś (Obiekt #08).
 * Maps core physics states plus narrative/level-specific animations.
 */
export type HeroAnimationState =
  | 'IDLE_TANK'
  | 'ATTACHED'
  | 'AIMING'
  | 'SWIMMING'
  | 'HURT_KNOCKBACK'
  | 'TRAPPED_IN_NET'
  | 'FINALE';

/**
 * Facial eye expressions for Oktuś.
 */
export type HeroEyeExpression =
  | 'calm'
  | 'focused'
  | 'wide'
  | 'worried'
  | 'hurt_x'
  | 'scared'
  | 'surprised'
  | 'warm';

/**
 * Diegetic ink reserve tier reflected directly on Oktuś's glow and mantle.
 */
export type InkLevelTier = 'full' | 'medium' | 'low' | 'empty';

/**
 * Damage flavor used for contextual hurt VFX (Stage 1 electric, Stage 2/3 sting, etc.).
 */
export type HeroDamageKind = 'generic' | 'electric' | 'sting';

export interface HeroSlingshotAim {
  isActive: boolean;
  isWithinDeadzone: boolean;
  power: number;
  direction: Vec2;
  launchVelocity: Vec2;
  inkCost: number;
  isAngleClamped: boolean;
}

export interface HeroSurfaceHit {
  type: SurfaceType;
  contactPoint: Vec2;
  normal: Vec2;
  damageKind?: HeroDamageKind;
  bounceImpulse?: number;
}

export interface HeroVfxCallbacks {
  onLaunch?: (origin: Vec2, direction: Vec2, power: number, inkRatio: number) => void;
  onAttach?: (contactPoint: Vec2, normal: Vec2) => void;
  onBounce?: (contactPoint: Vec2, normal: Vec2, isBouncePad: boolean) => void;
  onHurt?: (position: Vec2, normal: Vec2, kind: HeroDamageKind) => void;
  onShrimpPickup?: (shrimpPosition: Vec2, heroPosition: Vec2) => void;
  onInkEmpty?: (position: Vec2) => void;
}

export interface HeroStateSnapshot {
  animationState: HeroAnimationState;
  physicsState: PlayerPhysicsState;
  hp: number;
  maxHp: number;
  ink: number;
  maxInk: number;
  inkTier: InkLevelTier;
  invulnerabilityTimer: number;
  isInvulnerable: boolean;
  hitstunTimer: number;
  reattachCooldown: number;
  bulletTimeRemaining: number;
  worldTimeScale: number;
  isAiming: boolean;
  aimPower: number;
  aimDirection: Vec2;
  surfaceNormal: Vec2;
  velocity: Vec2;
  position: Vec2;
  eyeExpression: HeroEyeExpression;
}
