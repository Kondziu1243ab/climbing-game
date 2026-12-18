import { describe, expect, it } from 'vitest';
import { LIGHT_PALETTE, STATION_LIGHT } from '../../../../art/palette';
import { alarmPulse, beaconLook, lampLook, stepNoise, vignetteStrength, washColor } from '../lightingLooks';

describe('lighting looks', () => {
  it('pulses only in alarm states, gently with reduced motion', () => {
    expect(alarmPulse('NOMINAL', 0.3, false)).toBe(1);
    const values = Array.from({ length: 40 }, (_, i) => alarmPulse('ALARM', i * 0.05, false));
    expect(Math.min(...values)).toBeLessThan(0.7);
    const gentle = Array.from({ length: 40 }, (_, i) => alarmPulse('ALARM', i * 0.05, true));
    expect(Math.min(...gentle)).toBeGreaterThan(0.79);
  });

  it('leaves the picture untouched when there is no wash', () => {
    expect(washColor('NOMINAL', 1)).toBe(0xffffff);
    expect(washColor('LOCKDOWN', 1)).not.toBe(0xffffff);
  });

  it('keeps the vignette within the state strength', () => {
    for (const id of Object.keys(STATION_LIGHT) as (keyof typeof STATION_LIGHT)[]) {
      expect(vignetteStrength(id, 1)).toBeCloseTo(STATION_LIGHT[id].vignette);
      expect(vignetteStrength(id, 0)).toBeLessThanOrEqual(STATION_LIGHT[id].vignette);
    }
  });

  it('noise is deterministic and in 0..1', () => {
    expect(stepNoise(5, 2)).toBe(stepNoise(5, 2));
    for (let i = 0; i < 100; i++) {
      const n = stepNoise(i, 3);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
  });

  it('lamps: steady white, flickering warm, dim red, off', () => {
    expect(lampLook('NOMINAL', 1, 0, false)).toEqual({ alpha: 1, color: LIGHT_PALETTE.lamp });
    expect(lampLook('BLACKOUT', 1, 0, false).alpha).toBe(0);
    expect(lampLook('CHASE', 1, 0, false).color).toBe(LIGHT_PALETTE.alarm);
    const warning = Array.from({ length: 400 }, (_, i) => lampLook('WARNING', i / 14, 1, false).alpha);
    expect(warning.some((a) => a < 0.5)).toBe(true);
    expect(warning.filter((a) => a < 0.5).length).toBeLessThan(80);
    const reduced = Array.from({ length: 400 }, (_, i) => lampLook('WARNING', i / 14, 1, true).alpha);
    expect(reduced.every((a) => a === 0.8)).toBe(true);
  });

  it('beacons spin only in alarm states, slower with reduced motion', () => {
    expect(beaconLook('NOMINAL', 3, 0, false).on).toBe(false);
    const fast = beaconLook('ALARM', 1, 0, false).rotation;
    const slow = beaconLook('ALARM', 1, 0, true).rotation;
    expect(fast).toBeGreaterThan(slow);
    expect(beaconLook('LOCKDOWN', 1, 0, false).color).toBe(LIGHT_PALETTE.alarm);
  });

  it('sweeps every beacon in unison from the lockdown on, each on its own in the alarm', () => {
    expect(beaconLook('ALARM', 2, 0.9, false).rotation).not.toBeCloseTo(beaconLook('ALARM', 2, 1.8, false).rotation);
    expect(beaconLook('LOCKDOWN', 2, 0.9, false).rotation).toBeCloseTo(beaconLook('LOCKDOWN', 2, 1.8, false).rotation);
    expect(beaconLook('CHASE', 2, 0.9, false).rotation).toBeCloseTo(beaconLook('CHASE', 2, 2.7, false).rotation);
  });
});
