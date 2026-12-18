import { describe, expect, it } from 'vitest';
import { BreakableGlass, GLASS_HIT_COOLDOWN_S, GLASS_MIN_HIT_SPEED, GLASS_SURGE_S } from '../BreakableGlass';

const def = { shape: { kind: 'rect' as const, x: 0, y: -500, w: 110, h: 110 } };

describe('BreakableGlass', () => {
  it('cracks at the first hard hit and breaks at the second', () => {
    const g = new BreakableGlass('g', def);
    expect(g.registerHit(400)).toBe(false);
    expect(g.hits).toBe(1);
    expect(g.crack).toBeCloseTo(0.5);
    expect(g.collider.enabled).toBe(true);
    g.update(GLASS_HIT_COOLDOWN_S + 0.01);
    expect(g.registerHit(400)).toBe(true);
    expect(g.broken).toBe(true);
    expect(g.collider.enabled).toBe(false);
  });

  it('ignores soft contacts and hits repeated within the cooldown', () => {
    const g = new BreakableGlass('g', def);
    expect(g.registerHit(GLASS_MIN_HIT_SPEED - 1)).toBe(false);
    expect(g.hits).toBe(0);
    g.registerHit(500);
    g.registerHit(500);
    expect(g.hits).toBe(1);
  });

  it('surges toward the channel centre for a short time after it breaks', () => {
    const g = new BreakableGlass('g', def);
    g.registerHit(500);
    g.update(1);
    g.registerHit(500);
    expect(g.surgeDir).toBe(1);
    expect(g.zone.contains({ x: 60, y: -450 })).toBe(true);
    expect(g.zone.contains({ x: 60, y: 0 })).toBe(false);
    g.update(GLASS_SURGE_S + 0.1);
    expect(g.zone.contains({ x: 60, y: -450 })).toBe(false);
    const right = new BreakableGlass('r', { shape: { kind: 'rect', x: 340, y: -500, w: 110, h: 110 } });
    expect(right.surgeDir).toBe(-1);
  });

  it('resets to intact glass', () => {
    const g = new BreakableGlass('g', def);
    g.registerHit(500);
    g.update(1);
    g.registerHit(500);
    g.reset();
    expect(g.broken).toBe(false);
    expect(g.hits).toBe(0);
    expect(g.collider.enabled).toBe(true);
  });
});
