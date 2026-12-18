import { loadAudioSettings, saveAudioSettings } from './audioSettings';
import type { AudioSettings, LoopId, MusicTrackId, SoundId } from './types';
import { GAMEPLAY_LOOPS, gameplaySfxGain } from './soundMix';
import { WebAudioBackend } from './WebAudioBackend';

/**
 * Central audio module for music and sound effects. The facade the rest of the game uses; the
 * Web Audio engine (`WebAudioBackend`, plan 03 N1) sits underneath. Settings are saved.
 * Music is a generated ambient track (`musicSynth`) until the composed ones arrive (N5/N7).
 * Effects during play go through the sporadic mix in `soundMix`; the gallery previews any sound.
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
    this.backend.setMusic(track);
  }

  public stopMusic(): void {
    this.currentTrack = null;
    this.backend.setMusic(null);
  }

  /**
   * A game sound hook. Only the sporadic effects in `GAMEPLAY_SFX` sound; the rest stay silent.
   * @param gainScale louder / quieter than the recipe (e.g. by impact speed).
   */
  public playSfx(sound: SoundId, gainScale = 1): void {
    const mix = gameplaySfxGain(sound);
    if (this.settings.muted || mix <= 0) return;
    this.backend.playSfx(sound, gainScale * mix);
  }

  /** Any sound, past the mix (art gallery console). */
  public previewSfx(sound: SoundId): void {
    if (this.settings.muted) return;
    this.backend.playSfx(sound, 1);
  }

  /** A looping ambience; only loops in `GAMEPLAY_LOOPS` start unless `preview` is set. */
  public startLoop(loop: LoopId, preview = false): void {
    if (!preview && !GAMEPLAY_LOOPS.has(loop)) return;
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
