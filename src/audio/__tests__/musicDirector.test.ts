import { describe, expect, it } from 'vitest';
import type { StationStateId } from '../../game/script/StationState';
import { chaseCue, MUSIC_LAYERS, musicLayers, sameGains } from '../MusicDirector';

const STATES: StationStateId[] = ['NOMINAL', 'ANOMALY', 'WARNING', 'ALARM', 'BLACKOUT', 'LOCKDOWN', 'CHASE', 'PURGE'];
const at = (state: StationStateId, section = 'quarantine', hallRunning = true) => musicLayers({ state, section, hallRunning });

describe('MusicDirector', () => {
  it('every state keeps the pad and gains stay in 0..1', () => {
    for (const s of STATES) {
      const g = at(s);
      expect(g.pad).toBeGreaterThan(0);
      for (const l of MUSIC_LAYERS) {
        expect(g[l]).toBeGreaterThanOrEqual(0);
        expect(g[l]).toBeLessThanOrEqual(1);
      }
    }
  });

  it('builds up with the alarm: sonar at rest, arpeggio from the warning, the alarm motif from ALARM', () => {
    expect(at('NOMINAL').sonar).toBe(1);
    expect(at('NOMINAL').arp).toBe(0);
    expect(at('WARNING').arp).toBeGreaterThan(0);
    expect(at('WARNING').alarm).toBe(0);
    expect(at('ALARM').alarm).toBe(1);
  });

  it('the machine layer plays only in the running hall', () => {
    expect(at('WARNING', 'machine-hall').machines).toBe(1);
    expect(at('WARNING', 'machine-hall', false).machines).toBe(0);
    expect(at('WARNING', 'filtration').machines).toBe(0);
  });

  it('blackout and lockdown are near silence; the chase is the only full beat; purge cuts to the motif', () => {
    const loud = (s: StationStateId) => MUSIC_LAYERS.reduce((sum, l) => sum + at(s)[l], 0);
    expect(loud('BLACKOUT')).toBeLessThan(loud('ALARM') / 2);
    expect(loud('LOCKDOWN')).toBeLessThan(loud('ALARM') / 2);
    for (const s of STATES) expect(at(s).chase).toBe(s === 'CHASE' ? 1 : 0);
    expect(at('PURGE')).toMatchObject({ bass: 0, arp: 0, alarm: 0, chase: 0, plinks: 1 });
  });

  it('compares gain sets', () => {
    expect(sameGains(at('ALARM'), at('ALARM'))).toBe(true);
    expect(sameGains(at('ALARM'), at('CHASE'))).toBe(false);
  });
});

describe('chaseCue', () => {
  it('plays only once the bulkheads are after the player and cuts at the valve', () => {
    expect(chaseCue('LOCKDOWN', false)).toBe('off');
    expect(chaseCue('LOCKDOWN', true)).toBe('on');
    expect(chaseCue('CHASE', true)).toBe('on');
    expect(chaseCue('PURGE', true)).toBe('end');
  });
});
