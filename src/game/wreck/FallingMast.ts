import type { CapsuleShape, Collider, Vec2 } from '../../physics/types';

/**
 * The wreck's mast in the finale (plan 09 §4.6). It stands on the deck in open water: a pole with
 * yards (cross spars) to climb. Once started (the moray has wrapped round its foot) it leans — slowly,
 * then faster — to `leanDeg` (`leanS`), where it holds for a moment, groaning (`holdS`): that is the
 * time to reach its tip and jump to the probe of the depths. Then the whole wreck topples over with
 * it, down to `fallDeg` (`toppleS`, ever faster), and whoever is still on the wreck is crushed (the
 * runtime fails the run). Every part is grippy and carries a hero hanging on it (`carry`).
 */
export interface FallingMastDef {
  id: string;
  /** Foot of the mast on the deck. */
  base: Vec2;
  /** Height of the pole (px). */
  length: number;
  /** Lean while it holds (degrees, negative = to the left). */
  leanDeg: number;
  /** Where the wreck ends up when it has toppled (degrees, negative = to the left). */
  fallDeg: number;
  /** Yards: height along the pole and half-width (px). */
  yards: { at: number; half: number }[];
  /** Seconds of leaning until it holds (Normal). */
  leanS?: number;
  /** Seconds it holds at the lean before the wreck topples. */
  holdS?: number;
  /** Seconds of the topple. */
  toppleS?: number;
  /** Once it leans: a fall this far (px) below the last hold loses the run (default 360). */
  failFall?: number;
}

/** `holding`: leaning and creaking; `down`: toppled over for good. */
export type MastState = 'standing' | 'leaning' | 'holding' | 'toppling' | 'down';

const POLE_R = 9;
const YARD_R = 8;

export class FallingMast {
  public readonly colliders: Collider[] = [];
  public state: MastState = 'standing';
  /** Current lean (radians; negative = left). */
  public angle = 0;
  /** 0..1 through the current phase. */
  public progress = 0;
  private time = 0;
  private readonly leanS: number;
  private readonly holdS: number;
  private readonly toppleS: number;
  /** Pose before the last update (to carry an attached hero along). */
  private prevAngle = 0;

  /** `speedMultiplier`: difficulty (Easy < 1 → it falls more slowly). */
  constructor(public readonly def: FallingMastDef, speedMultiplier = 1) {
    const k = Math.min(1.25, Math.max(0.75, speedMultiplier));
    this.leanS = (def.leanS ?? 3.2) / k;
    this.holdS = (def.holdS ?? 5) / k;
    this.toppleS = (def.toppleS ?? 2.4) / k;
    const pole: CapsuleShape = { kind: 'capsule', ax: 0, ay: 0, bx: 0, by: 0, r: POLE_R };
    this.colliders.push({ id: `${def.id}-pole`, shape: pole, surface: 'SAFE_STICKY', enabled: true });
    def.yards.forEach((_, i) => {
      const yard: CapsuleShape = { kind: 'capsule', ax: 0, ay: 0, bx: 0, by: 0, r: YARD_R };
      this.colliders.push({ id: `${def.id}-yard-${i}`, shape: yard, surface: 'SAFE_STICKY', enabled: true });
    });
    this.sync();
  }

  public owns(collider: Collider | null): boolean {
    return collider !== null && this.colliders.includes(collider);
  }

  /** The point at height `along` up the pole and `side` px across it, in the current pose. */
  public point(along: number, side = 0): Vec2 {
    return this.pose(this.angle, along, side);
  }

  /** How much it turned in the last update (radians). */
  public get turned(): number {
    return this.angle - this.prevAngle;
  }

  /** Where the tip of the mast is now. */
  public get tip(): Vec2 {
    return this.point(this.def.length);
  }

  /** The lean it holds at (radians). */
  public get leanRad(): number {
    return (this.def.leanDeg * Math.PI) / 180;
  }

  /** How far the whole wreck has toppled beyond the mast's own lean (radians; 0 until the topple). */
  public get hullAngle(): number {
    return this.state === 'toppling' || this.state === 'down' ? this.angle - this.leanRad : 0;
  }

  public start(): void {
    if (this.state !== 'standing') return;
    this.state = 'leaning';
    this.time = 0;
  }

  /**
   * Advances; returns 'strike' on the step it reaches its lean (it holds there), 'topple' when the
   * wreck starts to go over and 'down' when it has fallen.
   */
  public update(dt: number): 'strike' | 'topple' | 'down' | null {
    this.prevAngle = this.angle;
    if (this.state === 'standing' || this.state === 'down') return null;
    this.time += dt;
    const lean = this.leanRad;
    if (this.state === 'leaning') {
      this.progress = Math.min(1, this.time / this.leanS);
      // Slow start, faster and faster (a falling tree): ease-in.
      this.angle = lean * this.progress ** 2.2;
      this.sync();
      if (this.progress < 1) return null;
      // No hold at all: it goes straight over.
      this.state = this.holdS > 0 ? 'holding' : 'toppling';
      this.time = 0;
      return 'strike';
    }
    if (this.state === 'holding') {
      this.progress = Math.min(1, this.time / this.holdS);
      // It creaks: a slow shudder around the lean.
      this.angle = lean + Math.sin(this.time * 9) * 0.004 * Math.min(1, this.progress * 3);
      this.sync();
      if (this.progress < 1) return null;
      this.state = 'toppling';
      this.time = 0;
      return 'topple';
    }
    const fall = (this.def.fallDeg * Math.PI) / 180;
    this.progress = Math.min(1, this.time / this.toppleS);
    this.angle = lean + (fall - lean) * this.progress ** 2.4;
    this.sync();
    if (this.progress < 1) return null;
    this.state = 'down';
    return 'down';
  }

  /** How a point riding the mast moved in the last update (rotation about the foot). */
  public carry(p: Vec2): Vec2 {
    const b = this.def.base;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = this.angle - this.prevAngle;
    const c = Math.cos(d);
    const s = Math.sin(d);
    const nx = b.x + dx * c - dy * s;
    const ny = b.y + dx * s + dy * c;
    return { x: nx - p.x, y: ny - p.y };
  }

  public reset(): void {
    this.state = 'standing';
    this.angle = 0;
    this.prevAngle = 0;
    this.progress = 0;
    this.time = 0;
    for (const c of this.colliders) c.enabled = true;
    this.sync();
  }

  private pose(angle: number, along: number, side: number): Vec2 {
    // Up the pole is (sin a, −cos a); across it (cos a, sin a).
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    return { x: this.def.base.x + s * along + c * side, y: this.def.base.y - c * along + s * side };
  }

  private sync(): void {
    const pole = this.colliders[0].shape as CapsuleShape;
    const foot = this.point(0);
    const top = this.point(this.def.length);
    pole.ax = foot.x;
    pole.ay = foot.y;
    pole.bx = top.x;
    pole.by = top.y;
    this.def.yards.forEach((y, i) => {
      const shape = this.colliders[i + 1].shape as CapsuleShape;
      const l = this.point(y.at, -y.half);
      const r = this.point(y.at, y.half);
      shape.ax = l.x;
      shape.ay = l.y;
      shape.bx = r.x;
      shape.by = r.y;
    });
  }
}
