import type { AudioSettings, MusicTrackId, SoundId } from './types';

/**
 * Central audio module with Web Audio API procedural SFX, adaptive music layer tracking,
 * underwater low-pass filtering, and telegraph/damage ducking.
 */
export class AudioManager {
  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.7,
    sfxVolume: 0.85,
  };

  private currentTrack: MusicTrackId | null = null;
  private musicIntensity = 0; // 0..1 adaptive progression
  private lpfCutoffHz = 1100;
  private duckGain = 1;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lpfNode: BiquadFilterNode | null = null;

  public getSettings(): Readonly<AudioSettings> {
    return this.settings;
  }

  public setMuted(muted: boolean): void {
    this.settings.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.settings.sfxVolume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setMusicVolume(volume: number): void {
    this.settings.musicVolume = Math.max(0, Math.min(1, volume));
  }

  public setSfxVolume(volume: number): void {
    this.settings.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && !this.settings.muted) {
      this.masterGain.gain.setTargetAtTime(
        this.settings.sfxVolume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
  }

  public stopMusic(): void {
    this.currentTrack = null;
  }

  public setMusicIntensity(intensity: number): void {
    this.musicIntensity = Math.max(0, Math.min(1, intensity));
  }

  public getMusicIntensity(): number {
    return this.musicIntensity;
  }

  public setUnderwaterFilter(cutoffHz: number): void {
    this.lpfCutoffHz = Math.max(300, Math.min(4000, cutoffHz));
    if (this.lpfNode && this.ctx) {
      this.lpfNode.frequency.setTargetAtTime(this.lpfCutoffHz, this.ctx.currentTime, 0.05);
    }
  }

  public triggerDucking(durationS = 0.25): void {
    this.duckGain = 0.56; // ~ -5 dB
    window.setTimeout(() => {
      this.duckGain = 1;
    }, Math.round(durationS * 1000));
  }

  public playSfx(sound: SoundId): void {
    if (this.settings.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.lpfNode) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const vol = 0.14 * this.settings.sfxVolume * this.duckGain;
    if (vol <= 0.001) return;

    switch (sound) {
      case 'slingshot_release':
        this.playTone(ctx, 'sine', 240, 520, 0.11, vol, now);
        break;
      case 'attach_suction':
        this.playTone(ctx, 'triangle', 170, 95, 0.08, vol * 0.9, now);
        break;
      case 'shrimp_pickup':
        this.playTone(ctx, 'sine', 520, 880, 0.12, vol, now);
        break;
      case 'bounce_pad':
        this.playTone(ctx, 'sine', 190, 620, 0.16, vol * 1.1, now);
        break;
      case 'bounce_non_sticky':
        this.playTone(ctx, 'triangle', 320, 210, 0.07, vol * 0.8, now);
        break;
      case 'hurt':
        this.triggerDucking(0.25);
        this.playTone(ctx, 'sawtooth', 180, 75, 0.18, vol * 1.2, now);
        break;
      case 'ink_empty':
        this.playTone(ctx, 'square', 140, 110, 0.09, vol * 0.7, now);
        break;
      case 'net_telegraph':
      case 'cable_telegraph':
      case 'jet_telegraph':
        this.triggerDucking(0.2);
        this.playTone(ctx, 'sine', 680, 740, 0.08, vol * 0.65, now);
        break;
      case 'cable_arc':
        this.playTone(ctx, 'sawtooth', 420, 190, 0.12, vol * 0.75, now);
        break;
      case 'bulkhead_slam':
        this.playTone(ctx, 'triangle', 110, 48, 0.2, vol * 1.2, now);
        break;
      case 'checkpoint':
        this.playTone(ctx, 'sine', 440, 660, 0.22, vol, now);
        break;
      case 'valve_purge':
        this.playTone(ctx, 'sine', 260, 780, 0.35, vol * 1.1, now);
        break;
      case 'ui_click':
        this.playTone(ctx, 'sine', 480, 560, 0.04, vol * 0.6, now);
        break;
      default:
        break;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.lpfNode = this.ctx.createBiquadFilter();
      this.lpfNode.type = 'lowpass';
      this.lpfNode.frequency.value = this.lpfCutoffHz;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.sfxVolume;

      this.lpfNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationS: number,
    volume: number,
    startTime: number,
  ): void {
    if (!this.lpfNode) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + durationS);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationS);

    osc.connect(gain);
    gain.connect(this.lpfNode);
    osc.start(startTime);
    osc.stop(startTime + durationS + 0.01);
  }
}
