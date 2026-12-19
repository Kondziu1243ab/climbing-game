import type { Collider, RectShape, Vec2 } from '../../physics/types';

/**
 * An ABYSS cargo container drifting in the Abyss (plan 08 §3.4): grippy, but it slowly sinks while
 * the hero hangs on it (and drifts back up to where it floated when left alone). A place to rest,
 * not to stay. A hero on it rides along (`delta`).
 */
export interface SinkingCrateDef {
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** Sinking speed with the hero on it (px/s, default 30) and the rise back (default 45). */
  sink?: number;
  rise?: number;
}

export class SinkingCrate {
  public readonly collider: Collider;
  public readonly shape: RectShape;
  public readonly delta: Vec2 = { x: 0, y: 0 };
  /** How far below its home it is now (px). */
  public drop = 0;

  constructor(id: string, public readonly def: SinkingCrateDef) {
    this.shape = { kind: 'rect', x: def.x, y: def.y, w: def.w ?? 90, h: def.h ?? 50 };
    this.collider = { id, shape: this.shape, surface: 'SAFE_STICKY', enabled: true };
  }

  public update(dt: number, occupied: boolean): void {
    const before = this.drop;
    if (occupied) this.drop += (this.def.sink ?? 30) * dt;
    else this.drop = Math.max(0, this.drop - (this.def.rise ?? 45) * dt);
    this.shape.y = this.def.y + this.drop;
    this.delta.x = 0;
    this.delta.y = this.drop - before;
  }

  public reset(): void {
    this.drop = 0;
    this.shape.y = this.def.y;
    this.delta.y = 0;
  }
}
