import type { Collider, RectShape, Vec2 } from '../../physics/types';

/**
 * Giant umbrella jellyfish of the Abyss (plan 08 §3.4, plan 09 §5): a slow living lift. The top of
 * its bell is grippy and refills the ink (the runtime does that on attach); the tentacles hanging
 * under it sting. It bobs up and down (and may drift sideways); a hero on it rides along (`delta`).
 */
export interface GiantJellyDef {
  x: number;
  /** Top of the bell at the middle of its bob. */
  y: number;
  /** Bell width (px, default 120). */
  w?: number;
  /** Bob amplitude (px either way, default 60) and the seconds of one full bob (default 6). */
  amp?: number;
  period?: number;
  /** Sideways drift amplitude (px either way, default 0). */
  sway?: number;
  /** Start phase, 0..1. */
  phase?: number;
  /**
   * Turned on its side for the river, where gravity pulls toward +X (plan 10): the bell's top
   * faces −X, the tentacles trail toward +X, and it bobs along X ("up and down" on screen).
   */
  side?: boolean;
  /**
   * River jellies (side only): the bell is domed, so a hero clinging on top slowly slides off
   * toward the nearer end of the bell (px/s at the very rim; half of it at the middle). Default 0.
   */
  slide?: number;
}

export const GIANT_JELLY_TENTACLES = 64;

export class GiantJelly {
  public readonly cap: Collider;
  public readonly tentacles: Collider;
  public readonly delta: Vec2 = { x: 0, y: 0 };
  public readonly w: number;
  private readonly capShape: RectShape;
  private readonly tentShape: RectShape;
  private readonly omega: number;
  private t = 0;

  constructor(id: string, public readonly def: GiantJellyDef, speedMultiplier = 1) {
    this.w = def.w ?? 120;
    this.omega = ((Math.PI * 2) / (def.period ?? 6)) * Math.min(1.2, Math.max(0.8, speedMultiplier));
    this.capShape = def.side ? { kind: 'rect', x: 0, y: 0, w: 16, h: this.w } : { kind: 'rect', x: 0, y: 0, w: this.w, h: 16 };
    this.tentShape = def.side
      ? { kind: 'rect', x: 0, y: 0, w: GIANT_JELLY_TENTACLES + 10, h: this.w }
      : { kind: 'rect', x: 0, y: 0, w: this.w * 0.6, h: GIANT_JELLY_TENTACLES };
    this.cap = { id: `${id}-cap`, shape: this.capShape, surface: 'SAFE_STICKY', enabled: true };
    this.tentacles = { id: `${id}-tentacles`, shape: this.tentShape, surface: 'HAZARD', enabled: true, tag: 'sting', knockback: { kind: 'sideways' } };
    this.reset();
  }

  /** Middle of the top of the bell now. */
  public get top(): Vec2 {
    return this.def.side ? { x: this.capShape.x, y: this.capShape.y + this.w / 2 } : { x: this.capShape.x + this.w / 2, y: this.capShape.y };
  }

  public reset(): void {
    this.t = ((this.def.phase ?? 0) * Math.PI * 2) / this.omega;
    this.sync();
    this.delta.x = 0;
    this.delta.y = 0;
  }

  public update(dt: number): void {
    const x = this.capShape.x;
    const y = this.capShape.y;
    this.t += dt;
    this.sync();
    this.delta.x = this.capShape.x - x;
    this.delta.y = this.capShape.y - y;
  }

  private sync(): void {
    const a = this.omega * this.t;
    if (this.def.side) {
      // Bobs along X (its "up"), sways along Y; `x` / `y` is the middle of the bell's top.
      const bx = this.def.x + (this.def.amp ?? 60) * Math.sin(a);
      const by = this.def.y + (this.def.sway ?? 0) * Math.sin(a * 0.5);
      this.capShape.x = bx;
      this.capShape.y = by - this.w / 2;
      // The whole underside stings (not just the tentacles): from the bell's flank to their tips.
      this.tentShape.x = bx + 16;
      this.tentShape.y = by - this.tentShape.h / 2;
      return;
    }
    const cx = this.def.x + (this.def.sway ?? 0) * Math.sin(a * 0.5);
    const cy = this.def.y + (this.def.amp ?? 60) * Math.sin(a);
    this.capShape.x = cx - this.w / 2;
    this.capShape.y = cy;
    this.tentShape.x = cx - this.tentShape.w / 2;
    this.tentShape.y = cy + 26;
  }
}
