import type { Collider, RectShape, Vec2 } from '../../physics/types';
import { REEF as R } from './reefConstants';

export interface ClamDef {
  /** Middle of its floor (where the hero sits). */
  x: number;
  y: number;
  /** Where it throws (any length). */
  dir: Vec2;
}

export type ClamState = 'open' | 'charging' | 'shut';

/**
 * A clam that throws the hero off (plan 13 §3.4): its floor holds; after a moment of trembling it
 * snaps shut and launches them, further than any shot. They may leap off earlier. It never hurts.
 */
export class ClamCatapult {
  public readonly collider: Collider;
  public readonly shape: RectShape;
  public readonly dir: Vec2;
  public state: ClamState = 'open';
  /** 0..1 through charging or being shut. */
  public progress = 0;
  private time = 0;

  constructor(
    id: string,
    public readonly def: ClamDef,
  ) {
    const len = Math.hypot(def.dir.x, def.dir.y) || 1;
    this.dir = { x: def.dir.x / len, y: def.dir.y / len };
    this.shape = { kind: 'rect', x: def.x - R.CLAM_W / 2, y: def.y, w: R.CLAM_W, h: R.CLAM_H };
    this.collider = { id, shape: this.shape, surface: 'SAFE_STICKY', enabled: true };
  }

  /** Velocity it gives the hero. */
  public get launch(): Vec2 {
    return { x: this.dir.x * R.CLAM_SPEED, y: this.dir.y * R.CLAM_SPEED };
  }

  /** Returns true on the step it throws the hero. */
  public update(dt: number, held: boolean): boolean {
    this.time += dt;
    if (this.state === 'shut') {
      this.progress = Math.min(1, this.time / R.CLAM_SHUT_S);
      if (this.progress >= 1) this.reset();
      return false;
    }
    if (!held) {
      this.reset();
      return false;
    }
    if (this.state === 'open') {
      this.state = 'charging';
      this.time = 0;
    }
    this.progress = Math.min(1, this.time / R.CLAM_CHARGE_S);
    if (this.progress < 1) return false;
    this.state = 'shut';
    this.time = 0;
    this.progress = 0;
    return true;
  }

  public reset(): void {
    this.state = 'open';
    this.time = 0;
    this.progress = 0;
  }
}
