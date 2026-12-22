/**
 * Mood of the research station in Level 1 (§3.11 of the Level 1 plan). Pure data: views
 * subscribe through the runtime's `scriptAction` event and read `StationState` for the current
 * values (background tint, panel text, alarm beacons).
 *
 * Order of the escape: NOMINAL → ANOMALY → WARNING → ALARM → BLACKOUT → ALARM → LOCKDOWN → CHASE → PURGE.
 */
export type StationStateId = 'NOMINAL' | 'ANOMALY' | 'WARNING' | 'ALARM' | 'BLACKOUT' | 'LOCKDOWN' | 'CHASE' | 'PURGE';

export interface StationLook {
  /** Diegetic panel text in English; the screens show it translated (`stationPanelText`). */
  panel: string;
  /** Panel and tint colour. */
  color: number;
  /** Strength of the background tint (0..1). */
  tint: number;
  /** Rotating red beacons on. */
  alarm: boolean;
}

export const STATION_LOOKS: Record<StationStateId, StationLook> = {
  NOMINAL: { panel: 'NOMINAL', color: 0x2dd4bf, tint: 0, alarm: false },
  ANOMALY: { panel: 'ANOMALY', color: 0x67e8f9, tint: 0.05, alarm: false },
  WARNING: { panel: 'BREACH — SECTOR 1', color: 0xf59e0b, tint: 0.12, alarm: false },
  ALARM: { panel: 'ALERT', color: 0xef4444, tint: 0.18, alarm: true },
  BLACKOUT: { panel: 'NO SIGNAL', color: 0x64748b, tint: 0, alarm: false },
  LOCKDOWN: { panel: 'LOCKDOWN', color: 0xdc2626, tint: 0.28, alarm: true },
  CHASE: { panel: 'LOCKDOWN INITIATED', color: 0xdc2626, tint: 0.3, alarm: true },
  PURGE: { panel: 'PURGE', color: 0x38bdf8, tint: 0, alarm: false },
};

export class StationState {
  public state: StationStateId = 'NOMINAL';
  /** Panel text override (e.g. `PRESSURE SURGE` while the state stays WARNING); null = the state's own text. */
  public panelOverride: string | null = null;

  public get look(): StationLook {
    return STATION_LOOKS[this.state];
  }

  public get panel(): string {
    return this.panelOverride ?? this.look.panel;
  }

  public set(state: StationStateId, panel?: string): void {
    this.state = state;
    this.panelOverride = panel ?? null;
  }

  public reset(): void {
    this.set('NOMINAL');
  }
}
