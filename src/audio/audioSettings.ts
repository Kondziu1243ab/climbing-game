import type { AudioSettings } from './types';

/** Saved audio settings (plan 03, N1): volumes and mute survive a reload. */
const STORAGE_KEY = 'ucieczka_z_glebin_audio';

export const DEFAULT_AUDIO_SETTINGS: Readonly<AudioSettings> = { muted: false, musicVolume: 0.7, sfxVolume: 0.85 };

const clamp01 = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);

/** Parses stored settings; anything missing or broken falls back to the defaults. */
export function parseAudioSettings(raw: string | null): AudioSettings {
  const d = DEFAULT_AUDIO_SETTINGS;
  if (!raw) return { ...d };
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof AudioSettings, unknown>>;
    return {
      muted: typeof v.muted === 'boolean' ? v.muted : d.muted,
      musicVolume: clamp01(v.musicVolume, d.musicVolume),
      sfxVolume: clamp01(v.sfxVolume, d.sfxVolume),
    };
  } catch {
    return { ...d };
  }
}

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadAudioSettings(storage: KeyValueStorage | null = defaultStorage()): AudioSettings {
  try {
    return parseAudioSettings(storage?.getItem(STORAGE_KEY) ?? null);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings, storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}
