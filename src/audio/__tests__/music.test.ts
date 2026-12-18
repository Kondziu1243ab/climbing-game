import { describe, expect, it } from 'vitest';
import { layerBar, midiToHz, MUSIC_TRACKS, scoreBar } from '../musicSynth';
import { GAMEPLAY_LOOPS, GAMEPLAY_SFX, gameplaySfxGain } from '../soundMix';
import { SOUND_IDS } from '../types';

describe('generated soundtrack', () => {
  const tracks = Object.entries(MUSIC_TRACKS);

  it('has the menu and level 1 tracks with matching chords and bass', () => {
    expect(MUSIC_TRACKS.menu).toBeDefined();
    expect(MUSIC_TRACKS.level1_lab).toBeDefined();
    for (const [, track] of tracks) expect(track!.bass.length).toBe(track!.chords.length);
  });

  it('every bar has one pad and one bass, and plinks stay inside the bar off the downbeat', () => {
    for (const [, track] of tracks) {
      for (let bar = 0; bar < 64; bar++) {
        const events = scoreBar(track!, bar);
        expect(events.filter((e) => e.kind === 'pad')).toHaveLength(1);
        expect(events.filter((e) => e.kind === 'bass')).toHaveLength(1);
        const plinks = events.filter((e) => e.kind === 'plink');
        expect(plinks.length).toBeLessThanOrEqual(track!.plinksPerBar[1]);
        for (const p of plinks) {
          expect(p.t).toBeGreaterThan(0);
          expect(p.t).toBeLessThan(track!.bar);
        }
      }
    }
  });

  it('is sparse: on average no more than two plinks a bar', () => {
    const track = MUSIC_TRACKS.level1_lab!;
    let total = 0;
    for (let bar = 0; bar < 200; bar++) total += scoreBar(track, bar).filter((e) => e.kind === 'plink').length;
    expect(total / 200).toBeLessThanOrEqual(2);
    expect(total).toBeGreaterThan(0);
  });

  it('is deterministic per bar and loops the chord progression', () => {
    const track = MUSIC_TRACKS.level1_lab!;
    expect(scoreBar(track, 5)).toEqual(scoreBar(track, 5));
    const pad = (i: number) => scoreBar(track, i).find((e) => e.kind === 'pad');
    expect(pad(1)).toEqual(pad(1 + track.chords.length));
  });

  it('converts MIDI to Hz', () => {
    expect(midiToHz(69)).toBeCloseTo(440);
    expect(midiToHz(57)).toBeCloseTo(220);
  });
});

describe('sporadic gameplay mix', () => {
  it('silences per-shot and hazard-cycle sounds', () => {
    for (const id of ['slingshot_pull', 'slingshot_release', 'attach_suction', 'glass_bump', 'membrane_boing', 'jet_telegraph', 'jet_burst', 'net_warning', 'wire_spark', 'clamp_warning', 'bullet_in'] as const) {
      expect(gameplaySfxGain(id), id).toBe(0);
    }
    expect(GAMEPLAY_LOOPS.size).toBe(0);
  });

  it('keeps failure and the machine-hall sensor beat', () => {
    expect(gameplaySfxGain('fail_sting')).toBeGreaterThan(0);
    expect(gameplaySfxGain('hall_down')).toBeGreaterThan(0);
    expect(gameplaySfxGain('sensor_blind')).toBeGreaterThan(0);
  });

  it('only lists known sounds, at most at full level', () => {
    for (const [id, gain] of Object.entries(GAMEPLAY_SFX)) {
      expect(SOUND_IDS).toContain(id);
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThanOrEqual(1);
    }
  });
});

describe('adaptive layers (plan 03, N5)', () => {
  const track = MUSIC_TRACKS.level1_lab!;
  const extra = ['sonar', 'arp', 'machines', 'alarm', 'pulse', 'chase'] as const;

  it('the level track is layered, the menu is not', () => {
    expect(track.layered).toBe(true);
    expect(MUSIC_TRACKS.menu!.layered).toBeFalsy();
  });

  it('every extra layer plays inside its bar and is deterministic', () => {
    for (const layer of extra) {
      for (let bar = 0; bar < 8; bar++) {
        const events = layerBar(track, layer, bar);
        expect(events.length).toBeGreaterThan(0);
        for (const e of events) {
          expect(e.t).toBeGreaterThanOrEqual(0);
          expect(e.t).toBeLessThan(track.bar);
        }
        expect(layerBar(track, layer, bar)).toEqual(events);
      }
    }
  });

  it('the chase is the densest layer, the sonar the sparsest', () => {
    const count = (l: (typeof extra)[number]) => layerBar(track, l, 0).length;
    for (const l of extra) {
      expect(count('chase')).toBeGreaterThanOrEqual(count(l));
      expect(count('sonar')).toBeLessThanOrEqual(count(l));
    }
  });

  it('the arpeggio uses the notes of the bar chord', () => {
    for (let bar = 0; bar < 4; bar++) {
      const chord = track.chords[bar].map((n) => n + 12);
      for (const e of layerBar(track, 'arp', bar)) expect(chord).toContain((e as { note: number }).note);
    }
  });
});
