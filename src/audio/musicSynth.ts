import type { MusicTrackId } from './types';

/**
 * Generated background soundtrack (playtest 2026-12: "only a soundtrack in the background"):
 * slow ambient pads over a soft sub bass, with a few sparse pentatonic plinks. Placeholder until
 * the composed tracks (plan 03, N5/N7). The score is plain data and `scoreBar` is a pure function
 * (tested); `MusicPlayer` schedules bars ahead of time on the Web Audio clock.
 */

export interface MusicTrack {
  /** Seconds per bar. */
  bar: number;
  /** Chord per bar (MIDI notes), looped. */
  chords: readonly (readonly number[])[];
  /** Bass note per bar (MIDI), looped with the chords. */
  bass: readonly number[];
  /** Plink scale (MIDI). */
  plinks: readonly number[];
  /** Plinks per bar: [min, max]. */
  plinksPerBar: [number, number];
  /** Pad brightness (low-pass cutoff, Hz). */
  padCutoff: number;
  /** Overall level (0..1). */
  level: number;
}

const D_MINOR_PENTA = [62, 65, 67, 69, 72, 74, 77, 79];

export const MUSIC_TRACKS: Partial<Record<MusicTrackId, MusicTrack>> = {
  // Under the sea, in a dark lab: Dm9 → Bbmaj7 → Fmaj7/A → Csus2.
  level1_lab: {
    bar: 6.4,
    chords: [
      [50, 57, 60, 64, 65],
      [46, 53, 57, 60, 62],
      [45, 53, 57, 60, 64],
      [48, 55, 60, 62, 67],
    ],
    bass: [38, 34, 33, 36],
    plinks: D_MINOR_PENTA,
    plinksPerBar: [0, 3],
    padCutoff: 900,
    level: 0.5,
  },
  menu: {
    bar: 7.2,
    chords: [
      [50, 57, 62, 65, 69],
      [46, 58, 62, 65, 69],
      [43, 55, 58, 62, 67],
      [45, 57, 61, 64, 69],
    ],
    bass: [38, 34, 31, 33],
    plinks: D_MINOR_PENTA,
    plinksPerBar: [1, 3],
    padCutoff: 1100,
    level: 0.5,
  },
};

export type MusicEvent =
  | { kind: 'pad'; t: number; dur: number; notes: readonly number[] }
  | { kind: 'bass'; t: number; dur: number; note: number }
  | { kind: 'plink'; t: number; note: number; gain: number };

/** Deterministic 0..1 random per (bar, n): the same bar always plays the same plinks. */
function hash01(bar: number, n: number): number {
  let x = Math.imul(bar + 1, 0x9e3779b1) ^ Math.imul(n + 7, 0x85ebca6b);
  x ^= x >>> 15;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 13;
  return (x >>> 0) / 0x100000000;
}

/**
 * Events of bar `index`, with times relative to the bar start (s). Pads overlap the next bar a
 * little so the chord changes cross-fade.
 */
export function scoreBar(track: MusicTrack, index: number): MusicEvent[] {
  const i = index % track.chords.length;
  const events: MusicEvent[] = [
    { kind: 'pad', t: 0, dur: track.bar * 1.25, notes: track.chords[i] },
    { kind: 'bass', t: 0, dur: track.bar * 1.1, note: track.bass[i % track.bass.length] },
  ];
  const [min, max] = track.plinksPerBar;
  const count = min + Math.floor(hash01(index, 0) * (max - min + 1));
  // Plinks fall on eighth-note slots of a 4-beat bar, never on the downbeat (the pad's attack).
  const slot = track.bar / 8;
  const used = new Set<number>();
  for (let n = 0; n < count; n++) {
    const s = 1 + Math.floor(hash01(index, n * 2 + 1) * 7);
    if (used.has(s)) continue;
    used.add(s);
    const note = track.plinks[Math.floor(hash01(index, n * 2 + 2) * track.plinks.length)];
    events.push({ kind: 'plink', t: s * slot, note, gain: 0.5 + 0.5 * hash01(index, n + 40) });
  }
  return events;
}

export const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const SILENT = 0.0001;
/** How far ahead bars are scheduled (s): survives throttled timers in a background tab. */
const LOOKAHEAD_S = 2.5;
const TICK_MS = 250;

/** Plays one track on a destination bus; `stop` fades it out. */
export class MusicPlayer {
  private readonly out: GainNode;
  private readonly padFilter: BiquadFilterNode;
  private nextBar = 0;
  private nextBarAt: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly sources = new Set<AudioScheduledSourceNode>();

  constructor(
    private readonly ctx: BaseAudioContext,
    destination: AudioNode,
    private readonly track: MusicTrack,
    fadeInS = 3,
  ) {
    const t0 = ctx.currentTime;
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(SILENT, t0);
    this.out.gain.exponentialRampToValueAtTime(track.level, t0 + fadeInS);
    this.out.connect(destination);
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = track.padCutoff;
    this.padFilter.Q.value = 0.3;
    this.padFilter.connect(this.out);
    this.nextBarAt = t0 + 0.05;
    this.pump();
    this.timer = setInterval(() => this.pump(), TICK_MS);
  }

  public stop(fadeS = 1.5): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(Math.max(SILENT, this.out.gain.value), t);
    this.out.gain.exponentialRampToValueAtTime(SILENT, t + fadeS);
    for (const s of this.sources) {
      try {
        s.stop(t + fadeS + 0.05);
      } catch {
        // Not started yet: it will never sound once `out` is silent and disconnected.
      }
    }
    setTimeout(() => this.out.disconnect(), (fadeS + 0.2) * 1000);
  }

  private pump(): void {
    const horizon = this.ctx.currentTime + LOOKAHEAD_S;
    // After a long stall (suspended context) skip ahead instead of piling bars up.
    if (this.nextBarAt < this.ctx.currentTime - this.track.bar) this.nextBarAt = this.ctx.currentTime + 0.05;
    while (this.nextBarAt < horizon) {
      for (const e of scoreBar(this.track, this.nextBar)) this.play(e, this.nextBarAt + e.t);
      this.nextBar++;
      this.nextBarAt += this.track.bar;
    }
  }

  private play(e: MusicEvent, at: number): void {
    const ctx = this.ctx;
    if (e.kind === 'pad') {
      const env = this.envelope(at, e.dur, 0.055, 2.2, 2.4, this.padFilter);
      for (const note of e.notes) {
        // Two detuned voices per note: a slow chorus instead of a static tone.
        for (const detune of [-7, 6]) this.voice(note < 52 ? 'triangle' : 'sine', midiToHz(note), detune, at, e.dur, env);
      }
    } else if (e.kind === 'bass') {
      const env = this.envelope(at, e.dur, 0.16, 1.2, 2, this.out);
      this.voice('sine', midiToHz(e.note), 0, at, e.dur, env);
    } else {
      const dur = 2.4;
      const env = ctx.createGain();
      env.gain.setValueAtTime(SILENT, at);
      env.gain.exponentialRampToValueAtTime(0.035 * e.gain, at + 0.01);
      env.gain.exponentialRampToValueAtTime(SILENT, at + dur);
      env.connect(this.out);
      this.voice('sine', midiToHz(e.note), 0, at, dur, env);
      // A soft octave shimmer.
      const shimmer = ctx.createGain();
      shimmer.gain.value = 0.25;
      shimmer.connect(env);
      this.voice('sine', midiToHz(e.note + 12), 3, at, dur, shimmer);
    }
  }

  private envelope(at: number, dur: number, peak: number, attack: number, release: number, to: AudioNode): GainNode {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(SILENT, at);
    env.gain.exponentialRampToValueAtTime(peak, at + attack);
    env.gain.setValueAtTime(peak, Math.max(at + attack, at + dur - release));
    env.gain.exponentialRampToValueAtTime(SILENT, at + dur);
    env.connect(to);
    return env;
  }

  private voice(wave: OscillatorType, hz: number, detune: number, at: number, dur: number, to: AudioNode): void {
    const o = this.ctx.createOscillator();
    o.type = wave;
    o.frequency.value = hz;
    o.detune.value = detune;
    o.connect(to);
    o.start(at);
    o.stop(at + dur + 0.05);
    this.sources.add(o);
    o.onended = () => {
      this.sources.delete(o);
      o.disconnect();
    };
  }
}
