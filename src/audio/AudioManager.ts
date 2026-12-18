import { loadAudioSettings, saveAudioSettings } from './audioSettings';
import type { AudioSettings, LoopId, MusicTrackId, SoundId } from './types';
import { WebAudioBackend } from './WebAudioBackend';

/**
 * Central audio module for music and sound effects. The facade the rest of the game uses; the
 * Web Audio engine (`WebAudioBackend`, plan 03 N1) sits underneath. Settings are saved.
 * Music is still silent: the adaptive `MusicDirector` comes in N5 (the track id is kept).
 */
export class AudioManager {
  private settings: AudioSettings = loadAudioSettings();
  private readonly backend = new WebAudioBackend(this.settings);
  private currentTrack: MusicTrackId | null = null;

  /** Starts listening for the first gesture that unlocks audio (call once in the browser). */
  public installUnlock(): void {
    this.backend.installUnlock();
  }

  public getSettings(): Readonly<AudioSettings> {
    return this.settings;
  }

  public setMuted(muted: boolean): void {
    this.update({ muted });
  }

  public setMusicVolume(volume: number): void {
    this.update({ musicVolume: Math.max(0, Math.min(1, volume)) });
  }

  public setSfxVolume(volume: number): void {
    this.update({ sfxVolume: Math.max(0, Math.min(1, volume)) });
  }

  public playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
  }

  public stopMusic(): void {
    this.currentTrack = null;
  }

  /** @param gainScale louder / quieter than the recipe (e.g. by impact speed). */
  public playSfx(sound: SoundId, gainScale = 1): void {
    if (this.settings.muted) return;
    this.backend.playSfx(sound, gainScale);
  }

  public startLoop(loop: LoopId): void {
    this.backend.startLoop(loop);
  }

  public stopLoop(loop: LoopId): void {
    this.backend.stopLoop(loop);
  }

  /** Scene change: no loop or aiming tone outlives its scene. */
  public stopAll(): void {
    this.backend.stopAllLoops();
    this.backend.setAimTone(null);
    this.backend.setMuffle(1);
  }

  /** Aiming tone rising with the pull power (0..1); null while not aiming. */
  public setAimTone(power: number | null): void {
    this.backend.setAimTone(power);
  }

  /** Muffles music and ambience (1 = open): bullet-time. */
  public setMuffle(amount: number): void {
    this.backend.setMuffle(amount);
  }

  private update(change: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...change };
    saveAudioSettings(this.settings);
    this.backend.applySettings(this.settings);
  }
}
