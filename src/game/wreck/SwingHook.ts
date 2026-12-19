import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * A crane hook on a chain in the wreck's hold (plan 08, Section 1): it swings like a pendulum
 * around `pivot`. The hero sticks to the hook and rides the swing (the runtime moves the body by
 * `delta`); a shot from the hook keeps part of the hook's speed (`HOOK_CARRY`), so a well-timed
 * release flies farther than a shot from a wall.
 */
export interface SwingHookDef {
  id?: string;
  /** Where the chain hangs from. */
  pivot: Vec2;
  /** Chain length (px). */
  length: number;
  /** Swing amplitude (degrees either side of straight down). */
  amp: number;
  /** Seconds of one full swing (there and back). */
  period: number;
  /** Start phase, 0..1 of the cycle. */
  phase?: number;
}

export class SwingHook {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  /** Position change in the last `update` (the runtime carries an attached hero by it). */
  public readonly delta: Vec2 = { x: 0, y: 0 };
  /** Current velocity of the hook (px/s). */
  public readonly velocity: Vec2 = { x: 0, y: 0 };
  /** Current chain angle (radians from straight down, + = to the right). */
  public angle = 0;
  private readonly omega: number;
  private readonly ampRad: number;
  private t = 0;

  /** `speedMultiplier`: difficulty hazard speed (> 1 swings faster). */
  constructor(id: string, public readonly def: SwingHookDef, speedMultiplier = 1) {
    this.omega = ((Math.PI * 2) / def.period) * Math.min(1.25, Math.max(0.8, speedMultiplier));
    this.ampRad = (def.amp * Math.PI) / 180;
    this.shape = { kind: 'circle', x: def.pivot.x, y: def.pivot.y + def.length, r: T.HOOK_R };
    this.collider = { id, shape: this.shape, surface: 'SAFE_STICKY', enabled: true };
    this.reset();
  }

  public get id(): string {
    return this.collider.id;
  }

  public reset(): void {
    this.t = ((this.def.phase ?? 0) * Math.PI * 2) / this.omega;
    this.sync();
    this.delta.x = 0;
    this.delta.y = 0;
  }

  public update(dt: number): void {
    const x = this.shape.x;
    const y = this.shape.y;
    this.t += dt;
    this.sync();
    this.delta.x = this.shape.x - x;
    this.delta.y = this.shape.y - y;
  }

  /** Lowest point of the swing (for views and validation). */
  public get rest(): Vec2 {
    return { x: this.def.pivot.x, y: this.def.pivot.y + this.def.length };
  }

  private sync(): void {
    const phase = this.omega * this.t;
    const a = this.ampRad * Math.sin(phase);
    const da = this.ampRad * Math.cos(phase) * this.omega;
    const L = this.def.length;
    this.angle = a;
    this.shape.x = this.def.pivot.x + Math.sin(a) * L;
    this.shape.y = this.def.pivot.y + Math.cos(a) * L;
    this.velocity.x = Math.cos(a) * L * da;
    this.velocity.y = -Math.sin(a) * L * da;
  }
}
