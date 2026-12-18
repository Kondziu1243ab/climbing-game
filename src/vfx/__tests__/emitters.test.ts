import { describe, expect, it } from 'vitest';
import { bubbles, cloud, RateEmitter, sparks } from '../emitters';
import { ParticleSim, type SpawnSpec } from '../ParticleSim';

const fixed = () => 0.5;

describe('emitters', () => {
  it('emit the requested count and reuse one spec object', () => {
    const seen: SpawnSpec[] = [];
    bubbles((s) => seen.push(s), fixed, 10, 20, 4, { frame: 0 });
    expect(seen).toHaveLength(4);
    expect(new Set(seen).size).toBe(1);
  });

  it('bubbles rise and clouds grow', () => {
    const out: SpawnSpec[] = [];
    bubbles((s) => out.push({ ...s }), fixed, 0, 0, 1, { frame: 0 });
    expect(out[0].vy!).toBeLessThan(0);
    expect(out[0].rise!).toBeGreaterThan(0);
    cloud((s) => out.push({ ...s }), fixed, 0, 0, { frame: 1, tint: 1, dirX: 1, dirY: 0, speed: 100, count: 1 });
    expect(out[1].scaleTo!).toBeGreaterThan(out[1].scaleFrom!);
    expect(out[1].vx!).toBeGreaterThan(0);
  });

  it('sparks fly along their rotation', () => {
    const out: SpawnSpec[] = [];
    sparks((s) => out.push({ ...s }), () => 0.25, 0, 0, 1, { frame: 2 });
    const s = out[0];
    expect(Math.atan2(s.vy!, s.vx!)).toBeCloseTo(s.rotation!, 5);
  });

  it('a pool driven by emitters stays within its budget', () => {
    const sim = new ParticleSim(32);
    sim.setLimit(10);
    for (let i = 0; i < 20; i++) bubbles((s) => sim.spawn(s), Math.random, 0, 0, 3, { frame: 0 });
    expect(sim.alive).toBe(10);
  });
});

describe('RateEmitter', () => {
  it('emits the rate over time without drift', () => {
    const e = new RateEmitter(10);
    let n = 0;
    for (let i = 0; i < 60; i++) n += e.tick(1 / 60);
    expect(n).toBe(10);
  });

  it('keeps no backlog while off and caps a hitch', () => {
    const e = new RateEmitter(20);
    expect(e.tick(5, false)).toBe(0);
    expect(e.tick(5)).toBe(5);
  });
});
