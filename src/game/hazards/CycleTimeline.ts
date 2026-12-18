/**
 * Universal telegraphed hazard rhythm (§3.3 of the Level 1 plan):
 * rest → telegraph → active → recover → rest …
 * Deterministic (advanced from the fixed step). Zero-length phases are skipped.
 */

export type CyclePhase = 'rest' | 'telegraph' | 'active' | 'recover';

export interface CycleTiming {
  rest: number;
  telegraph: number;
  active: number;
  recover: number;
  /** Start offset in seconds into the cycle. */
  offset?: number;
}

/** A faster difficulty never shortens a warning below this (Telegraphing Rule §7.4). */
export const MIN_TELEGRAPH_S = 0.5;

const ORDER: readonly CyclePhase[] = ['rest', 'telegraph', 'active', 'recover'];

export class CycleTimeline {
  public phase: CyclePhase = 'rest';
  /** 0..1 progress through the current phase. */
  public progress = 0;
  /** Seconds spent in the current phase. */
  public phaseTime = 0;
  private readonly durations: Record<CyclePhase, number>;
  private readonly cycle: number;
  private time = 0;

  /**
   * @param speedMultiplier difficulty hazard speed (>1 = faster); shortens every phase, the
   * telegraph never below MIN_TELEGRAPH_S (or its authored length when that is shorter).
   */
  constructor(
    public readonly timing: CycleTiming,
    speedMultiplier = 1,
  ) {
    const k = speedMultiplier > 0 ? 1 / speedMultiplier : 1;
    const telegraph = timing.telegraph * k;
    this.durations = {
      rest: timing.rest * k,
      telegraph: timing.telegraph > 0 ? Math.max(Math.min(MIN_TELEGRAPH_S, timing.telegraph), telegraph) : 0,
      active: timing.active * k,
      recover: timing.recover * k,
    };
    this.cycle = ORDER.reduce((sum, p) => sum + this.durations[p], 0);
    if (this.cycle <= 0) throw new Error('CycleTimeline needs a positive cycle length.');
    this.reset();
  }

  public duration(phase: CyclePhase): number {
    return this.durations[phase];
  }

  public get cycleLength(): number {
    return this.cycle;
  }

  public reset(): void {
    this.time = (((this.timing.offset ?? 0) % this.cycle) + this.cycle) % this.cycle;
    this.evaluate();
  }

  /** Advances the cycle; returns the new phase when it changed during this update. */
  public update(dt: number): CyclePhase | null {
    const before = this.phase;
    this.time = (this.time + dt) % this.cycle;
    this.evaluate();
    // A phase may be skipped entirely by a large dt; report the phase we land in.
    return this.phase !== before ? this.phase : null;
  }

  private evaluate(): void {
    let t = this.time;
    for (const phase of ORDER) {
      const d = this.durations[phase];
      if (d > 0 && t < d) {
        this.phase = phase;
        this.phaseTime = t;
        this.progress = t / d;
        return;
      }
      t -= d;
    }
    // Floating point edge at the very end of the cycle.
    const last = [...ORDER].reverse().find((p) => this.durations[p] > 0)!;
    this.phase = last;
    this.phaseTime = this.durations[last];
    this.progress = 1;
  }
}
