import { describe, expect, it } from 'vitest';
import { TimeController } from '../TimeController';

describe('TimeController beat', () => {
  it('slows the world briefly and then recovers', () => {
    const time = new TimeController();
    time.beat(0.3, 0.5);
    let dt = 0;
    for (let i = 0; i < 20; i++) dt = time.advance(1 / 60);
    expect(dt).toBeLessThan((1 / 60) * 0.6);
    for (let i = 0; i < 120; i++) dt = time.advance(1 / 60);
    expect(dt).toBeCloseTo(1 / 60, 4);
  });
});
