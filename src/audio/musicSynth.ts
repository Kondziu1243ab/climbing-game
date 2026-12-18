import { BASE_LAYERS, MUSIC_LAYERS, type LayerGains, type MusicLayer } from './MusicDirector';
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
  /** The track has the adaptive layers of `MusicDirector` (plan 03, N5). */
  layered?: boolean;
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
    layered: true,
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
  | { kind: 'plink'; t: number; note: number; gain: number }
  /** Adaptive layers: a long-tailed sine (sonar, alarm motif), a short triangle (arpeggio), a soft low thump (machines, pulse, chase). */
  | { kind: 'ping'; t: number; note: number; gain: number; dur: number; glide?: number }
  | { kind: 'pluck'; t: number; note: number; gain: number }
  | { kind: 'thump'; t: number; gain: number; hz: number };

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

/**
 * Events of an adaptive layer in bar `index` (times relative to the bar start). The base layers
 * (pad, bass, plinks) come from `scoreBar`.
 */
export function layerBar(track: MusicTrack, layer: MusicLayer, index: number): MusicEvent[] {
  const chord = track.chords[index % track.chords.length];
  const beat = track.bar / 4;
  const events: MusicEvent[] = [];
  switch (layer) {
    case 'sonar':
      // A far ping and its echo once a bar.
      events.push({ kind: 'ping', t: beat * 0.5, note: 91, gain: 1, dur: 3 }, { kind: 'ping', t: beat * 1.5, note: 91, gain: 0.35, dur: 2.5 });
      break;
    case 'arp': {
      // Slow sixteenth-of-a-bar arpeggio up and down the chord, an octave up.
      const tones = chord.slice(1).map((n) => n + 12);
      const order = [...tones, ...tones.slice(1, -1).reverse()];
      for (let i = 0; i < 16; i++) events.push({ kind: 'pluck', t: (i * track.bar) / 16, note: order[i % order.length], gain: i % 4 === 0 ? 1 : 0.6 });
      break;
    }
    case 'machines':
      // A soft industrial beat: thumps on the beats, a lighter one after each.
      for (let b = 0; b < 4; b++) {
        events.push({ kind: 'thump', t: b * beat, gain: 1, hz: 70 });
        events.push({ kind: 'thump', t: b * beat + beat * 0.5, gain: 0.45, hz: 110 });
      }
      break;
    case 'alarm':
      // A falling two-note call, twice a bar.
      for (const b of [0, 2]) events.push({ kind: 'ping', t: b * beat + beat * 0.25, note: 81, gain: 1, dur: beat * 1.2, glide: -4 });
      break;
    case 'pulse':
      // A heartbeat: lub-dub twice a bar.
      for (const b of [0, 2]) {
        events.push({ kind: 'thump', t: b * beat, gain: 1, hz: 55 });
        events.push({ kind: 'thump', t: b * beat + beat * 0.22, gain: 0.6, hz: 50 });
      }
      break;
    case 'chase':
      // Driving eighth-of-a-beat pulse with accents on the beats.
      for (let i = 0; i < 16; i++) events.push({ kind: 'thump', t: (i * track.bar) / 16, gain: i % 4 === 0 ? 1 : 0.55, hz: i % 4 === 0 ? 65 : 90 });
      break;
    default:
      break;
  }
  return events;
}

/** Layers the player schedules for `track` (base layers only for unlayered tracks). */
function trackLayers(track: MusicTrack): readonly MusicLayer[] {
  return track.layered ? MUSIC_LAYERS : ['pad', 'bass', 'plinks'];
}

export const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const SILENT = 0.0001;
/** How far ahead bars are scheduled (s): survives throttled timers in a background tab. */
const LOOKAHEAD_S = 2.5;
const TICK_MS = 250;

/** Crossfade of a layer change, starting on the next bar boundary (s). */
const LAYER_FADE_S = 1.6;
/** Layer mix levels relative to the pad (all quiet: "a soundtrack in the background"). */
const LAYER_LEVEL: Readonly<Record<MusicLayer, number>> = {
  pad: 1,
  bass: 1,
  plinks: 1,
  sonar: 0.5,
  arp: 0.45,
  machines: 0.7,
  alarm: 0.4,
  pulse: 0.8,
  chase: 0.75,
};

interface PumpedBar {
  index: number;
  at: number;
}

/**
 * Plays one track on a destination bus; `stop` fades it out. Each layer has its own gain:
 * `setLayers` crossfades them on the next bar boundary. Layers at zero are not scheduled; one that
 * comes back is scheduled into the bars already queued from that boundary on.
 */
export class MusicPlayer {
  private readonly out: GainNode;
  private readonly padFilter: BiquadFilterNode;
  private readonly layerOut = new Map<MusicLayer, GainNode>();
  private gains: LayerGains;
  private nextBar = 0;
  private nextBarAt: number;
  private pumped: PumpedBar[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly sources = new Set<AudioScheduledSourceNode>();
  private readonly layers: readonly MusicLayer[];

  constructor(
    private readonly ctx: BaseAudioContext,
    destination: AudioNode,
    private readonly track: MusicTrack,
    fadeInS = 3,
    gains: LayerGains = BASE_LAYERS,
  ) {
    const t0 = ctx.currentTime;
    this.layers = trackLayers(track);
    this.gains = track.layered ? gains : BASE_LAYERS;
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(SILENT, t0);
    this.out.gain.exponentialRampToValueAtTime(track.level, t0 + fadeInS);
    this.out.connect(destination);
    for (const layer of this.layers) {
      const g = ctx.createGain();
      g.gain.value = this.gains[layer] * LAYER_LEVEL[layer];
      g.connect(this.out);
      this.layerOut.set(layer, g);
    }
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = track.padCutoff;
    this.padFilter.Q.value = 0.3;
    this.padFilter.connect(this.layerOut.get('pad')!);
    this.nextBarAt = t0 + 0.05;
    this.pump();
    this.timer = setInterval(() => this.pump(), TICK_MS);
  }

  /** New layer gains, faded in from the next bar boundary (adaptive tracks only). */
  public setLayers(gains: LayerGains): void {
    if (!this.track.layered) return;
    const now = this.ctx.currentTime;
    const upcoming = this.pumped.find((b) => b.at > now + 0.02);
    const at = upcoming ? upcoming.at : this.nextBarAt;
    for (const layer of this.layers) {
      const was = this.gains[layer];
      const to = gains[layer];
      if (Math.abs(was - to) < 1e-6) continue;
      const param = this.layerOut.get(layer)!.gain;
      param.cancelScheduledValues(at);
      param.setValueAtTime(was * LAYER_LEVEL[layer], at);
      param.linearRampToValueAtTime(to * LAYER_LEVEL[layer], at + LAYER_FADE_S);
      // A layer coming back: fill the bars already queued from the boundary on.
      if (was <= 0 && to > 0) {
        for (const bar of this.pumped) if (bar.at >= at - 1e-3) this.scheduleLayer(layer, bar);
      }
    }
    this.gains = gains;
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
    const now = this.ctx.currentTime;
    const horizon = now + LOOKAHEAD_S;
    // After a long stall (suspended context) skip ahead instead of piling bars up.
    if (this.nextBarAt < now - this.track.bar) this.nextBarAt = now + 0.05;
    this.pumped = this.pumped.filter((b) => b.at + this.track.bar > now);
    while (this.nextBarAt < horizon) {
      const bar = { index: this.nextBar, at: this.nextBarAt };
      this.pumped.push(bar);
      for (const layer of this.layers) if (this.gains[layer] > 0) this.scheduleLayer(layer, bar);
      this.nextBar++;
      this.nextBarAt += this.track.bar;
    }
  }

  private scheduleLayer(layer: MusicLayer, bar: PumpedBar): void {
    const to = layer === 'pad' ? this.padFilter : this.layerOut.get(layer)!;
    const base = layer === 'pad' || layer === 'bass' || layer === 'plinks';
    const events = base ? scoreBar(this.track, bar.index).filter((e) => e.kind === layerKind(layer)) : layerBar(this.track, layer, bar.index);
    for (const e of events) this.play(e, bar.at + e.t, to);
  }

  private play(e: MusicEvent, at: number, to: AudioNode): void {
    const ctx = this.ctx;
    if (e.kind === 'pad') {
      const env = this.envelope(at, e.dur, 0.055, 2.2, 2.4, to);
      for (const note of e.notes) {
        // Two detuned voices per note: a slow chorus instead of a static tone.
        for (const detune of [-7, 6]) this.voice(note < 52 ? 'triangle' : 'sine', midiToHz(note), detune, at, e.dur, env);
      }
    } else if (e.kind === 'bass') {
      const env = this.envelope(at, e.dur, 0.16, 1.2, 2, to);
      this.voice('sine', midiToHz(e.note), 0, at, e.dur, env);
    } else if (e.kind === 'plink') {
      const dur = 2.4;
      const env = this.decay(at, dur, 0.035 * e.gain, 0.01, to);
      this.voice('sine', midiToHz(e.note), 0, at, dur, env);
      // A soft octave shimmer.
      const shimmer = ctx.createGain();
      shimmer.gain.value = 0.25;
      shimmer.connect(env);
      this.voice('sine', midiToHz(e.note + 12), 3, at, dur, shimmer);
    } else if (e.kind === 'ping') {
      const env = this.decay(at, e.dur, 0.03 * e.gain, 0.02, to);
      const o = this.voice('sine', midiToHz(e.note), 0, at, e.dur, env);
      if (e.glide) o.frequency.exponentialRampToValueAtTime(midiToHz(e.note + e.glide), at + e.dur * 0.6);
    } else if (e.kind === 'pluck') {
      const env = this.decay(at, 0.9, 0.03 * e.gain, 0.008, to);
      this.voice('triangle', midiToHz(e.note), 0, at, 0.9, env);
    } else {
      const dur = 0.35;
      const env = this.decay(at, dur, 0.12 * e.gain, 0.005, to);
      const o = this.voice('sine', e.hz * 1.8, 0, at, dur, env);
      o.frequency.exponentialRampToValueAtTime(e.hz, at + 0.08);
    }
  }

  /** A fast attack and an exponential fall to silence. */
  private decay(at: number, dur: number, peak: number, attack: number, to: AudioNode): GainNode {
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(SILENT, at);
    env.gain.exponentialRampToValueAtTime(peak, at + attack);
    env.gain.exponentialRampToValueAtTime(SILENT, at + dur);
    env.connect(to);
    return env;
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

  private voice(wave: OscillatorType, hz: number, detune: number, at: number, dur: number, to: AudioNode): OscillatorNode {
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
    return o;
  }
}

function layerKind(layer: MusicLayer): MusicEvent['kind'] {
  return layer === 'plinks' ? 'plink' : (layer as 'pad' | 'bass');
}
