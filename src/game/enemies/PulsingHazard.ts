import type { Collider, Shape } from '../../physics/types';
import { CycleTimeline, type CyclePhase } from '../hazards/CycleTimeline';

export type PulsePhase = 'warning' | 'active' | 'off';

export interface PulseTiming {
  warning: number;
  active: number;
  off: number;
  /** Start offset in seconds. */
  offset?: number;
}

const PHASE_NAMES: Record<CyclePhase, PulsePhase> = {
  rest: 'off',
  telegraph: 'warning',
  active: 'active',
  recover: 'off',
};

/**
 * Hazard with a telegraphed cycle (§7.3 Telegraphing Rule): warning → active → off.
 * Deals damage only in the active phase. Built on the shared CycleTimeline.
 */
export class PulsingHazard {
  public readonly collider: Collider;
  public phase: PulsePhase = 'off';
  /** 0..1 progress through the current phase. */
  public phaseProgress = 0;
  private readonly timeline: CycleTimeline;

  constructor(
    id: string,
    shape: Shape,
    public readonly timing: PulseTiming,
    speedMultiplier = 1,
  ) {
    this.collider = { id, shape, surface: 'HAZARD', enabled: false };
    // Starts at the warning: rest is empty, "off" is the recover phase.
    this.timeline = new CycleTimeline({ rest: 0, telegraph: timing.warning, active: timing.active, recover: timing.off, offset: timing.offset }, speedMultiplier);
    this.sync();
  }

  /** Back to the initial phase (checkpoint restart). */
  public reset(): void {
    this.timeline.reset();
    this.sync();
  }

  public update(dt: number): void {
    this.timeline.update(dt);
    this.sync();
  }

  private sync(): void {
    this.phase = PHASE_NAMES[this.timeline.phase];
    this.phaseProgress = this.timeline.progress;
    this.collider.enabled = this.phase === 'active';
  }
}
