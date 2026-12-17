import type { Collider, Shape } from '../../physics/types';

export type PulsePhase = 'warning' | 'active' | 'off';

export interface PulseTiming {
  warning: number;
  active: number;
  off: number;
  /** Start offset in seconds. */
  offset?: number;
}

/**
 * Hazard with a telegraphed cycle (§7.3 Telegraphing Rule): warning → active → off.
 * Deals damage only in the active phase.
 */
export class PulsingHazard {
  public readonly collider: Collider;
  public phase: PulsePhase = 'off';
  /** 0..1 progress through the current phase. */
  public phaseProgress = 0;
  private time: number;

  constructor(
    id: string,
    shape: Shape,
    public readonly timing: PulseTiming,
  ) {
    this.collider = { id, shape, surface: 'HAZARD', enabled: false };
    this.time = timing.offset ?? 0;
    this.update(0);
  }

  /** Back to the initial phase (checkpoint restart). */
  public reset(): void {
    this.time = this.timing.offset ?? 0;
    this.update(0);
  }

  public update(dt: number): void {
    const { warning, active, off } = this.timing;
    const cycle = warning + active + off;
    this.time = (this.time + dt) % cycle;

    if (this.time < warning) {
      this.phase = 'warning';
      this.phaseProgress = this.time / warning;
    } else if (this.time < warning + active) {
      this.phase = 'active';
      this.phaseProgress = (this.time - warning) / active;
    } else {
      this.phase = 'off';
      this.phaseProgress = (this.time - warning - active) / off;
    }
    this.collider.enabled = this.phase === 'active';
  }
}
