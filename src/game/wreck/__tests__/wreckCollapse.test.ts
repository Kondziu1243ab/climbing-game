import { describe, expect, it } from 'vitest';
import { CAVE_IN_S, GROAN_AT, WreckCollapse } from '../WreckCollapse';

const run = (c: WreckCollapse, seconds: number, dt = 1 / 60) => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += dt) {
    const e = c.update(dt);
    if (e !== 'none') events.push(e);
  }
  return events;
};

describe('wreck collapse clock (plan 11)', () => {
  it('does nothing until started', () => {
    const c = new WreckCollapse();
    expect(run(c, 5)).toEqual([]);
    expect(c.progress).toBe(0);
  });

  it('groans at its steps, caves in when the time is up, then the run is lost', () => {
    const c = new WreckCollapse();
    c.start(10);
    expect(run(c, 10 * GROAN_AT[0] + 0.05)).toEqual(['groan']);
    expect(run(c, 10 - 10 * GROAN_AT[0])).toEqual(['groan', 'groan', 'caveIn']);
    expect(c.caving).toBe(true);
    expect(run(c, CAVE_IN_S + 0.05)).toEqual(['collapsed']);
    expect(c.active).toBe(false);
  });

  it('a fresh stretch gives the whole time again; stop ends it', () => {
    const c = new WreckCollapse();
    c.start(10);
    run(c, 8);
    c.start(10);
    expect(c.progress).toBe(0);
    c.stop();
    expect(run(c, 20)).toEqual([]);
  });

  it('Easy gives more time, Hard less', () => {
    const easy = new WreckCollapse(0.8);
    const hard = new WreckCollapse(1.2);
    easy.start(60);
    hard.start(60);
    expect(easy.total).toBeGreaterThan(60);
    expect(hard.total).toBeLessThan(60);
  });
});
