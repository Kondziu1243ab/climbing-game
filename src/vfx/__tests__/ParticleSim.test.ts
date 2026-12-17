import { describe, expect, it } from 'vitest';
import { ParticleSim } from '../ParticleSim';

describe('ParticleSim', () => {
  it('moves, fades and expires particles', () => {
    const sim = new ParticleSim(8);
    const i = sim.spawn({ x: 0, y: 0, vx: 100, life: 1, frame: 0 });
    sim.step(0.1);
    expect(sim.x[i]).toBeGreaterThan(5);
    expect(sim.alpha[i]).toBeGreaterThan(0);
    expect(sim.alive).toBe(1);
    sim.step(1);
    expect(sim.alive).toBe(0);
    expect(sim.alpha[i]).toBe(0);
  });

  it('bubbles rise (buoyancy) and drag slows them', () => {
    const sim = new ParticleSim(2);
    const i = sim.spawn({ x: 0, y: 0, vx: 200, life: 3, frame: 0, rise: 80, drag: 3 });
    for (let k = 0; k < 30; k++) sim.step(1 / 30);
    expect(sim.y[i]).toBeLessThan(-10);
    expect(Math.abs(sim.vx[i])).toBeLessThan(20);
  });

  it('never exceeds its budget: a full pool replaces the most progressed particle', () => {
    const sim = new ParticleSim(4);
    for (let k = 0; k < 4; k++) {
      sim.spawn({ x: k, y: 0, life: 1, frame: 0 });
      sim.step(0.1);
    }
    expect(sim.alive).toBe(4);
    const i = sim.spawn({ x: 99, y: 0, life: 1, frame: 0 });
    expect(i).toBe(0); // the first one is the oldest
    expect(sim.alive).toBe(4);
  });

  it('the quality limit drops particles above it at once', () => {
    const sim = new ParticleSim(10);
    for (let k = 0; k < 10; k++) sim.spawn({ x: 0, y: 0, life: 5, frame: 0 });
    sim.setLimit(3);
    expect(sim.alive).toBe(3);
    for (let k = 0; k < 10; k++) sim.spawn({ x: 0, y: 0, life: 5, frame: 0 });
    sim.step(0.01);
    expect(sim.alive).toBe(3);
  });

  it('allocates nothing after warm-up: the same arrays, any number of spawns', () => {
    const sim = new ParticleSim(64);
    const arrays = [sim.x, sim.y, sim.alpha, sim.scale, sim.frame, sim.tint];
    for (let frame = 0; frame < 2000; frame++) {
      for (let k = 0; k < 3; k++) sim.spawn({ x: frame, y: k, vx: 10, vy: -5, life: 0.5 + (k % 3) * 0.3, frame: k % 2, rise: 40 });
      sim.step(1 / 60);
    }
    expect([sim.x, sim.y, sim.alpha, sim.scale, sim.frame, sim.tint]).toEqual(arrays);
    arrays.forEach((a, k) => expect(a).toBe([sim.x, sim.y, sim.alpha, sim.scale, sim.frame, sim.tint][k]));
    expect(sim.alive).toBeLessThanOrEqual(64);
  });
});
