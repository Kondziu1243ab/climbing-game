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
  /** Scripted slow-motion beat (real seconds left, target scale) and its eased current value. */
  private beatTimer = 0;
  private beatScale = 1;
  private beatCurrent = 1;

  /** Briefly slows the world (cutscene beats); aim slow-motion keeps working on top of it. */
  public beat(scale: number, duration: number): void {
    this.beatScale = scale;
    this.beatTimer = duration;
  }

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
    if (this.beatTimer > 0) this.beatTimer = Math.max(0, this.beatTimer - dt);
    const beatTarget = this.beatTimer > 0 ? this.beatScale : 1;
    this.beatCurrent += (beatTarget - this.beatCurrent) * (1 - Math.exp(-6 * dt));
    if (Math.abs(beatTarget - this.beatCurrent) < 1e-3) this.beatCurrent = beatTarget;
    return dt * this.scale * this.beatCurrent * this.debugScale;
  }

  public reset(): void {
    this.scale = 1;
    this.target = 1;
    this.hitstopTimer = 0;
    this.beatTimer = 0;
    this.beatCurrent = 1;
  }
}
