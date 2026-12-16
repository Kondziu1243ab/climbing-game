export interface Vec2 {
  x: number;
  y: number;
}

export type PlayerPhysicsState = 'ATTACHED' | 'SWIMMING' | 'HURT_KNOCKBACK';

export type SurfaceType = 'SAFE_STICKY' | 'NON_STICKY' | 'BOUNCE_PAD' | 'HAZARD';

export interface DirectionalForceZone {
  kind: 'directional';
  id: string;
  force: Vec2;
  contains(point: Vec2): boolean;
}

export interface RadialForceZone {
  kind: 'radial';
  id: string;
  center: Vec2;
  radius: number;
  radialStrength: number;
  tangentialStrength: number;
}

export type ForceZone = DirectionalForceZone | RadialForceZone;

export interface PhysicsBody {
  position: Vec2;
  velocity: Vec2;
  mass: number;
  radius: number;
  state: PlayerPhysicsState;
  surfaceNormal: Vec2;
  speedMultiplier: number;
}
