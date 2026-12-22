import type { RectShape, Vec2 } from '../../physics/types';
import { MORAY as M } from './morayConstants';

/** A weak spot of the arena's walls or roof. */
export interface CrackDef {
  x: number;
  y: number;
  /** The shaft of sunlight that falls in once it is broken: the moray never enters it. */
  sun: RectShape;
}

export interface Crack {
  readonly def: CrackDef;
  broken: boolean;
  /** Seconds since it broke. */
  age: number;
}

/**
 * The cracks the moray must be lured into (plan 13 §3.1): a light near one draws the lunge right
 * into it, and the hit breaks it for good. In any order; the last one opens the way out.
 */
export class CrackedRoof {
  public readonly cracks: Crack[];

  constructor(defs: readonly CrackDef[]) {
    this.cracks = defs.map((def) => ({ def, broken: false, age: 0 }));
  }

  public get brokenCount(): number {
    return this.cracks.filter((c) => c.broken).length;
  }

  public get allBroken(): boolean {
    return this.cracks.length > 0 && this.brokenCount === this.cracks.length;
  }

  public update(dt: number): void {
    for (const c of this.cracks) if (c.broken) c.age += dt;
  }

  /** The unbroken crack a light at `p` lies next to (the nearest one), if any. */
  public near(p: Vec2): Crack | null {
    let best: Crack | null = null;
    const far = (c: Crack) => Math.hypot(c.def.x - p.x, c.def.y - p.y);
    for (const c of this.cracks) {
      if (c.broken || far(c) > M.CRACK_R) continue;
      if (!best || far(c) < far(best)) best = c;
    }
    return best;
  }

  /** Sunlit places so far. */
  public suns(): RectShape[] {
    return this.cracks.filter((c) => c.broken).map((c) => c.def.sun);
  }

  public reset(): void {
    for (const c of this.cracks) {
      c.broken = false;
      c.age = 0;
    }
  }
}
