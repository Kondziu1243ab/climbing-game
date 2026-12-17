import gsap from 'gsap';
import { afterEach, describe, expect, it } from 'vitest';
import { AnimClock } from '../AnimClock';

describe('AnimClock', () => {
  const clocks: AnimClock[] = [];
  const make = () => {
    const clock = new AnimClock();
    clocks.push(clock);
    return clock;
  };
  afterEach(() => {
    for (const clock of clocks.splice(0)) clock.destroy();
  });

  it('moves a tween only when the world advances', () => {
    const clock = make();
    const door = { x: 0 };
    clock.to(door, { x: 100, duration: 1, ease: 'none' });
    expect(door.x).toBe(0);
    clock.advance(0.25);
    expect(door.x).toBeCloseTo(25);
    clock.advance(0.75);
    expect(door.x).toBeCloseTo(100);
  });

  it('stands still while paused (freeze-frame tip)', () => {
    const clock = make();
    const door = { x: 0 };
    clock.to(door, { x: 100, duration: 1, ease: 'none' });
    clock.advance(0.5);
    clock.setPaused(true);
    clock.advance(10);
    expect(door.x).toBeCloseTo(50);
    expect(clock.time).toBeCloseTo(0.5);
    clock.setPaused(false);
    clock.advance(0.5);
    expect(door.x).toBeCloseTo(100);
  });

  it('starts animations added later at the current world time', () => {
    const clock = make();
    clock.advance(5);
    const light = { alpha: 1 };
    clock.fromTo(light, { alpha: 1 }, { alpha: 0, duration: 2, ease: 'none' });
    clock.advance(1);
    expect(light.alpha).toBeCloseTo(0.5);
  });

  it('honours delays and fires callbacks in world time', () => {
    const clock = make();
    let done = 0;
    clock.to({ v: 0 }, { v: 1, duration: 0.5, delay: 1, onComplete: () => void done++ });
    clock.advance(1.2);
    expect(done).toBe(0);
    clock.advance(0.4);
    expect(done).toBe(1);
  });

  it('sequences timelines with labels', () => {
    const clock = make();
    const s = { arm: 0, head: 0 };
    const tl = clock.sequence({ defaults: { duration: 0.5, ease: 'none' } });
    tl.addLabel('look').to(s, { head: 1 }, 'look').addLabel('reach', '+=0.5').to(s, { arm: 1 }, 'reach');
    clock.advance(0.5);
    expect(s.head).toBeCloseTo(1);
    expect(s.arm).toBe(0);
    clock.advance(0.75);
    expect(s.arm).toBeCloseTo(0.5);
  });

  it('removes finished animations and clears the rest', () => {
    const clock = make();
    clock.to({ v: 0 }, { v: 1, duration: 0.2 });
    clock.to({ v: 0 }, { v: 1, duration: 5 });
    expect(clock.activeCount()).toBe(2);
    clock.advance(0.5);
    expect(clock.activeCount()).toBe(1);
    clock.clear();
    expect(clock.activeCount()).toBe(0);
  });

  it('does not run on GSAP’s own ticker', async () => {
    const clock = make();
    const door = { x: 0 };
    clock.to(door, { x: 100, duration: 0.05 });
    gsap.ticker.tick();
    await new Promise((resolve) => setTimeout(resolve, 80));
    gsap.ticker.tick();
    expect(door.x).toBe(0);
  });

  it('killTweensOf still finds tweens on the clock', () => {
    const clock = make();
    const door = { x: 0 };
    clock.to(door, { x: 100, duration: 1 });
    gsap.killTweensOf(door);
    clock.advance(1);
    expect(door.x).toBe(0);
    expect(clock.activeCount()).toBe(0);
  });
});
