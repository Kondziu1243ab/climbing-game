import type { Vec2 } from '../../physics/types';
import { MORAY as M } from './morayConstants';

/**
 * The ring of the moray's roar (plan 13 §3.1): it sweeps the arena and shakes a hero who holds on to
 * the rock right then off it. In open water it does nothing, and it never costs a heart.
 */
export class Roar {
  public readonly at: Vec2;
  public radius = 0;

  constructor(at: Vec2) {
    this.at = { ...at };
  }

  public get over(): boolean {
    return this.radius > M.ROAR_REACH;
  }

  public update(dt: number): void {
    this.radius += M.ROAR_SPEED * dt;
  }

  /** The push on a hero holding on at `p`, when the ring passes them now. */
  public shove(p: Vec2): Vec2 | null {
    const dx = p.x - this.at.x;
    const dy = p.y - this.at.y;
    const d = Math.hypot(dx, dy);
    if (Math.abs(d - this.radius) > M.ROAR_WIDTH / 2) return null;
    if (d < 1) return { x: 0, y: M.ROAR_PUSH };
    return { x: (dx / d) * M.ROAR_PUSH, y: (dy / d) * M.ROAR_PUSH };
  }
}
