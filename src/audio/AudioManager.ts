import type { AudioSettings, MusicTrackId, SoundId } from './types';

/**
 * Central audio module for music and sound effects.
 * Audio playback will be wired to Web Audio API / @pixi/sound in later milestones.
 */
export class AudioManager {
  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.7,
    sfxVolume: 0.85,
  };

  private currentTrack: MusicTrackId | null = null;

  public getSettings(): Readonly<AudioSettings> {
    return this.settings;
  }

  public setMuted(muted: boolean): void {
    this.settings.muted = muted;
  }

  public setMusicVolume(volume: number): void {
    this.settings.musicVolume = Math.max(0, Math.min(1, volume));
  }

  public setSfxVolume(volume: number): void {
    this.settings.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  public playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
  }

  public stopMusic(): void {
    this.currentTrack = null;
  }

  public playSfx(_sound: SoundId): void {
    if (this.settings.muted) return;
  }
}
