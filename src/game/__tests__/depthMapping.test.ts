import { describe, expect, it } from 'vitest';
import { depthAtY, validateDepthStops } from '../depthMapping';

const STOPS = [
  { y: 0, meters: 3000 },
  { y: -1500, meters: 2850 },
  { y: -5000, meters: 2600 },
];

describe('depthAtY', () => {
  it('hits every stop exactly', () => {
    for (const stop of STOPS) expect(depthAtY(STOPS, stop.y)).toBeCloseTo(stop.meters);
  });

  it('interpolates linearly inside a segment', () => {
    expect(depthAtY(STOPS, -750)).toBeCloseTo(2925);
    expect(depthAtY(STOPS, -3250)).toBeCloseTo(2725);
  });

  it('clamps below the first and above the last stop', () => {
    expect(depthAtY(STOPS, 200)).toBe(3000);
    expect(depthAtY(STOPS, -9000)).toBe(2600);
  });

  it('validates ordering', () => {
    expect(validateDepthStops(STOPS)).toEqual([]);
    expect(validateDepthStops([STOPS[1], STOPS[0]]).length).toBeGreaterThan(0);
    expect(validateDepthStops([STOPS[0]]).length).toBeGreaterThan(0);
  });
});
