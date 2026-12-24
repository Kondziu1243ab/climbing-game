import chaseValveUrl from '../../assets/audio/chase-valve.m4a?url';
import chaseUrl from '../../assets/audio/chase.m4a?url';
import { BASE_LAYERS, sameGains, type ChaseCue, type LayerGains } from './MusicDirector';
import { MUSIC_TRACKS, MusicPlayer } from './musicSynth';
import { makeNoiseBuffer, playRecipe, recipeDuration, SFX_RECIPES, startLoop, type RunningLoop } from './sfxSynth';
import type { AudioSettings, LoopId, MusicTrackId, SoundId } from './types';
import { VoiceLimiter } from './VoiceLimiter';

/** Music level under a ducking sound. */
const DUCK_DEPTH = 0.35;
const ECHO_DELAY_S = 0.32;
const ECHO_FEEDBACK = 0.4;
/** Echo level at full muffle (bullet-time). */
const ECHO_WET = 0.45;
/** The chase music (composed files, `scripts/audio/chase-music.py`). */
const CHASE_LEVEL = 0.9;
/**
 * The theme starts as the bulkheads set off, this far into its 1.8 s intro, so that the intro's
 * hit lands right after the first jump (0.3 s later).
 */
const CHASE_START_S = 1.5;
/** After the intro and the first pass the theme loops over its two built-up passes. */
const CHASE_LOOP_START_S = 25.8;
const CHASE_LOOP_END_S = 61.8;
const CHASE_FADE_OUT_S = 0.3;
/** The cut at the valve. */
const CHASE_CUT_S = 0.02;

/**
 * Web Audio engine under `AudioManager` (plan 03, N1). Pixi `Assets` does not load audio, so sound
 * lives entirely here.
 *
 * - The `AudioContext` is created and resumed on the first user gesture (browsers keep it
 *   suspended until then); before that every call is a silent no-op.
 * - Buses: `music` and `ambient` go through a low-pass filter (bullet-time and ducking, N6),
 *   `sfx` stays clean so telegraphs are always crisp; all three into `master`.
 * - Effects are budgeted by `VoiceLimiter`.
 * - Without Web Audio (tests, old browsers) nothing happens and nothing throws.
 */
export class WebAudioBackend {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private ambient: GainNode | null = null;
  private sfx: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  /** Ducking of music and ambience under important sounds (N6). */
  private duckGain: GainNode | null = null;
  /** Bullet-time echo on music and ambience: a feedback delay, open only while muffled (N6). */
  private echoWet: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private readonly voices = new VoiceLimiter();
  private readonly loops = new Map<LoopId, RunningLoop>();
  /** Loops asked for before the context existed or while muted: started on unlock / unmute. */
  private readonly wantedLoops = new Set<LoopId>();
  private aimOsc: OscillatorNode | null = null;
  private aimGain: GainNode | null = null;
  private settings: AudioSettings;
  private musicPlayer: MusicPlayer | null = null;
  private chaseCue: ChaseCue = 'off';
  private chaseNeeded = false;
  private chaseBuffers: { theme: AudioBuffer; valve: AudioBuffer } | null = null;
  private chaseLoading: Promise<void> | null = null;
  private chaseGain: GainNode | null = null;
  private chaseSource: AudioBufferSourceNode | null = null;
  private wantedTrack: MusicTrackId | null = null;
  private layers: LayerGains = BASE_LAYERS;

  constructor(settings: AudioSettings) {
    this.settings = { ...settings };
  }

  /** True once the context runs (after the first gesture). */
  public get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Listens for the first gesture to create / resume the context (browser only). */
  public installUnlock(target: Pick<Window, 'addEventListener' | 'removeEventListener'> = window): void {
    const unlock = () => {
      this.unlock();
      if (this.running) {
        target.removeEventListener('pointerdown', unlock);
        target.removeEventListener('keydown', unlock);
      }
    };
    target.addEventListener('pointerdown', unlock);
    target.addEventListener('keydown', unlock);
  }

  public unlock(): void {
    if (!this.ctx) this.create();
    if (!this.ctx) return;
    const start = () => {
      this.restartWantedLoops();
      this.startWantedMusic();
      if (this.chaseNeeded) this.loadChase();
      this.syncChase();
    };
    // Created inside a gesture, the context may already run (Chrome): start at once.
    if (this.ctx.state === 'running') start();
    else void this.ctx.resume().then(start);
  }

  public applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.master || !this.music || !this.ambient || !this.sfx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.muted ? 0 : 1, t, 0.03);
    this.music.gain.setTargetAtTime(settings.musicVolume, t, 0.03);
    this.ambient.gain.setTargetAtTime(settings.musicVolume, t, 0.03);
    this.sfx.gain.setTargetAtTime(settings.sfxVolume, t, 0.03);
  }

  public playSfx(id: SoundId, gainScale = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx || !this.noise || ctx.state !== 'running' || this.settings.muted) return;
    const recipe = SFX_RECIPES[id];
    if (!this.voices.tryStart(id, ctx.currentTime, recipeDuration(recipe))) return;
    playRecipe(ctx, this.sfx, recipe, this.noise, gainScale);
  }

  /** Background track (null = fade out). Asked for before unlock: starts on the first gesture. */
  public setMusic(track: MusicTrackId | null): void {
    if (track === this.wantedTrack && (this.musicPlayer || track === null)) return;
    this.wantedTrack = track;
    this.musicPlayer?.stop();
    this.musicPlayer = null;
    this.startWantedMusic();
  }

  /** Fetches and decodes the chase music ahead of time, so it starts on cue. */
  public preloadChase(): void {
    this.chaseNeeded = true;
    this.loadChase();
  }

  /**
   * The chase music, under the music bus (see `ChaseCue`). Asked for before unlock or before the
   * files have loaded, it starts as soon as it can.
   */
  public setChaseTheme(cue: ChaseCue): void {
    if (cue === this.chaseCue) return;
    this.chaseCue = cue;
    this.syncChase();
  }

  /** Adaptive layer gains of the current track (`MusicDirector`); kept for the next track too. */
  public setMusicLayers(gains: LayerGains): void {
    if (sameGains(gains, this.layers)) return;
    this.layers = gains;
    this.musicPlayer?.setLayers(gains);
  }

  public startLoop(id: LoopId): void {
    this.wantedLoops.add(id);
    const ctx = this.ctx;
    if (!ctx || !this.ambient || !this.noise || ctx.state !== 'running' || this.loops.has(id)) return;
    this.loops.set(id, startLoop(ctx, this.ambient, id, this.noise));
  }

  public stopLoop(id: LoopId, fadeS = 0.6): void {
    this.wantedLoops.delete(id);
    this.loops.get(id)?.stop(fadeS);
    this.loops.delete(id);
  }

  public stopAllLoops(): void {
    for (const id of [...this.loops.keys()]) this.stopLoop(id, 0.2);
    this.wantedLoops.clear();
  }

  /**
   * Aiming tone (§3.8): a soft sine rising with the pull, null = silent. Called every frame;
   * changes glide so they never click.
   */
  public setAimTone(power: number | null): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if (power === null) {
      if (this.aimGain) this.aimGain.gain.setTargetAtTime(0, t, 0.04);
      return;
    }
    if (!this.aimOsc || !this.aimGain) {
      this.aimGain = ctx.createGain();
      this.aimGain.gain.value = 0;
      this.aimOsc = ctx.createOscillator();
      this.aimOsc.type = 'sine';
      this.aimOsc.connect(this.aimGain).connect(this.sfx);
      this.aimOsc.start();
    }
    this.aimOsc.frequency.setTargetAtTime(260 + 520 * power, t, 0.03);
    this.aimGain.gain.setTargetAtTime(this.settings.muted ? 0 : 0.025 + 0.045 * power, t, 0.03);
  }

  /** Music / ambience filter (1 = open, lower = muffled): bullet-time, ducking (N6). */
  public setMuffle(amount: number): void {
    if (!this.ctx || !this.lowpass) return;
    const cutoff = 400 + (20000 - 400) * Math.max(0, Math.min(1, amount));
    this.lowpass.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.08);
    this.echoWet?.gain.setTargetAtTime(ECHO_WET * (1 - Math.max(0, Math.min(1, amount))), this.ctx.currentTime, 0.1);
  }

  /**
   * Ducks music and ambience under a sound that must be heard (damage, failure, story beats):
   * down to `depth` at once, back over `releaseS` after `holdS`.
   */
  public duck(depth = DUCK_DEPTH, holdS = 0.25, releaseS = 0.9): void {
    const ctx = this.ctx;
    if (!ctx || !this.duckGain) return;
    const t = ctx.currentTime;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.min(g.value, 1), t);
    g.linearRampToValueAtTime(depth, t + 0.04);
    g.setValueAtTime(depth, t + 0.04 + holdS);
    g.linearRampToValueAtTime(1, t + 0.04 + holdS + releaseS);
  }

  private create(): void {
    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 20000;
    this.lowpass.connect(this.master);
    // Echo: lowpass → delay ⟲ feedback → wet → master.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = ECHO_DELAY_S;
    const feedback = ctx.createGain();
    feedback.gain.value = ECHO_FEEDBACK;
    this.echoWet = ctx.createGain();
    this.echoWet.gain.value = 0;
    this.lowpass.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(this.echoWet).connect(this.master);
    this.duckGain = ctx.createGain();
    this.duckGain.connect(this.lowpass);
    this.music = ctx.createGain();
    this.music.connect(this.duckGain);
    this.ambient = ctx.createGain();
    this.ambient.connect(this.duckGain);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.noise = makeNoiseBuffer(ctx);
    this.applySettings(this.settings);
  }

  private startWantedMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || ctx.state !== 'running' || this.musicPlayer || !this.wantedTrack) return;
    const track = MUSIC_TRACKS[this.wantedTrack] ?? MUSIC_TRACKS.level1_lab;
    if (track) this.musicPlayer = new MusicPlayer(ctx, this.music, track, 3, this.layers);
  }

  /** Starts or stops the chase theme to match `chaseCue`. */
  private syncChase(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || ctx.state !== 'running') return;
    if (this.chaseCue !== 'on') {
      const ending = this.chaseCue === 'end' && this.chaseSource !== null;
      this.stopChase(ending ? CHASE_CUT_S : CHASE_FADE_OUT_S);
      if (ending) this.playValveCut();
      return;
    }
    if (this.chaseSource) return;
    if (!this.chaseBuffers) {
      this.loadChase();
      return;
    }
    const gain = ctx.createGain();
    gain.gain.value = CHASE_LEVEL;
    gain.connect(this.music);
    const src = ctx.createBufferSource();
    src.buffer = this.chaseBuffers.theme;
    src.loop = true;
    src.loopStart = CHASE_LOOP_START_S;
    src.loopEnd = CHASE_LOOP_END_S;
    src.connect(gain);
    src.start(ctx.currentTime, CHASE_START_S);
    this.chaseGain = gain;
    this.chaseSource = src;
  }

  private stopChase(fadeS: number): void {
    const ctx = this.ctx;
    const gain = this.chaseGain;
    const src = this.chaseSource;
    if (!ctx || !gain || !src) return;
    this.chaseGain = null;
    this.chaseSource = null;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fadeS);
    src.stop(t + fadeS + 0.01);
    src.onended = () => gain.disconnect();
  }

  private playValveCut(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || !this.chaseBuffers) return;
    const gain = ctx.createGain();
    gain.gain.value = CHASE_LEVEL;
    gain.connect(this.music);
    const src = ctx.createBufferSource();
    src.buffer = this.chaseBuffers.valve;
    src.connect(gain);
    src.onended = () => gain.disconnect();
    src.start();
  }

  private loadChase(): void {
    const ctx = this.ctx;
    if (!ctx || this.chaseBuffers || this.chaseLoading) return;
    const load = (url: string) =>
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data));
    this.chaseLoading = Promise.all([load(chaseUrl), load(chaseValveUrl)])
      .then(([theme, valve]) => {
        this.chaseBuffers = { theme, valve };
        this.syncChase();
      })
      .catch(() => {
        // Without the files the chase stays quiet; the next cue tries again.
        this.chaseLoading = null;
      });
  }

  private restartWantedLoops(): void {
    for (const id of this.wantedLoops) this.startLoop(id);
  }
}
