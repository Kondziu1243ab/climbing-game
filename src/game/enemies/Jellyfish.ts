import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

export interface JellyfishDef {
  /** Centre of the patrol. */
  x: number;
  y: number;
  /** Vertical swing (px, ± around `y`). */
  amp?: number;
  /** Peak speed along the swing (px/s). */
  speed?: number;
  /** Sideways drift (px, ± around `x`); 0 = straight up and down. */
  sway?: number;
  /** Start phase, 0..1 of the cycle; 0.5 = the opposite phase of its partner. */
  phase?: number;
}

/**
 * Glowing jellyfish (`opis-przeciwnikow.md` §2): drifts slowly up and down, lights its
 * surroundings and stings on touch (a small HAZARD circle, `sting`). Ink within the stun radius
 * halves its motion for a moment; it keeps its light.
 */
export class Jellyfish {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  public readonly amp: number;
  private readonly omega: number;
  private readonly sway: number;
  private t: number;
  private slowLeft = 0;

  constructor(id: string, public readonly def: JellyfishDef) {
    this.amp = def.amp ?? 60;
    this.omega = (def.speed ?? 34) / Math.max(1, this.amp);
    this.sway = def.sway ?? 0;
    this.shape = { kind: 'circle', x: def.x, y: def.y, r: T.JELLY_HURT_R };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: true, tag: 'sting' };
    this.t = (def.phase ?? 0) * Math.PI * 2;
    this.sync();
  }

  public get position(): Vec2 {
    return { x: this.shape.x, y: this.shape.y };
  }

  /** Seconds of ink slow-down left (the view shows a calmer pulse). */
  public get stunned(): number {
    return this.slowLeft;
  }

  public slow(seconds: number): void {
    this.slowLeft = Math.max(this.slowLeft, seconds);
  }

  public update(dt: number): void {
    let k = 1;
    if (this.slowLeft > 0) {
      this.slowLeft = Math.max(0, this.slowLeft - dt);
      k = T.JELLY_STUN_MOTION;
    }
    this.t += this.omega * dt * k;
    this.sync();
  }

  public reset(): void {
    this.t = (this.def.phase ?? 0) * Math.PI * 2;
    this.slowLeft = 0;
    this.sync();
  }

  private sync(): void {
    this.shape.y = this.def.y + Math.sin(this.t) * this.amp;
    this.shape.x = this.def.x + Math.cos(this.t * 0.5) * this.sway;
  }
}
