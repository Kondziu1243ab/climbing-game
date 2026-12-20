/**
 * The wreck coming apart (plan 11, decision 2026-12-19): a hidden clock. Nothing on screen counts
 * down; the player feels the time through the ship — strikes come faster and reach further, the hull
 * groans at set points, dust thickens. When the time is up the decks cave in: the light goes out
 * (`CAVE_IN_S`), then the run is lost (`collapsed`).
 *
 * The script gives a fresh budget at each stretch of the climb (`start`), so a restart from a
 * checkpoint starts that stretch with its whole time again; reaching the main deck stops it.
 */

/** Seconds of the final cave-in (screen going black) before the run is lost. */
export const CAVE_IN_S = 1.8;
/** Progress points (0..1) where the hull groans: a heavy jolt, more scrap. */
export const GROAN_AT = [0.5, 0.75, 0.9] as const;

export type CollapseEvent = 'none' | 'groan' | 'caveIn' | 'collapsed';

export class WreckCollapse {
  public left = 0;
  public total = 0;
  public active = false;
  /** Seconds left of the cave-in (> 0 while the light goes out). */
  public caveLeft = 0;
  private groans = 0;
  private readonly scale: number;

  /** `speedMultiplier`: difficulty (Easy < 1 → more time). */
  constructor(speedMultiplier = 1) {
    this.scale = 1 / Math.min(1.3, Math.max(0.7, speedMultiplier));
  }

  /** 0 at the start of a stretch, 1 when its time is up. */
  public get progress(): number {
    if (!this.active || this.total <= 0) return 0;
    return Math.min(1, 1 - this.left / this.total);
  }

  public get caving(): boolean {
    return this.caveLeft > 0;
  }

  /** A fresh budget for this stretch (Normal seconds; scaled by difficulty). */
  public start(seconds: number): void {
    this.total = this.left = seconds * this.scale;
    this.active = true;
    this.caveLeft = 0;
    this.groans = 0;
  }

  public stop(): void {
    this.active = false;
    this.caveLeft = 0;
  }

  public update(dt: number): CollapseEvent {
    if (!this.active) return 'none';
    if (this.caveLeft > 0) {
      this.caveLeft -= dt;
      if (this.caveLeft > 0) return 'none';
      this.active = false;
      return 'collapsed';
    }
    this.left -= dt;
    if (this.left <= 0) {
      this.left = 0;
      this.caveLeft = CAVE_IN_S;
      return 'caveIn';
    }
    if (this.groans < GROAN_AT.length && this.progress >= GROAN_AT[this.groans]) {
      this.groans++;
      return 'groan';
    }
    return 'none';
  }

  public reset(): void {
    this.stop();
    this.left = this.total = 0;
    this.groans = 0;
  }
}
