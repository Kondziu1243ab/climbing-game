import type { CapsuleShape, Collider, Vec2 } from '../../physics/types';
import { brightestLight, type HuntedLights } from './lightHunt';
import { MORAY as M, warningS, type MorayTuning } from './morayConstants';

export interface BurrowDef {
  x: number;
  y: number;
}

/** One wall (or canyon) with burrows, all used by the same moray. */
export interface BurrowsDef {
  burrows: BurrowDef[];
  /** Inner faces of the canyon walls: a strike never goes past them. */
  left: number;
  right: number;
}

export type BurrowPhase = 'prowl' | 'telegraph' | 'strike' | 'hold' | 'retreat';

/**
 * The moray hunting from its burrows (plan 13 §3.1). One brain for every burrow of the wall, so two
 * heads never strike at once: it waits, its eyes light up in the burrow nearest to the brightest
 * light (the target is locked right then), the head shoots out, stays a moment and slides back.
 * The jaws only hurt during the strike. Pure logic.
 */
export class MorayBurrows {
  public readonly collider: Collider;
  private readonly shape: CapsuleShape;
  public phase: BurrowPhase = 'prowl';
  /** 0..1 through the phase. */
  public progress = 0;
  /** The burrow in use (during a prowl: the last one). */
  public active = 0;
  /** Where the strike goes, locked when the warning starts. */
  public readonly target: Vec2 = { x: 0, y: 0 };
  public readonly head: Vec2 = { x: 0, y: 0 };
  private left = 0;
  private duration = 1;
  private round = 0;

  constructor(
    id: string,
    public readonly def: BurrowsDef,
    private readonly tuning: MorayTuning,
  ) {
    this.shape = { kind: 'capsule', ax: 0, ay: 0, bx: 0, by: 0, r: M.HEAD_R };
    // Thrown back toward the middle of the canyon, never into the jaws.
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: false, tag: 'bite', knockback: { kind: 'toward-center' } };
    this.reset();
  }

  public reset(): void {
    this.round = 0;
    this.active = 0;
    this.enter('prowl');
    this.place(this.def.burrows[0]);
  }

  public update(dt: number, lights: HuntedLights): void {
    this.left -= dt;
    this.progress = Math.min(1, 1 - Math.max(0, this.left) / this.duration);
    const from = this.def.burrows[this.active];
    switch (this.phase) {
      case 'prowl':
        if (this.left <= 0) this.pickTarget(lights);
        break;
      case 'telegraph':
        if (this.left <= 0) this.enter('strike');
        break;
      case 'strike': {
        const before = { ...this.head };
        this.place({ x: from.x + (this.target.x - from.x) * this.progress, y: from.y + (this.target.y - from.y) * this.progress });
        // The hitbox covers the whole step, so a fast head never jumps over the hero.
        this.shape.ax = before.x;
        this.shape.ay = before.y;
        if (this.left <= 0) this.enter('hold');
        break;
      }
      case 'hold':
        if (this.left <= 0) this.enter('retreat');
        break;
      case 'retreat': {
        const u = 1 - this.progress;
        this.place({ x: from.x + (this.target.x - from.x) * u, y: from.y + (this.target.y - from.y) * u });
        if (this.left <= 0) this.enter('prowl');
        break;
      }
    }
  }

  private pickTarget(lights: HuntedLights): void {
    const { burrows } = this.def;
    const seen = brightestLight(lights, (p) => burrows.some((b) => Math.abs(b.y - p.y) <= M.BURROW_REACH_Y));
    if (!seen) {
      // Nothing to see: wait in the dark (the next light is noticed at once).
      this.left = 0;
      return;
    }
    let best = 0;
    const dist = (i: number) => Math.hypot(burrows[i].x - seen.x, burrows[i].y - seen.y);
    for (let i = 1; i < burrows.length; i++) if (dist(i) < dist(best)) best = i;
    this.active = best;
    this.target.x = Math.min(this.def.right - M.HEAD_R, Math.max(this.def.left + M.HEAD_R, seen.x));
    this.target.y = seen.y;
    this.place(burrows[best]);
    this.enter('telegraph');
  }

  private enter(phase: BurrowPhase): void {
    this.phase = phase;
    this.duration = this.lengthOf(phase);
    this.left = this.duration;
    this.progress = 0;
    this.collider.enabled = phase === 'strike';
  }

  private lengthOf(phase: BurrowPhase): number {
    switch (phase) {
      case 'prowl':
        return M.PROWL_S[this.round++ % M.PROWL_S.length] * this.tuning.pause;
      case 'telegraph':
        return warningS(M.TELEGRAPH_S, this.tuning.warning);
      case 'strike':
        return M.STRIKE_S;
      case 'hold':
        return M.HOLD_S;
      case 'retreat':
        return M.RETREAT_S;
    }
  }

  private place(p: Vec2): void {
    this.head.x = p.x;
    this.head.y = p.y;
    this.shape.ax = this.shape.bx = p.x;
    this.shape.ay = this.shape.by = p.y;
  }
}
