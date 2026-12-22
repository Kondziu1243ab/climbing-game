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

/** How the chase changes the hunt (the defaults suit a plain wall of burrows). */
export interface BurrowRules {
  /** How far above or below a burrow it reaches a light. */
  reachY?: number;
  usable?(burrow: BurrowDef): boolean;
  /** Length of the next pause (before the difficulty scale). */
  pauseS?(): number;
  /** Where it breaks out of the rock when no burrow reaches a light at `y`; null = it cannot. */
  breakout?(seen: Vec2): BurrowDef | null;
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
  /** The burrow in use (during a prowl: the last one); -1 = it broke out of bare rock. */
  public active = 0;
  /** Where the head comes from in this strike. */
  public readonly from: Vec2 = { x: 0, y: 0 };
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
    private readonly rules: BurrowRules = {},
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
    this.setFrom(this.def.burrows[0]);
    this.place(this.from);
  }

  /** The hero glows fully: no more waiting. */
  public provoke(): void {
    if (this.phase === 'prowl') this.left = 0;
  }

  public update(dt: number, lights: HuntedLights): void {
    this.left -= dt;
    this.progress = Math.min(1, 1 - Math.max(0, this.left) / this.duration);
    const from = this.from;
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
    const usable = (b: BurrowDef) => this.rules.usable?.(b) ?? true;
    const reaches = (p: Vec2) => burrows.some((b) => usable(b) && Math.abs(b.y - p.y) <= (this.rules.reachY ?? M.BURROW_REACH_Y));
    const seen = brightestLight(lights, (p) => reaches(p) || !!this.rules.breakout?.(p));
    if (!seen) {
      // Nothing to see: wait in the dark (the next light is noticed at once).
      this.left = 0;
      return;
    }
    let best = -1;
    const dist = (i: number) => Math.hypot(burrows[i].x - seen.x, burrows[i].y - seen.y);
    if (reaches(seen)) for (let i = 0; i < burrows.length; i++) if (usable(burrows[i]) && (best < 0 || dist(i) < dist(best))) best = i;
    this.active = best;
    this.setFrom(best < 0 ? this.rules.breakout!(seen)! : burrows[best]);
    this.target.x = Math.min(this.def.right - M.HEAD_R, Math.max(this.def.left + M.HEAD_R, seen.x));
    this.target.y = seen.y;
    this.place(this.from);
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
        return (this.rules.pauseS?.() ?? M.PROWL_S[this.round++ % M.PROWL_S.length]) * this.tuning.pause;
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

  private setFrom(p: BurrowDef): void {
    this.from.x = p.x;
    this.from.y = p.y;
  }

  private place(p: Vec2): void {
    this.head.x = p.x;
    this.head.y = p.y;
    this.shape.ax = this.shape.bx = p.x;
    this.shape.ay = this.shape.by = p.y;
  }
}
