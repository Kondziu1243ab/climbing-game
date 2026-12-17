import { describe, expect, it } from 'vitest';
import { FrameGate } from '../FrameGate';

/** Runs the gate over `seconds` of refreshes at `hz` (with optional jitter) and returns the fps. */
function run(hz: number, seconds = 2, jitter = 0): { fps: number; maxGap: number } {
  const gate = new FrameGate();
  const period = 1000 / hz;
  let frames = 0;
  let lastFrame = 0;
  let maxGap = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const now = i * period + (jitter ? Math.sin(i * 12.9898) * jitter : 0);
    if (gate.accept(now)) {
      if (frames > 0) maxGap = Math.max(maxGap, now - lastFrame);
      lastFrame = now;
      frames++;
    }
  }
  return { fps: frames / seconds, maxGap };
}

describe('FrameGate', () => {
  it('runs every refresh at 60 Hz', () => {
    expect(run(60).fps).toBeCloseTo(60, 0);
  });

  it('runs every second refresh at 120 Hz, evenly (no 40 fps pattern)', () => {
    const r = run(120);
    expect(r.fps).toBeGreaterThan(59);
    expect(r.fps).toBeLessThan(61);
    expect(r.maxGap).toBeLessThan(17);
  });

  it('stays even at 120 Hz with rAF jitter', () => {
    const r = run(120, 2, 0.6);
    expect(r.fps).toBeGreaterThan(58);
    expect(r.fps).toBeLessThan(62);
    expect(r.maxGap).toBeLessThan(18.5);
  });

  it('averages close to 60 fps at 90 and 144 Hz', () => {
    for (const hz of [90, 144]) {
      const r = run(hz);
      expect(r.fps).toBeGreaterThan(55);
      expect(r.fps).toBeLessThan(66);
    }
  });

  it('does not exceed the refresh rate of a slow screen', () => {
    expect(run(30).fps).toBeCloseTo(30, 0);
  });

  it('a long gap gives one frame, not a burst', () => {
    const gate = new FrameGate();
    gate.accept(0);
    expect(gate.accept(1000)).toBe(true);
    expect(gate.accept(1008.3)).toBe(false);
  });
});
