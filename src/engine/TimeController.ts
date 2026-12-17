import { PHYSICS_CONSTANTS as C } from '../physics/constants';

/**
 * World time: smooth aim slow-motion (§5.3), hitstop freezes (§8.1) and a debug multiplier.
 * Deterministic: advanced only from the fixed-step loop.
 */
export class TimeController {
  /** Current eased world time scale (1 = normal speed). */
  public scale = 1;
  /** Value the scale eases toward. */
  public target = 1;
  /** Extra multiplier for testing (e.g. 0.25 for slow inspection). */
  public debugScale = 1;
  private hitstopTimer = 0;

  public triggerHitstop(seconds: number): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
  }

  public get isHitstopped(): boolean {
    return this.hitstopTimer > 0;
  }

  /**
   * Advances by a real fixed step and returns the scaled world dt to simulate
   * (0 while a hitstop is active).
   */
  public advance(dt: number): number {
    this.scale += (this.target - this.scale) * (1 - Math.exp(-C.TIME_SCALE_EASE * dt));
    if (Math.abs(this.target - this.scale) < 1e-3) this.scale = this.target;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return 0;
    }
    return dt * this.scale * this.debugScale;
  }

  public reset(): void {
    this.scale = 1;
    this.target = 1;
    this.hitstopTimer = 0;
  }
}
