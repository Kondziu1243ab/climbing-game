import type { StationStateId } from '../game/script/StationState';

/**
 * Adaptive music of Level 1 (plan 03, N5; design §3.8): which layers of the one generated loop
 * play, by station state and section. Pure logic; `MusicPlayer` crossfades to new gains on the
 * next bar boundary.
 *
 * Playtest 2026-12: the game should sound like "a soundtrack in the background", so every layer
 * is tonal and quiet. The section ambience (N4) lives here as soft musical beds (the sonar of the
 * quarantine, the machines of the hall) instead of noise loops, which read as noise.
 */
export type MusicLayer = 'pad' | 'bass' | 'plinks' | 'sonar' | 'arp' | 'machines' | 'alarm' | 'pulse' | 'chase';

export const MUSIC_LAYERS: readonly MusicLayer[] = ['pad', 'bass', 'plinks', 'sonar', 'arp', 'machines', 'alarm', 'pulse', 'chase'];

export type LayerGains = Readonly<Record<MusicLayer, number>>;

export interface MusicSituation {
  state: StationStateId;
  /** Id of the section the player is in. */
  section: string;
  /** The machine hall runs (its layer dies with the machines). */
  hallRunning: boolean;
}

const SILENT: LayerGains = { pad: 0, bass: 0, plinks: 0, sonar: 0, arp: 0, machines: 0, alarm: 0, pulse: 0, chase: 0 };

/**
 * The composed chase music: `on` while it plays, `end` cuts it at the purge valve (only if it was
 * playing), `off` fades it out.
 */
export type ChaseCue = 'on' | 'end' | 'off';

/** @param hunted the bulkheads have set off after the player (not just shown themselves) */
export function chaseCue(state: StationStateId, hunted: boolean): ChaseCue {
  if (state === 'PURGE') return 'end';
  return hunted ? 'on' : 'off';
}

/** Every layer off: the synthesized soundtrack is silent (the chase plays its own track). */
export const SILENT_LAYERS: LayerGains = SILENT;

/** The plain soundtrack (menus, levels without a director): pad, bass and plinks. */
export const BASE_LAYERS: LayerGains = { ...SILENT, pad: 1, bass: 1, plinks: 1 };

export function musicLayers({ state, section, hallRunning }: MusicSituation): LayerGains {
  const machines = section === 'machine-hall' && hallRunning ? 1 : 0;
  switch (state) {
    case 'NOMINAL':
      return { ...SILENT, pad: 1, bass: 0.6, plinks: 1, sonar: 1, machines };
    case 'ANOMALY':
      return { ...SILENT, pad: 1, bass: 0.8, plinks: 0.8, sonar: 0.6, arp: 0.5, machines };
    case 'WARNING':
      return { ...SILENT, pad: 1, bass: 1, plinks: 0.6, arp: 0.8, machines };
    case 'ALARM':
      return { ...SILENT, pad: 0.9, bass: 1, plinks: 0.3, arp: 0.8, alarm: 1, pulse: 0.5, machines };
    case 'BLACKOUT':
      // Almost silence: a low pulse and a few single notes of the freedom motif.
      return { ...SILENT, pad: 0.25, plinks: 0.7, pulse: 0.7 };
    case 'LOCKDOWN':
      // A held breath before the shaft.
      return { ...SILENT, pad: 0.5, alarm: 0.4, pulse: 0.3 };
    case 'CHASE':
      return { ...SILENT, pad: 0.6, bass: 1, arp: 0.7, alarm: 0.5, chase: 1 };
    case 'PURGE':
      // Cut: only the glassy freedom motif over a breath of pad.
      return { ...SILENT, pad: 0.2, plinks: 1 };
  }
}

export function sameGains(a: LayerGains, b: LayerGains): boolean {
  return MUSIC_LAYERS.every((l) => Math.abs(a[l] - b[l]) < 1e-6);
}
