import { describe, expect, it } from 'vitest';
import { AIM_REST, aimLook, approach, fallWorry, flightTrail, INK_FULL, INK_LOW, inkGlow, LOW_INK_PULSE_HZ, WORRY_FROM, WORRY_FULL } from '../heroLook';

describe('inkGlow', () => {
  it('shines fully from 70% ink up', () => {
    for (const f of [INK_FULL, 0.85, 1]) expect(inkGlow(f, 0)).toEqual({ spots: 1, glow: 1, pale: 0 });
  });

  it('eases down between 35% and 70%', () => {
    const mid = inkGlow(0.5, 0);
    expect(mid.spots).toBeGreaterThan(0.6);
    expect(mid.spots).toBeLessThan(1);
    expect(inkGlow(0.6, 0).spots).toBeGreaterThan(mid.spots);
    expect(mid.pale).toBe(0);
  });

  it('pulses weakly below 35% (the last shot) and never reaches the full glow', () => {
    const period = 1 / LOW_INK_PULSE_HZ;
    const samples = Array.from({ length: 20 }, (_, i) => inkGlow(0.2, (i / 20) * period).spots);
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.1);
    expect(Math.max(...samples)).toBeLessThan(inkGlow(INK_LOW, 0).spots);
    expect(inkGlow(0.2, 0).pale).toBe(0);
  });

  it('goes out and pales at 0%', () => {
    const empty = inkGlow(0, 0);
    expect(empty.spots).toBe(0);
    expect(empty.pale).toBe(1);
    expect(empty.glow).toBeLessThan(0.2);
  });

  it('a boost (reserve, membrane) flares over any level and lifts the pallor', () => {
    const flare = inkGlow(0, 0, 1);
    expect(flare.spots).toBe(1);
    expect(flare.glow).toBeGreaterThan(1);
    expect(flare.pale).toBe(0);
    expect(inkGlow(1, 0, 0.5)).toEqual({ spots: 1, glow: 1, pale: 0 });
  });

  it('clamps out-of-range ink', () => {
    expect(inkGlow(1.5, 0)).toEqual(inkGlow(1, 0));
    expect(inkGlow(-1, 0)).toEqual(inkGlow(0, 0));
  });
});

describe('aimLook', () => {
  it('rests at zero power and squashes in proportion to the power', () => {
    const weak = aimLook(0.2);
    const strong = aimLook(1);
    expect(aimLook(0).along).toBe(1);
    expect(strong.along).toBeLessThan(weak.along);
    expect(strong.across).toBeGreaterThan(weak.across);
    expect(strong.pullBack).toBeGreaterThan(weak.pullBack);
    expect(strong.tension).toBe(1);
    expect(strong.squint).toBeGreaterThan(weak.squint);
    expect(AIM_REST.along).toBe(1);
  });

  it('keeps the body roughly the same size (squash, not shrink)', () => {
    const { along, across } = aimLook(1);
    expect(along * across).toBeGreaterThan(0.8);
    expect(along * across).toBeLessThan(1.1);
  });
});

describe('approach', () => {
  it('moves toward the target independently of the frame split', () => {
    const one = approach(0, 1, 10, 0.1);
    let two = approach(0, 1, 10, 0.05);
    two = approach(two, 1, 10, 0.05);
    expect(one).toBeCloseTo(two, 10);
    expect(approach(0.3, 1, 10, 0)).toBeCloseTo(0.3, 12);
  });
});

describe('fallWorry', () => {
  it('is calm when rising, resting or falling slowly', () => {
    expect(fallWorry(0, -900)).toBe(0);
    expect(fallWorry(0, 0)).toBe(0);
    expect(fallWorry(0, WORRY_FROM)).toBe(0);
  });

  it('grows with a fast, mostly vertical fall', () => {
    const mid = fallWorry(0, (WORRY_FROM + WORRY_FULL) / 2);
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.7);
    expect(fallWorry(0, WORRY_FULL)).toBe(1);
    expect(fallWorry(0, WORRY_FULL * 2)).toBe(1);
  });

  it('ignores a fast sideways flight (a dive, not a fall)', () => {
    expect(fallWorry(900, 500)).toBe(0);
    expect(fallWorry(-300, 900)).toBeGreaterThan(0.5);
  });
});

describe('flightTrail', () => {
  it('is zero when slow and full near the top speed', () => {
    expect(flightTrail(0)).toBe(0);
    expect(flightTrail(0.1)).toBe(0);
    expect(flightTrail(0.72)).toBeCloseTo(1);
    expect(flightTrail(0.4)).toBeGreaterThan(0.3);
  });
});
