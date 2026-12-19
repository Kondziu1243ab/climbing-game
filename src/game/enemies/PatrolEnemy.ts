import type { CircleShape, Collider, Vec2 } from '../../physics/types';

export type PatrolPath =
  | { kind: 'line'; from: Vec2; to: Vec2; speed: number }
  | { kind: 'orbit'; center: Vec2; radius: number; angularSpeed: number };

/**
 * Simple test enemy: a HAZARD circle moving back and forth along a line or around an orbit.
 */
export class PatrolEnemy {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  private t = 0;
  private direction = 1;

  constructor(
    id: string,
    public readonly path: PatrolPath,
    radius = 18,
    public readonly look: 'ball' | 'worm' = 'ball',
  ) {
    this.shape = { kind: 'circle', x: 0, y: 0, r: radius };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: true };
    this.reset();
  }

  /** Back to the start of the path (checkpoint restart). */
  public reset(): void {
    this.t = 0;
    this.direction = 1;
    const start = this.path.kind === 'line' ? this.path.from : { x: this.path.center.x + this.path.radius, y: this.path.center.y };
    this.shape.x = start.x;
    this.shape.y = start.y;
  }

  public get position(): Vec2 {
    return { x: this.shape.x, y: this.shape.y };
  }

  /** Direction of travel along X (for facing the sprite). */
  public get facing(): number {
    if (this.path.kind === 'line') return Math.sign(this.path.to.x - this.path.from.x) * this.direction || 1;
    return Math.sin(this.t) > 0 ? -1 : 1;
  }

  public update(dt: number): void {
    const path = this.path;
    if (path.kind === 'line') {
      const length = Math.hypot(path.to.x - path.from.x, path.to.y - path.from.y) || 1;
      this.t += (this.direction * path.speed * dt) / length;
      if (this.t >= 1) {
        this.t = 2 - this.t;
        this.direction = -1;
      } else if (this.t <= 0) {
        this.t = -this.t;
        this.direction = 1;
      }
      // Ease at the turning points so the motion reads naturally.
      const eased = 0.5 - Math.cos(this.t * Math.PI) / 2;
      this.shape.x = path.from.x + (path.to.x - path.from.x) * eased;
      this.shape.y = path.from.y + (path.to.y - path.from.y) * eased;
    } else {
      this.t += path.angularSpeed * dt;
      this.shape.x = path.center.x + Math.cos(this.t) * path.radius;
      this.shape.y = path.center.y + Math.sin(this.t) * path.radius;
    }
  }
}
