import type { LoopId, SoundId } from './types';

/**
 * Synthesised placeholder sounds (plan 03, N2): every `SoundId` as a short recipe of oscillator and
 * filtered-noise layers, so the game sounds from day one without any files. The recipes are plain
 * data (tested for completeness); `playRecipe` turns one into Web Audio nodes. Target files
 * (N7, `soundManifest`) replace them per id later.
 */

export interface OscLayer {
  kind: 'osc';
  wave: OscillatorType;
  /** Frequency at the start and the end (Hz, exponential glide). */
  f: [number, number];
  dur: number;
  gain: number;
  attack?: number;
  delay?: number;
  /** Repeat the layer `times` times, `every` seconds apart (taps, beeps). */
  repeat?: { times: number; every: number };
}

export interface NoiseLayer {
  kind: 'noise';
  filter: BiquadFilterType;
  /** Filter frequency at the start and the end (Hz). */
  f: [number, number];
  q?: number;
  dur: number;
  gain: number;
  attack?: number;
  delay?: number;
  repeat?: { times: number; every: number };
}

export type SynthLayer = OscLayer | NoiseLayer;
export type SynthRecipe = readonly SynthLayer[];

const osc = (wave: OscillatorType, f0: number, f1: number, dur: number, gain: number, extra: Partial<OscLayer> = {}): OscLayer => ({
  kind: 'osc',
  wave,
  f: [f0, f1],
  dur,
  gain,
  ...extra,
});

const noise = (filter: BiquadFilterType, f0: number, f1: number, dur: number, gain: number, extra: Partial<NoiseLayer> = {}): NoiseLayer => ({
  kind: 'noise',
  filter,
  f: [f0, f1],
  dur,
  gain,
  ...extra,
});

export const SFX_RECIPES: Record<SoundId, SynthRecipe> = {
  // Hero and slingshot
  slingshot_pull: [osc('sine', 220, 340, 0.14, 0.12)],
  slingshot_release: [noise('bandpass', 1800, 380, 0.2, 0.35, { q: 1.2 }), osc('sine', 190, 90, 0.16, 0.25)],
  attach_suction: [noise('lowpass', 900, 180, 0.12, 0.35), osc('sine', 150, 70, 0.11, 0.28)],
  shrimp_pickup: [osc('triangle', 660, 990, 0.08, 0.18), osc('triangle', 990, 1320, 0.11, 0.18, { delay: 0.07 })],
  hurt: [osc('square', 210, 70, 0.26, 0.16), noise('lowpass', 700, 150, 0.22, 0.3)],
  ink_empty: [osc('sine', 300, 150, 0.14, 0.18, { repeat: { times: 2, every: 0.13 } })],
  ui_click: [osc('triangle', 1400, 1100, 0.04, 0.1)],
  ui_back: [osc('triangle', 1100, 700, 0.06, 0.1)],

  // Lab hazards
  jet_telegraph: [noise('bandpass', 400, 1000, 0.36, 0.55, { q: 1.2, attack: 0.2 }), osc('sine', 300, 520, 0.36, 0.06, { attack: 0.2 })],
  jet_burst: [noise('lowpass', 2200, 600, 0.5, 0.32), osc('sine', 95, 60, 0.4, 0.18)],
  net_warning: [osc('square', 880, 880, 0.07, 0.1, { repeat: { times: 2, every: 0.14 } })],
  net_extend: [osc('sawtooth', 120, 260, 0.22, 0.1), noise('bandpass', 1500, 3000, 0.2, 0.1, { q: 3 })],
  net_retract: [osc('sawtooth', 260, 110, 0.25, 0.08)],
  sensor_blind: [noise('lowpass', 3000, 300, 0.4, 0.28), osc('sine', 600, 120, 0.35, 0.12)],
  wire_spark: [noise('highpass', 4000, 6000, 0.06, 0.22, { repeat: { times: 3, every: 0.06 } })],
  wire_arc: [osc('sawtooth', 60, 62, 0.4, 0.1), noise('bandpass', 2500, 2400, 0.4, 0.22, { q: 4 })],
  clamp_warning: [osc('square', 1200, 1200, 0.05, 0.09, { repeat: { times: 3, every: 0.1 } })],
  clamp_close: [noise('lowpass', 1500, 200, 0.25, 0.42), osc('square', 110, 55, 0.18, 0.18)],

  // Station and script
  lock_hiss: [osc('square', 1400, 1400, 0.02, 0.08), noise('highpass', 5000, 2600, 0.5, 0.2, { attack: 0.02, delay: 0.02 })],
  lid_pop: [noise('bandpass', 2500, 700, 0.32, 0.32, { q: 1.5 }), osc('sine', 300, 120, 0.12, 0.25)],
  power_down: [osc('sawtooth', 220, 40, 1.1, 0.12), osc('sine', 110, 30, 1.1, 0.18)],
  siren: [osc('triangle', 440, 620, 0.55, 0.14, { attack: 0.12 }), osc('triangle', 620, 440, 0.55, 0.14, { delay: 0.55, attack: 0.05 })],
  bulkhead_slam: [noise('lowpass', 900, 80, 0.6, 0.5), osc('sine', 72, 35, 0.5, 0.38)],
  valve_open: [noise('bandpass', 600, 2500, 0.8, 0.28, { q: 1.2, attack: 0.1 }), osc('sine', 80, 140, 0.8, 0.16)],
  valve_slam: [noise('lowpass', 800, 60, 0.8, 0.55), osc('sine', 60, 30, 0.7, 0.42)],
  checkpoint: [osc('triangle', 523, 523, 0.12, 0.15), osc('triangle', 784, 784, 0.2, 0.15, { delay: 0.1 })],

  // New hooks (§3.8)
  bullet_in: [osc('sine', 420, 120, 0.5, 0.15), noise('lowpass', 1200, 260, 0.5, 0.1)],
  bullet_out: [osc('sine', 120, 420, 0.35, 0.12)],
  glass_bump: [osc('sine', 1800, 1700, 0.26, 0.1), osc('triangle', 2650, 2550, 0.2, 0.05), noise('highpass', 3000, 3000, 0.03, 0.14)],
  membrane_boing: [osc('sine', 160, 430, 0.26, 0.28), osc('triangle', 320, 860, 0.2, 0.08)],
  // One knock; the scene plays it on every tap of the finger (in sync with the slowed beat).
  glass_tap: [osc('sine', 2200, 2000, 0.06, 0.12), noise('highpass', 3500, 3500, 0.02, 0.12)],
  panel_click: [osc('square', 1800, 1800, 0.02, 0.08), osc('square', 900, 900, 0.03, 0.07, { delay: 0.05 })],
  airlock_door: [noise('lowpass', 700, 150, 0.9, 0.38), osc('sawtooth', 55, 45, 0.9, 0.08)],
  // A powered-down lift wakes up: motor spinning up under a short clank.
  platform_start: [osc('sawtooth', 70, 190, 0.7, 0.1, { attack: 0.08 }), noise('bandpass', 900, 900, 0.08, 0.22, { q: 3 })],
  // Aquarium glass gives under a hit: a dry crack with a ringing tail.
  glass_crack: [noise('highpass', 4200, 2600, 0.09, 0.26), osc('sine', 2400, 1900, 0.3, 0.06, { delay: 0.02 })],
  // The pane bursts: shattering, then the rush of water.
  glass_break: [noise('highpass', 5000, 2000, 0.35, 0.3), osc('triangle', 2900, 1500, 0.4, 0.08), noise('lowpass', 900, 200, 0.9, 0.22, { delay: 0.12, attack: 0.1 })],
  airlock_pump: [noise('bandpass', 500, 300, 1.4, 0.24, { q: 2, attack: 0.25 }), osc('sine', 60, 60, 1.4, 0.12, { attack: 0.25 })],
  hall_down: [osc('sawtooth', 160, 25, 1.8, 0.14), noise('lowpass', 1500, 100, 1.8, 0.2)],
  // Steel under strain: a slow, narrow squeal over a low groan.
  hull_creak: [
    noise('bandpass', 340, 190, 1.2, 0.3, { q: 14, attack: 0.3 }),
    osc('sawtooth', 88, 52, 1.3, 0.05, { attack: 0.25 }),
    noise('bandpass', 620, 500, 0.4, 0.14, { q: 18, attack: 0.1, delay: 0.55 }),
  ],
  fail_sting: [
    osc('triangle', 392, 392, 0.25, 0.16),
    osc('triangle', 311, 311, 0.25, 0.16, { delay: 0.22 }),
    osc('triangle', 262, 250, 0.55, 0.16, { delay: 0.44 }),
  ],
  section_sting: [osc('triangle', 392, 392, 0.15, 0.12), osc('triangle', 523, 523, 0.32, 0.12, { delay: 0.12 })],
};

/** Longest a recipe sounds (s), repeats and delays included. */
export function recipeDuration(recipe: SynthRecipe): number {
  let end = 0;
  for (const layer of recipe) {
    const repeats = layer.repeat ? (layer.repeat.times - 1) * layer.repeat.every : 0;
    end = Math.max(end, (layer.delay ?? 0) + repeats + layer.dur);
  }
  return end;
}

/** One second of white noise (shared by every noise layer). */
export function makeNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

const SILENT = 0.0001;

/** Plays a recipe into `destination` now; returns how long it sounds (s). */
export function playRecipe(ctx: BaseAudioContext, destination: AudioNode, recipe: SynthRecipe, noiseBuffer: AudioBuffer, gainScale = 1): number {
  const t0 = ctx.currentTime;
  for (const layer of recipe) {
    const times = layer.repeat?.times ?? 1;
    for (let r = 0; r < times; r++) {
      const start = t0 + (layer.delay ?? 0) + r * (layer.repeat?.every ?? 0);
      const end = start + layer.dur;
      const env = ctx.createGain();
      const attack = Math.min(layer.attack ?? 0.005, layer.dur * 0.5);
      env.gain.setValueAtTime(SILENT, start);
      env.gain.exponentialRampToValueAtTime(Math.max(SILENT, layer.gain * gainScale), start + attack);
      env.gain.exponentialRampToValueAtTime(SILENT, end);
      env.connect(destination);
      let source: AudioScheduledSourceNode;
      if (layer.kind === 'osc') {
        const o = ctx.createOscillator();
        o.type = layer.wave;
        o.frequency.setValueAtTime(layer.f[0], start);
        o.frequency.exponentialRampToValueAtTime(layer.f[1], end);
        o.connect(env);
        source = o;
      } else {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        n.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = layer.filter;
        filter.Q.value = layer.q ?? 0.8;
        filter.frequency.setValueAtTime(layer.f[0], start);
        filter.frequency.exponentialRampToValueAtTime(layer.f[1], end);
        n.connect(filter).connect(env);
        source = n;
      }
      source.start(start);
      source.stop(end + 0.02);
      // Free the graph once it is done.
      source.onended = () => env.disconnect();
    }
  }
  return recipeDuration(recipe);
}

/** A running loop: `stop` fades it out over `fadeS` seconds. */
export interface RunningLoop {
  stop(fadeS?: number): void;
}

/**
 * Looping sounds. `hall_machines`: a low motor drone with a rhythmic thump (an LFO on the gain)
 * and a filtered rumble.
 */
export function startLoop(ctx: BaseAudioContext, destination: AudioNode, id: LoopId, noiseBuffer: AudioBuffer, fadeS = 0.6): RunningLoop {
  const t0 = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(SILENT, t0);
  out.gain.exponentialRampToValueAtTime(1, t0 + fadeS);
  out.connect(destination);
  const sources: AudioScheduledSourceNode[] = [];

  switch (id) {
    case 'hall_machines': {
      const drone = ctx.createOscillator();
      drone.type = 'sawtooth';
      drone.frequency.value = 55;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 260;
      const pulse = ctx.createGain();
      pulse.gain.value = 0.09;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 3.2;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.05;
      lfo.connect(lfoDepth).connect(pulse.gain);
      drone.connect(droneFilter).connect(pulse).connect(out);
      const rumble = ctx.createBufferSource();
      rumble.buffer = noiseBuffer;
      rumble.loop = true;
      const rumbleFilter = ctx.createBiquadFilter();
      rumbleFilter.type = 'bandpass';
      rumbleFilter.frequency.value = 180;
      rumbleFilter.Q.value = 1.5;
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.1;
      rumble.connect(rumbleFilter).connect(rumbleGain).connect(out);
      sources.push(drone, lfo, rumble);
      break;
    }
  }
  for (const s of sources) s.start(t0);

  let stopped = false;
  return {
    stop: (fade = 0.6) => {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(Math.max(SILENT, out.gain.value), t);
      out.gain.exponentialRampToValueAtTime(SILENT, t + fade);
      for (const s of sources) s.stop(t + fade + 0.05);
      sources[0]?.addEventListener('ended', () => out.disconnect());
    },
  };
}
