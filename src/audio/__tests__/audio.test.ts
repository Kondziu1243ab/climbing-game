import { describe, expect, it } from 'vitest';
import { DEFAULT_AUDIO_SETTINGS, loadAudioSettings, parseAudioSettings, saveAudioSettings } from '../audioSettings';
import { recipeDuration, SFX_RECIPES } from '../sfxSynth';
import { SOUND_IDS } from '../types';
import { VoiceLimiter } from '../VoiceLimiter';

describe('SFX recipes', () => {
  it('every SoundId has a synthesised placeholder, and every recipe is a known id', () => {
    for (const id of SOUND_IDS) expect(SFX_RECIPES[id]?.length, id).toBeGreaterThan(0);
    expect(Object.keys(SFX_RECIPES).sort()).toEqual([...SOUND_IDS].sort());
  });

  it('recipes are short, quiet enough and have valid frequencies', () => {
    for (const id of SOUND_IDS) {
      const recipe = SFX_RECIPES[id];
      expect(recipeDuration(recipe), id).toBeLessThanOrEqual(2);
      for (const layer of recipe) {
        expect(layer.gain, id).toBeGreaterThan(0);
        expect(layer.gain, id).toBeLessThanOrEqual(0.6);
        // Exponential ramps need positive frequencies.
        expect(Math.min(...layer.f), id).toBeGreaterThan(0);
      }
    }
  });

  it('duration counts delays and repeats', () => {
    expect(recipeDuration([{ kind: 'osc', wave: 'sine', f: [100, 100], dur: 0.1, gain: 0.1, delay: 0.2, repeat: { times: 3, every: 0.1 } }])).toBeCloseTo(0.5);
  });
});

describe('VoiceLimiter', () => {
  it('caps simultaneous voices and frees them when they end', () => {
    const v = new VoiceLimiter(2, 0);
    expect(v.tryStart('a', 0, 1)).toBe(true);
    expect(v.tryStart('b', 0, 1)).toBe(true);
    expect(v.tryStart('c', 0.5, 1)).toBe(false);
    expect(v.tryStart('c', 1.01, 1)).toBe(true);
    expect(v.active(1.01)).toBe(1);
  });

  it('does not repeat the same sound within the minimum gap', () => {
    const v = new VoiceLimiter(10, 0.05);
    expect(v.tryStart('hit', 0, 0.1)).toBe(true);
    expect(v.tryStart('hit', 0.02, 0.1)).toBe(false);
    expect(v.tryStart('other', 0.02, 0.1)).toBe(true);
    expect(v.tryStart('hit', 0.06, 0.1)).toBe(true);
  });
});

describe('audio settings', () => {
  it('falls back to defaults on missing or broken data and clamps volumes', () => {
    expect(parseAudioSettings(null)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(parseAudioSettings('{oops')).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(parseAudioSettings(JSON.stringify({ muted: true, musicVolume: 3, sfxVolume: -1 }))).toEqual({ muted: true, musicVolume: 1, sfxVolume: 0 });
  });

  it('round-trips through storage', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    saveAudioSettings({ muted: true, musicVolume: 0.3, sfxVolume: 0.4 }, storage);
    expect(loadAudioSettings(storage)).toEqual({ muted: true, musicVolume: 0.3, sfxVolume: 0.4 });
  });
});
