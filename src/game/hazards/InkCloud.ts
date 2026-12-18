import type { Vec2 } from '../../physics/types';
import { LAB_CONSTANTS as L } from './labConstants';

/**
 * Ink left in the water by every slingshot shot, just behind the launch point
 * (§3.4 of the Level 1 plan). Blinds net sensors it touches. Lives about a second.
 */
export class InkCloud {
  public age = 0;
  public readonly position: Vec2;

  constructor(
    launchPoint: Vec2,
    shotDirection: Vec2,
    public readonly radius: number = L.INK_CLOUD_RADIUS,
    public readonly life: number = L.INK_CLOUD_LIFE_S,
  ) {
    this.position = {
      x: launchPoint.x - shotDirection.x * L.INK_CLOUD_OFFSET,
      y: launchPoint.y - shotDirection.y * L.INK_CLOUD_OFFSET,
    };
  }

  public get alive(): boolean {
    return this.age < this.life;
  }

  /** 0..1, 1 = fresh. */
  public get strength(): number {
    return Math.max(0, 1 - this.age / this.life);
  }

  public update(dt: number): void {
    this.age += dt;
  }

  public touchesCircle(center: Vec2, r: number): boolean {
    if (!this.alive) return false;
    const dx = center.x - this.position.x;
    const dy = center.y - this.position.y;
    const sum = this.radius + r;
    return dx * dx + dy * dy <= sum * sum;
  }
}
