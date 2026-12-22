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

/** Segment A–B with a radius (cables, arcs). Used for HAZARD colliders. */
export interface CapsuleShape {
  kind: 'capsule';
  ax: number;
  ay: number;
  bx: number;
  by: number;
  r: number;
}

export type Shape = RectShape | CircleShape | CapsuleShape;

/**
 * Which way a HAZARD throws the player (§3.7 of the Level 1 plan). Default: away from the
 * contact point (`normal`).
 */
export type KnockbackRule =
  | { kind: 'normal' }
  | { kind: 'toward-center' }
  | { kind: 'up-inward' }
  | { kind: 'fixed'; dir: Vec2 }
  /** Falling rock: thrown sideways away from the axis it falls along (a little up), never down. */
  | { kind: 'sideways' }
  /** The same for a piece falling toward +X (gravity turned): thrown along Y, a little toward −X. */
  | { kind: 'sideways-y' };

/** Feedback category of a hazard hit (views pick the effect). */
export type HazardTag = 'generic' | 'electric' | 'net' | 'clamp' | 'sting' | 'bite' | 'rock';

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
  /** BOUNCE_PAD only: launch direction (unit vector) instead of the contact normal (angled flippers). */
  bounceDirection?: Vec2;
  /** HAZARD only: knockback direction rule. */
  knockback?: KnockbackRule;
  /** HAZARD only: hit feedback category. */
  tag?: HazardTag;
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

/**
 * Bubble jet (§3.1 of the Level 1 plan): an oriented box from `origin` along `axis`.
 * Inside it pushes along the axis and gently pulls toward the axis line.
 */
export interface JetForceZone {
  kind: 'jet';
  id: string;
  /** Centre of the nozzle outlet. */
  origin: Vec2;
  /** Unit direction of the stream. */
  axis: Vec2;
  length: number;
  halfWidth: number;
  /** Acceleration along the axis (px/s²). */
  strength: number;
  /** Lateral pull toward the axis per px of offset (1/s²). */
  centering: number;
  /** Pulsed jets switch this off between bursts. */
  enabled: boolean;
}

/**
 * A stream of water (plan 13 §3.6): a visible ribbon with a speed of its own. Inside, the body takes
 * over that speed, is kept near the middle and does not sink. Its edge is soft; after a shot it holds
 * weakly for a moment, so the hero can leap out.
 */
export interface StreamForceZone {
  kind: 'stream';
  id: string;
  /** Middle of the ribbon, in the direction of the flow. */
  points: readonly Vec2[];
  halfWidth: number;
  /** px/s. */
  speed: number;
  /** Width over which it takes hold (px). */
  edge: number;
  enabled: boolean;
}

export type ForceZone = DirectionalForceZone | RadialForceZone | JetForceZone | StreamForceZone;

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
