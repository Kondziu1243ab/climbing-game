import { MUSIC_TRACKS, MusicPlayer } from './musicSynth';
import { makeNoiseBuffer, playRecipe, recipeDuration, SFX_RECIPES, startLoop, type RunningLoop } from './sfxSynth';
import type { AudioSettings, LoopId, MusicTrackId, SoundId } from './types';
import { VoiceLimiter } from './VoiceLimiter';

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
  private noise: AudioBuffer | null = null;
  private readonly voices = new VoiceLimiter();
  private readonly loops = new Map<LoopId, RunningLoop>();
  /** Loops asked for before the context existed or while muted: started on unlock / unmute. */
  private readonly wantedLoops = new Set<LoopId>();
  private aimOsc: OscillatorNode | null = null;
  private aimGain: GainNode | null = null;
  private settings: AudioSettings;
  private musicPlayer: MusicPlayer | null = null;
  private wantedTrack: MusicTrackId | null = null;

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
    if (this.ctx && this.ctx.state !== 'running') {
      void this.ctx.resume().then(() => {
        this.restartWantedLoops();
        this.startWantedMusic();
      });
    }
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
    this.music = ctx.createGain();
    this.music.connect(this.lowpass);
    this.ambient = ctx.createGain();
    this.ambient.connect(this.lowpass);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.noise = makeNoiseBuffer(ctx);
    this.applySettings(this.settings);
  }

  private startWantedMusic(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || ctx.state !== 'running' || this.musicPlayer || !this.wantedTrack) return;
    const track = MUSIC_TRACKS[this.wantedTrack] ?? MUSIC_TRACKS.level1_lab;
    if (track) this.musicPlayer = new MusicPlayer(ctx, this.music, track);
  }

  private restartWantedLoops(): void {
    for (const id of this.wantedLoops) this.startLoop(id);
  }
}
