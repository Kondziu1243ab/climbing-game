import { describe, expect, it } from 'vitest';
import { CycleTimeline, MIN_TELEGRAPH_S } from '../CycleTimeline';

const T = { rest: 1, telegraph: 0.6, active: 0.8, recover: 0.4 };

describe('CycleTimeline', () => {
  it('runs rest → telegraph → active → recover and loops', () => {
    const tl = new CycleTimeline(T);
    const seen: string[] = [tl.phase];
    for (let i = 0; i < 300; i++) {
      const changed = tl.update(0.01);
      if (changed) seen.push(changed);
    }
    expect(seen.slice(0, 5)).toEqual(['rest', 'telegraph', 'active', 'recover', 'rest']);
  });

  it('starts at the offset and reports progress', () => {
    const tl = new CycleTimeline({ ...T, offset: 1.3 });
    expect(tl.phase).toBe('telegraph');
    expect(tl.progress).toBeCloseTo(0.5);
    expect(tl.phaseTime).toBeCloseTo(0.3);
  });

  it('skips zero-length phases', () => {
    const tl = new CycleTimeline({ rest: 0, telegraph: 0.5, active: 0.5, recover: 0 });
    expect(tl.phase).toBe('telegraph');
    tl.update(0.6);
    expect(tl.phase).toBe('active');
    tl.update(0.5);
    expect(tl.phase).toBe('telegraph');
  });

  it('a faster difficulty shortens phases but never the telegraph below the minimum', () => {
    const tl = new CycleTimeline(T, 2);
    expect(tl.duration('rest')).toBeCloseTo(0.5);
    expect(tl.duration('active')).toBeCloseTo(0.4);
    expect(tl.duration('telegraph')).toBeCloseTo(Math.max(MIN_TELEGRAPH_S, 0.3));
    const slow = new CycleTimeline(T, 0.5);
    expect(slow.duration('telegraph')).toBeCloseTo(1.2);
  });

  it('reset() goes back to the offset', () => {
    const tl = new CycleTimeline({ ...T, offset: 0.2 });
    tl.update(1.5);
    tl.reset();
    expect(tl.phase).toBe('rest');
    expect(tl.phaseTime).toBeCloseTo(0.2);
  });
});
