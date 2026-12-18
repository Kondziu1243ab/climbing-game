/**
 * Frame-rate cap for high-refresh screens (plan 03, P3: 60 fps on 120 Hz phones such as the
 * S20 FE). Decides per `requestAnimationFrame` whether the game runs a frame.
 *
 * Pixi's own `ticker.maxFPS` truncates the elapsed time to whole milliseconds, so on a 120 Hz
 * screen two refreshes (16.66 ms) count as 16 ms < 16.67 ms and it ends up at ~40 fps. This gate
 * accumulates the real time with a small tolerance and carries the remainder over, so a 120 Hz
 * screen runs every second refresh (60 fps), a 60 Hz one every refresh, and 90/144 Hz average
 * close to 60. Pure logic (no DOM), tested in `__tests__`.
 */
export class FrameGate {
  private acc = 0;
  private last = -1;

  /**
   * @param targetMs frame interval to aim at (1000 / 60).
   * @param toleranceMs a refresh this much early still counts (rAF jitter).
   */
  constructor(
    private readonly targetMs = 1000 / 60,
    private readonly toleranceMs = 3,
  ) {}

  /** Call with each rAF timestamp; true when this refresh should run a game frame. */
  public accept(now: number): boolean {
    if (this.last < 0) {
      this.last = now;
      return true;
    }
    const elapsed = now - this.last;
    this.last = now;
    // A long gap (background tab, a hitch) never turns into a burst of catch-up frames.
    this.acc = Math.min(this.acc + Math.max(0, elapsed), this.targetMs * 2);
    if (this.acc < this.targetMs - this.toleranceMs) return false;
    this.acc = Math.max(-this.toleranceMs, Math.min(this.acc - this.targetMs, this.toleranceMs));
    return true;
  }

  public reset(): void {
    this.acc = 0;
    this.last = -1;
  }
}
