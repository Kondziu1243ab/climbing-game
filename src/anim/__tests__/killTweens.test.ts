import { gsap } from 'gsap';
import { describe, expect, it } from 'vitest';
import { killTweens } from '../killTweens';

describe('killTweens', () => {
  it('a tween that has not started yet never touches its target again', () => {
    let reads = 0;
    const item = {
      scale: { x: 1 },
      get y() {
        reads++;
        return 0;
      },
      set y(_v: number) {},
    };
    gsap.to(item, { y: 5, duration: 0.1 });
    killTweens([item, item.scale]);
    reads = 0;
    gsap.updateRoot(gsap.ticker.time + 1);
    expect(reads).toBe(0);
    expect(gsap.getTweensOf(item)).toHaveLength(0);
  });
});
