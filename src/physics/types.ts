export interface Vec2 {
  x: number;
  y: number;
}

export type PlayerPhysicsState = 'ATTACHED' | 'SWIMMING' | 'HURT_KNOCKBACK';

export type SurfaceType = 'SAFE_STICKY' | 'NON_STICKY' | 'BOUNCE_PAD' | 'HAZARD';

/** Axis-aligned rectangle; (x, y) is the top-left corner (Y grows downward). */
export interface RectShape {
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CircleShape {
  kind: 'circle';
  x: number;
  y: number;
  r: number;
}

export type Shape = RectShape | CircleShape;

/**
 * Anything the player can touch. HAZARD colliders are not solid: they only deal damage
 * when they overlap the player's hurtbox. All other surfaces block movement.
 */
export interface Collider {
  id: string;
  shape: Shape;
  surface: SurfaceType;
  /** Disabled colliders are ignored (e.g. a pulsing hazard during its off phase). */
  enabled: boolean;
  /** BOUNCE_PAD only: launch speed along the surface normal (defaults to BOUNCE_PAD_SPEED). */
  bounceSpeed?: number;
}

/** Result of a circle-vs-shape overlap test. */
export interface Contact {
  /** Unit normal pointing from the surface toward the circle centre. */
  normal: Vec2;
  /** How deep the circle overlaps the shape (px, > 0). */
  depth: number;
  /** Closest point on the shape surface. */
  point: Vec2;
}

export interface ContactEvent extends Contact {
  collider: Collider;
  /** Speed into the surface right before the response (px/s, >= 0). */
  impactSpeed: number;
}

export interface DirectionalForceZone {
  kind: 'directional';
  id: string;
  /** Acceleration-like force (px/s² for mass 1). */
  force: Vec2;
  contains(point: Vec2): boolean;
}

export interface RadialForceZone {
  kind: 'radial';
  id: string;
  center: Vec2;
  radius: number;
  /** Positive pushes away from the centre, negative pulls in. */
  radialStrength: number;
  /** Positive swirls clockwise on screen (Y down). */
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
  /** Multiplies MAX_SPEED (stage slow-down effects). */
  speedMultiplier: number;
  /** Multiplies launch impulses (stage effects). */
  impulseMultiplier: number;
  /** When false, SAFE_STICKY surfaces behave like solid, non-bouncy walls. */
  canAttach: boolean;
}
