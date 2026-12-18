import { Container, Graphics } from 'pixi.js';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Vec2 } from '../../physics/types';

/**
 * Aim assist (§5.3): a short arc of dots in world space, computed by the physics world
 * with the same integration as the real flight. Geometry is built once; only positions move.
 */
export class TrajectoryDots extends Container {
  private readonly dots: Graphics[] = [];

  constructor(count = C.TRAJECTORY_DOTS) {
    super();
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const dot = new Graphics().circle(0, 0, 4.2 - t * 2).fill({ color: 0xffffff });
      dot.alpha = 0.95 - t * 0.55;
      this.dots.push(dot);
      this.addChild(dot);
    }
    this.visible = false;
  }

  public show(points: Vec2[], color: number): void {
    this.visible = true;
    for (let i = 0; i < this.dots.length; i++) {
      const dot = this.dots[i];
      const point = points[i];
      dot.visible = point !== undefined;
      if (point) {
        dot.position.set(point.x, point.y);
        dot.tint = color;
      }
    }
  }

  public hide(): void {
    this.visible = false;
  }
}
