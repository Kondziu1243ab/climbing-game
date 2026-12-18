import { describe, expect, it } from 'vitest';
import { FrameStats, percentile, SPIKE_MS } from '../frameStats';

describe('percentile', () => {
  it('uses nearest rank on a sorted copy', () => {
    const values = [5, 1, 4, 2, 3];
    expect(percentile(values, 50)).toBe(3);
    expect(percentile(values, 100)).toBe(5);
    expect(percentile(values, 0)).toBe(1);
    expect(values).toEqual([5, 1, 4, 2, 3]);
  });

  it('returns 0 for no values', () => {
    expect(percentile([], 95)).toBe(0);
  });

  it('p95 of 1..100 is 95', () => {
    expect(percentile(Array.from({ length: 100 }, (_, i) => i + 1), 95)).toBe(95);
  });
});

describe('FrameStats', () => {
  it('summarises frames: fps, percentiles, max and spikes', () => {
    const stats = new FrameStats(10);
    for (let i = 0; i < 9; i++) stats.push(1000 / 60, 4);
    stats.push(SPIKE_MS + 10, 30);
    const s = stats.summary();
    expect(s.frames).toBe(10);
    expect(s.frameP50).toBeCloseTo(16.67, 1);
    expect(s.frameMax).toBe(SPIKE_MS + 10);
    expect(s.cpuP50).toBe(4);
    expect(s.cpuMax).toBe(30);
    expect(s.spikes).toBe(1);
    expect(s.fps).toBeCloseTo((10 * 1000) / (9 * (1000 / 60) + SPIKE_MS + 10), 5);
  });

  it('keeps only the latest frames once full', () => {
    const stats = new FrameStats(4);
    for (const ms of [100, 100, 10, 10, 10, 10]) stats.push(ms, 1);
    const s = stats.summary();
    expect(s.frames).toBe(4);
    expect(s.frameMax).toBe(10);
    expect(s.spikes).toBe(0);
  });

  it('reset empties the window', () => {
    const stats = new FrameStats(4);
    stats.push(20, 5);
    stats.reset();
    expect(stats.size).toBe(0);
    expect(stats.summary()).toMatchObject({ frames: 0, fps: 0, frameP95: 0, cpuMax: 0 });
  });
});
