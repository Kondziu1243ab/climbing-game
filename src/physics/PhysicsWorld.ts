import { circleVsShape } from './collision';
import { PHYSICS_CONSTANTS as C } from './constants';
import { flowIn, streamGrip, type StreamFlow } from './streamForce';
import type { Collider, Contact, ContactEvent, ForceZone, JetForceZone, PhysicsBody, Vec2 } from './types';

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
  /**
   * Gravity (px/s², mass 1). Normally straight down; Level 2's river (plan 10) turns it sideways
   * (+X): the stronger water drag then follows it, so "vertical" stays the heavier axis.
   */
  public readonly gravity: Vec2 = { x: 0, y: C.GRAVITY_WATER };
  /** Simulated seconds (advances with `step`); used for pad cooldowns. */
  private time = 0;
  /** Seconds since the hero's last shot: right after it streams hold only weakly. */
  private sinceShot = Infinity;
  /** Streams take no hold (a hero stung in one drops out of it). */
  public streamsOff = false;
  private readonly padBounceTime = new Map<Collider, number>();

  /** Sets gravity along a unit direction (its strength stays `GRAVITY_WATER`). */
  public setGravityDir(x: number, y: number): void {
    const len = Math.hypot(x, y) || 1;
    this.gravity.x = (x / len) * C.GRAVITY_WATER;
    this.gravity.y = (y / len) * C.GRAVITY_WATER;
  }

  /** The hero has just been launched (a shot or a catapult). */
  public launched(): void {
    this.sinceShot = 0;
  }

  /** The stream that holds a point the most (streams never add up), if any. */
  public streamAt(position: Vec2): StreamFlow | null {
    if (this.streamsOff) return null;
    let best: StreamFlow | null = null;
    for (const zone of this.forceZones) {
      if (zone.kind !== 'stream') continue;
      const flow = flowIn(zone, position);
      if (flow && (!best || flow.hold > best.hold)) best = flow;
    }
    return best;
  }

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
    this.time += dtScaled;

    this.integrateVelocity(body.position, body.velocity, body.mass, body.speedMultiplier, dtScaled, this.sinceShot);
    this.sinceShot += dtScaled;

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
   * `duration` seconds and stops early at the first solid contact. It starts with a fresh shot, as far
   * as streams are concerned.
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
      this.integrateVelocity(pos, vel, mass, speedMultiplier, dt, (stepIndex - 1) * dt);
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

  /**
   * A moving solid (e.g. a net arm shaft) may slide into an attached body, which `step` does not
   * resolve. This pushes the body out and detaches it. Returns the contact when that happened.
   */
  public resolveAttachedOverlap(body: PhysicsBody): ContactEvent | null {
    if (body.state !== 'ATTACHED') return null;
    const hit = this.findDeepestSolidContact(body.position, body.radius);
    if (!hit || hit.contact.depth <= C.ATTACHED_OVERLAP_TOLERANCE) return null;
    const n = hit.contact.normal;
    body.position.x += n.x * hit.contact.depth;
    body.position.y += n.y * hit.contact.depth;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.velocity.x = n.x * C.MIN_IMPULSE * 0.5;
    body.velocity.y = n.y * C.MIN_IMPULSE * 0.5;
    return { ...hit.contact, collider: hit.collider, impactSpeed: 0 };
  }

  /** Sum of gravity and force zones acting at a point (acceleration for mass 1). */
  public computeAcceleration(position: Vec2, mass = 1): Vec2 {
    let fx = this.gravity.x * mass;
    let fy = this.gravity.y * mass;

    for (const zone of this.forceZones) {
      if (zone.kind === 'directional') {
        if (zone.contains(position)) {
          fx += zone.force.x;
          fy += zone.force.y;
        }
      } else if (zone.kind === 'stream') {
        // A stream sets a speed instead of adding a force: see `integrateVelocity`.
        continue;
      } else if (zone.kind === 'jet') {
        const f = jetForce(zone, position);
        if (f) {
          fx += f.x;
          fy += f.y;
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

  private integrateVelocity(position: Vec2, velocity: Vec2, mass: number, speedMultiplier: number, dt: number, sinceShot: number): void {
    const acc = this.computeAcceleration(position, mass);
    const stream = this.streamAt(position);
    // Inside a stream the still water's drag and gravity give way to the flow.
    const still = stream ? 1 - stream.hold : 1;
    velocity.x += (acc.x - this.gravity.x * (1 - still)) * dt;
    velocity.y += (acc.y - this.gravity.y * (1 - still)) * dt;
    if (stream) {
      const take = 1 - Math.exp(-streamGrip(sinceShot) * stream.hold * dt);
      velocity.x += (stream.x - velocity.x) * take;
      velocity.y += (stream.y - velocity.y) * take;
    }

    // Frame-rate independent exponential water drag
    const sideways = Math.abs(this.gravity.x) > Math.abs(this.gravity.y);
    velocity.x *= Math.exp(-(sideways ? C.DRAG_Y : C.DRAG_X) * still * dt);
    velocity.y *= Math.exp(-(sideways ? C.DRAG_X : C.DRAG_Y) * still * dt);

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

  public findDeepestSolidContact(position: Vec2, radius: number): { collider: Collider; contact: Contact } | null {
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
          const last = this.padBounceTime.get(collider);
          const coolingDown = last !== undefined && this.time - last < C.PAD_REBOUNCE_COOLDOWN_S;
          const speed = collider.bounceSpeed ?? C.BOUNCE_PAD_SPEED;
          const dir = collider.bounceDirection ?? n;
          if (coolingDown) {
            // Still touching right after a bounce: keep the launch, do not report a second bounce.
            if (vn < 0) {
              body.velocity.x -= vn * n.x;
              body.velocity.y -= vn * n.y;
            }
            continue;
          }
          this.padBounceTime.set(collider, this.time);
          body.velocity.x = dir.x * speed;
          body.velocity.y = dir.y * speed;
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

/** Force of a jet zone at a point, or null outside it. */
export function jetForce(zone: JetForceZone, position: Vec2): Vec2 | null {
  if (!zone.enabled) return null;
  const dx = position.x - zone.origin.x;
  const dy = position.y - zone.origin.y;
  const along = dx * zone.axis.x + dy * zone.axis.y;
  if (along < 0 || along > zone.length) return null;
  // Perpendicular (rotate axis by +90°)
  const px = -zone.axis.y;
  const py = zone.axis.x;
  const lateral = dx * px + dy * py;
  if (Math.abs(lateral) > zone.halfWidth) return null;
  const pull = -lateral * zone.centering;
  return {
    x: zone.axis.x * zone.strength + px * pull,
    y: zone.axis.y * zone.strength + py * pull,
  };
}
