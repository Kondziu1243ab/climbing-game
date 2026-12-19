import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * A hatch valve wheel in the wreck (plan 08, Section 1): the hero sticks to it and the wheel
 * turns; once fully turned (`VALVE_HOLD_S` of holding on, kept between attempts) the hatch door
 * `door` opens for good (until a restart below it). A sticky circle, so it is also a safe perch.
 */
export interface ValveWheelDef {
  id: string;
  x: number;
  y: number;
  /** Door id (`LevelDef.doors`) the wheel opens. */
  door: string;
  /** Seconds of holding on (default `VALVE_HOLD_S`). */
  holdS?: number;
  /** Turning it sets a checkpoint here (so dying after the hatch is open does not send the hero back above it). */
  checkpoint?: { spawn: Vec2; normal: Vec2 };
}

export class ValveWheel {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  /** 0..1 how far the wheel is turned. */
  public progress = 0;
  public opened = false;
  private readonly holdS: number;

  constructor(public readonly def: ValveWheelDef) {
    this.holdS = def.holdS ?? T.VALVE_HOLD_S;
    this.shape = { kind: 'circle', x: def.x, y: def.y, r: T.VALVE_R };
    this.collider = { id: `valve-${def.id}`, shape: this.shape, surface: 'SAFE_STICKY', enabled: true };
  }

  /** Turns the wheel while the hero holds on; true on the step it opens. */
  public turn(dt: number): boolean {
    if (this.opened) return false;
    this.progress = Math.min(1, this.progress + dt / this.holdS);
    if (this.progress < 1) return false;
    this.opened = true;
    return true;
  }

  /** Already open (a restart above its hatch). */
  public open(): void {
    this.progress = 1;
    this.opened = true;
  }

  public reset(): void {
    this.progress = 0;
    this.opened = false;
  }
}
