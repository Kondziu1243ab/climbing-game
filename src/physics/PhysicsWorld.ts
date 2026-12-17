import { PHYSICS_CONSTANTS } from './constants';
import type { ForceZone, PhysicsBody, Vec2 } from './types';

export interface PhysicsTuning {
  gravityWater: number;
  dragX: number;
  dragY: number;
  maxSpeed: number;
}

/**
 * Fixed-timestep underwater physics simulation.
 * Implements water gravity, exponential drag, force zones, and speed clamping.
 */
export class PhysicsWorld {
  private readonly forceZones: ForceZone[] = [];
  private tuning: PhysicsTuning = {
    gravityWater: PHYSICS_CONSTANTS.GRAVITY_WATER,
    dragX: PHYSICS_CONSTANTS.DRAG_X,
    dragY: PHYSICS_CONSTANTS.DRAG_Y,
    maxSpeed: PHYSICS_CONSTANTS.MAX_SPEED,
  };

  public getTuning(): Readonly<PhysicsTuning> {
    return this.tuning;
  }

  public setTuning(partial: Partial<PhysicsTuning>): void {
    this.tuning = { ...this.tuning, ...partial };
  }

  public resetTuning(): void {
    this.tuning = {
      gravityWater: PHYSICS_CONSTANTS.GRAVITY_WATER,
      dragX: PHYSICS_CONSTANTS.DRAG_X,
      dragY: PHYSICS_CONSTANTS.DRAG_Y,
      maxSpeed: PHYSICS_CONSTANTS.MAX_SPEED,
    };
  }

  public addForceZone(zone: ForceZone): void {
    this.forceZones.push(zone);
  }

  public clearForceZones(): void {
    this.forceZones.length = 0;
  }

  public getForceZones(): readonly ForceZone[] {
    return this.forceZones;
  }

  public step(body: PhysicsBody, dt: number, worldTimeScale = 1): void {
    if (body.state === 'ATTACHED') {
      body.velocity.x = 0;
      body.velocity.y = 0;
      return;
    }

    const dtScaled = dt * worldTimeScale;
    const totalForce = this.computeForces(body);

    body.velocity.x += (totalForce.x / body.mass) * dtScaled;
    body.velocity.y += (totalForce.y / body.mass) * dtScaled;

    // Frame-rate independent exponential water drag
    body.velocity.x *= Math.exp(-this.tuning.dragX * dtScaled);
    body.velocity.y *= Math.exp(-this.tuning.dragY * dtScaled);

    this.clampSpeed(body.velocity, this.tuning.maxSpeed * body.speedMultiplier);

    body.position.x += body.velocity.x * dtScaled;
    body.position.y += body.velocity.y * dtScaled;
  }

  /**
   * Computes only external environmental forces (excluding base gravity).
   */
  public computeEnvironmentForce(body: PhysicsBody): Vec2 {
    let fx = 0;
    let fy = 0;

    for (const zone of this.forceZones) {
      if (zone.kind === 'directional') {
        if (zone.contains(body.position)) {
          fx += zone.force.x;
          fy += zone.force.y;
        }
      } else {
        const dx = body.position.x - zone.center.x;
        const dy = body.position.y - zone.center.y;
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

    return { x: fx, y: fy };
  }

  private computeForces(body: PhysicsBody): Vec2 {
    const env = this.computeEnvironmentForce(body);
    return {
      x: env.x,
      y: env.y + this.tuning.gravityWater * body.mass,
    };
  }

  private clampSpeed(velocity: Vec2, maxSpeed: number): void {
    const speedSq = velocity.x * velocity.x + velocity.y * velocity.y;
    if (speedSq > maxSpeed * maxSpeed) {
      const scale = maxSpeed / Math.sqrt(speedSq);
      velocity.x *= scale;
      velocity.y *= scale;
    }
  }
}
