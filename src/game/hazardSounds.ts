import type { SoundId } from '../audio/types';
import type { BreakableGlass } from './hazards/BreakableGlass';
import type { CyclePhase, CycleTimeline } from './hazards/CycleTimeline';
import type { MovingPlatform } from './hazards/MovingPlatform';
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
 * player into sound events, plus lifts starting and glass cracking or bursting (plan 05, P). Pure logic; the scene plays them through the AudioManager.
 */
export class HazardSoundTracker {
  private readonly sources: Source[] = [];
  /** Lifts and idle shuttles: `running` last frame (a start is a one-off machine event). */
  private readonly platforms: { platform: MovingPlatform; last: boolean }[] = [];
  /** Breakable glass: hits and broken state last frame. */
  private readonly panes: { glass: BreakableGlass; hits: number; broken: boolean }[] = [];

  constructor(runtime: GameplayRuntime) {
    const add = (timeline: CycleTimeline | null, x: number, y: number, sounds: PhaseSounds) => {
      if (timeline) this.sources.push({ timeline, x, y, sounds, last: timeline.phase });
    };
    for (const jet of runtime.jets) add(jet.timeline, jet.def.origin.x, jet.def.origin.y, JET);
    for (const net of runtime.nets) add(net.timeline, net.housing.shape.kind === 'rect' ? net.housing.shape.x : 0, net.def.y, NET);
    for (const wire of runtime.wires) add(wire.timeline, wire.a.x, wire.a.y, WIRE);
    for (const clamp of runtime.clamps) add(clamp.timeline, 225, clamp.def.y, CLAMP);
    for (const platform of runtime.platforms) if (platform.def.kind === 'lift' || platform.def.idle) this.platforms.push({ platform, last: platform.running });
    for (const glass of runtime.breakables) this.panes.push({ glass, hits: glass.hits, broken: glass.broken });
  }

  /** Forget phase changes that happened off-screen (call after restarts and teleports). */
  public sync(): void {
    for (const source of this.sources) source.last = source.timeline.phase;
    for (const p of this.platforms) p.last = p.platform.running;
    for (const p of this.panes) {
      p.hits = p.glass.hits;
      p.broken = p.glass.broken;
    }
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
    for (const p of this.platforms) {
      const running = p.platform.running;
      if (running === p.last) continue;
      p.last = running;
      const { x, y } = p.platform.shape;
      if (running && Math.abs(y - playerY) <= HEARING_RANGE) out.push({ sound: 'platform_start', x, y });
    }
    for (const p of this.panes) {
      const { glass } = p;
      const { x, y } = glass.shape;
      const near = Math.abs(y - playerY) <= HEARING_RANGE;
      if (glass.broken && !p.broken && near) out.push({ sound: 'glass_break', x, y });
      else if (glass.hits > p.hits && !glass.broken && near) out.push({ sound: 'glass_crack', x, y });
      p.hits = glass.hits;
      p.broken = glass.broken;
    }
    return out;
  }
}
