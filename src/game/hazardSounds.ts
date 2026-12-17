import type { SoundId } from '../audio/types';
import type { CyclePhase, CycleTimeline } from '../entities/hazards/CycleTimeline';
import type { GameplayRuntime } from './GameplayRuntime';

/** Hazards farther than this from the player (vertically, world px) stay silent. */
export const HEARING_RANGE = 520;

export interface HazardSound {
  sound: SoundId;
  /** Where it happened (for panning / volume by distance later). */
  x: number;
  y: number;
}

type PhaseSounds = Partial<Record<CyclePhase, SoundId>>;

interface Source {
  timeline: CycleTimeline;
  x: number;
  y: number;
  sounds: PhaseSounds;
  last: CyclePhase;
}

const JET: PhaseSounds = { telegraph: 'jet_telegraph', active: 'jet_burst' };
const NET: PhaseSounds = { telegraph: 'net_warning', active: 'net_extend', recover: 'net_retract' };
const WIRE: PhaseSounds = { telegraph: 'wire_spark', active: 'wire_arc' };
const CLAMP: PhaseSounds = { telegraph: 'clamp_warning', active: 'clamp_close' };

/**
 * Audio hooks of the timed lab hazards (plan E3): turns phase changes of the hazards near the
 * player into sound events. Pure logic; the scene plays them through the AudioManager.
 */
export class HazardSoundTracker {
  private readonly sources: Source[] = [];

  constructor(runtime: GameplayRuntime) {
    const add = (timeline: CycleTimeline | null, x: number, y: number, sounds: PhaseSounds) => {
      if (timeline) this.sources.push({ timeline, x, y, sounds, last: timeline.phase });
    };
    for (const jet of runtime.jets) add(jet.timeline, jet.def.origin.x, jet.def.origin.y, JET);
    for (const net of runtime.nets) add(net.timeline, net.housing.shape.kind === 'rect' ? net.housing.shape.x : 0, net.def.y, NET);
    for (const wire of runtime.wires) add(wire.timeline, wire.a.x, wire.a.y, WIRE);
    for (const clamp of runtime.clamps) add(clamp.timeline, 225, clamp.def.y, CLAMP);
  }

  /** Forget phase changes that happened off-screen (call after restarts and teleports). */
  public sync(): void {
    for (const source of this.sources) source.last = source.timeline.phase;
  }

  /** Sounds of hazards that changed phase since the last call, within hearing range of `playerY`. */
  public update(playerY: number): HazardSound[] {
    const out: HazardSound[] = [];
    for (const source of this.sources) {
      const phase = source.timeline.phase;
      if (phase === source.last) continue;
      source.last = phase;
      const sound = source.sounds[phase];
      if (sound && Math.abs(source.y - playerY) <= HEARING_RANGE) out.push({ sound, x: source.x, y: source.y });
    }
    return out;
  }
}
