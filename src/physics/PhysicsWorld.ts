import { circleVsShape } from './collision';
import { PHYSICS_CONSTANTS as C } from './constants';
import type { Collider, Contact, ContactEvent, ForceZone, PhysicsBody, Vec2 } from './types';

export interface StepResult {
  /** Every solid contact resolved during the step (bounces, pads, sliding). */
  contacts: ContactEvent[];
  /** Set when the body attached to a SAFE_STICKY surface during this step. */
  attached: ContactEvent | null;
}

/**
 * Fixed-timestep underwater physics simulation (`designs/physics-main-mechanics.md` §4, §7).
 * Water gravity, exponential drag, force zones, speed clamp, sub-stepping and
 * collision response per surface type. Knows nothing about ink or HP.
 */
export class PhysicsWorld {
  public readonly forceZones: ForceZone[] = [];
  public readonly colliders: Collider[] = [];

  public addForceZone(zone: ForceZone): void {
    this.forceZones.push(zone);
  }

  public clearForceZones(): void {
    this.forceZones.length = 0;
  }

  public addCollider(collider: Collider): Collider {
    this.colliders.push(collider);
    return collider;
  }

  public clearColliders(): void {
    this.colliders.length = 0;
  }

  /**
   * Advances the body by `dt * worldTimeScale`. ATTACHED bodies do not move.
   */
  public step(body: PhysicsBody, dt: number, worldTimeScale = 1): StepResult {
    const result: StepResult = { contacts: [], attached: null };
    if (body.state === 'ATTACHED') {
      body.velocity.x = 0;
      body.velocity.y = 0;
      return result;
    }

    const dtScaled = dt * worldTimeScale;
    if (dtScaled <= 0) return result;

    this.integrateVelocity(body.position, body.velocity, body.mass, body.speedMultiplier, dtScaled);

    const steps = this.subStepCount(body.velocity, dtScaled, body.radius);
    const subDt = dtScaled / steps;

    for (let i = 0; i < steps; i++) {
      body.position.x += body.velocity.x * subDt;
      body.position.y += body.velocity.y * subDt;

      if (this.resolveCollisions(body, result)) break;
    }

    return result;
  }

  /**
   * Predicts where a body launched from `start` with `velocity` will be, using exactly the
   * same integration as `step`. Fills `out` with `dotCount` evenly spaced points over
   * `duration` seconds and stops early at the first solid contact.
   */
  public predict(
    start: Vec2,
    velocity: Vec2,
    radius: number,
    duration: number,
    dotCount: number,
    speedMultiplier = 1,
    mass = 1,
  ): Vec2[] {
    const out: Vec2[] = [];
    const pos = { x: start.x, y: start.y };
    const vel = { x: velocity.x, y: velocity.y };
    const dt = C.FIXED_DT;
    const totalSteps = Math.max(1, Math.round(duration / dt));
    const every = totalSteps / dotCount;
    let nextDot = every;

    for (let stepIndex = 1; stepIndex <= totalSteps; stepIndex++) {
      this.integrateVelocity(pos, vel, mass, speedMultiplier, dt);
      const steps = this.subStepCount(vel, dt, radius);
      const subDt = dt / steps;
      for (let i = 0; i < steps; i++) {
        pos.x += vel.x * subDt;
        pos.y += vel.y * subDt;
        if (this.findDeepestSolidContact(pos, radius)) {
          out.push({ x: pos.x, y: pos.y });
          return out;
        }
      }
      if (stepIndex >= nextDot - 1e-9) {
        out.push({ x: pos.x, y: pos.y });
        nextDot += every;
      }
    }
    return out;
  }

  /** First enabled HAZARD collider overlapping a circle (the player's hurtbox). */
  public findHazardOverlap(center: Vec2, radius: number): { collider: Collider; contact: Contact } | null {
    for (const collider of this.colliders) {
      if (!collider.enabled || collider.surface !== 'HAZARD') continue;
      const contact = circleVsShape(center.x, center.y, radius, collider.shape);
      if (contact) return { collider, contact };
    }
    return null;
  }

  /** Sum of gravity and force zones acting at a point (acceleration for mass 1). */
  public computeAcceleration(position: Vec2, mass = 1): Vec2 {
    let fx = 0;
    let fy = C.GRAVITY_WATER * mass;

    for (const zone of this.forceZones) {
      if (zone.kind === 'directional') {
        if (zone.contains(position)) {
          fx += zone.force.x;
          fy += zone.force.y;
        }
      } else {
        const dx = position.x - zone.center.x;
        const dy = position.y - zone.center.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > 0 && distSq <= zone.radius * zone.radius) {
          const dist = Math.sqrt(distSq);
          const falloff = 1 - dist / zone.radius;
          const nx = dx / dist;
          const ny = dy / dist;
          fx += (nx * zone.radialStrength - ny * zone.tangentialStrength) * falloff;
          fy += (ny * zone.radialStrength + nx * zone.tangentialStrength) * falloff;
        }
      }
    }

    return { x: fx / mass, y: fy / mass };
  }

  private integrateVelocity(position: Vec2, velocity: Vec2, mass: number, speedMultiplier: number, dt: number): void {
    const acc = this.computeAcceleration(position, mass);
    velocity.x += acc.x * dt;
    velocity.y += acc.y * dt;

    // Frame-rate independent exponential water drag
    velocity.x *= Math.exp(-C.DRAG_X * dt);
    velocity.y *= Math.exp(-C.DRAG_Y * dt);

    const maxSpeed = C.MAX_SPEED * speedMultiplier;
    const speedSq = velocity.x * velocity.x + velocity.y * velocity.y;
    if (speedSq > maxSpeed * maxSpeed) {
      const scale = maxSpeed / Math.sqrt(speedSq);
      velocity.x *= scale;
      velocity.y *= scale;
    }
  }

  /** §4.4: split the move so no sub-step travels more than half the body radius. */
  private subStepCount(velocity: Vec2, dt: number, radius: number): number {
    const travel = Math.hypot(velocity.x, velocity.y) * dt;
    const maxTravel = 0.5 * radius;
    return Math.max(1, Math.ceil(travel / maxTravel));
  }

  private findDeepestSolidContact(position: Vec2, radius: number): { collider: Collider; contact: Contact } | null {
    let best: { collider: Collider; contact: Contact } | null = null;
    for (const collider of this.colliders) {
      if (!collider.enabled || collider.surface === 'HAZARD') continue;
      const contact = circleVsShape(position.x, position.y, radius, collider.shape);
      if (contact && (!best || contact.depth > best.contact.depth)) {
        best = { collider, contact };
      }
    }
    return best;
  }

  /** Returns true when the body attached (movement for this step stops). */
  private resolveCollisions(body: PhysicsBody, result: StepResult): boolean {
    for (let iteration = 0; iteration < C.COLLISION_ITERATIONS; iteration++) {
      const hit = this.findDeepestSolidContact(body.position, body.radius);
      if (!hit) return false;

      const { collider, contact } = hit;
      const n = contact.normal;
      body.position.x += n.x * contact.depth;
      body.position.y += n.y * contact.depth;

      const vn = body.velocity.x * n.x + body.velocity.y * n.y;
      const event: ContactEvent = { ...contact, collider, impactSpeed: Math.max(0, -vn) };

      switch (collider.surface) {
        case 'SAFE_STICKY':
          if (body.canAttach) {
            body.state = 'ATTACHED';
            body.velocity.x = 0;
            body.velocity.y = 0;
            body.surfaceNormal = { x: n.x, y: n.y };
            result.contacts.push(event);
            result.attached = event;
            return true;
          }
          // Cannot attach yet (cooldown / hurt): slide along it without bouncing.
          if (vn < 0) {
            body.velocity.x -= vn * n.x;
            body.velocity.y -= vn * n.y;
          }
          break;

        case 'NON_STICKY':
          if (vn < 0) {
            const bounce = -vn > C.MIN_BOUNCE_SPEED ? 1 + C.NON_STICKY_RESTITUTION : 1;
            body.velocity.x -= bounce * vn * n.x;
            body.velocity.y -= bounce * vn * n.y;
          }
          break;

        case 'BOUNCE_PAD': {
          const speed = collider.bounceSpeed ?? C.BOUNCE_PAD_SPEED;
          body.velocity.x = n.x * speed;
          body.velocity.y = n.y * speed;
          break;
        }

        case 'HAZARD':
          break;
      }

      result.contacts.push(event);
    }
    return false;
  }
}
