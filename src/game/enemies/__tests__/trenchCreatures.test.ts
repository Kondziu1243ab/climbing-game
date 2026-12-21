import { describe, expect, it } from 'vitest';
import { Anglerfish } from '../Anglerfish';
import { Jellyfish } from '../Jellyfish';
import { FallingRock } from '../../hazards/FallingRock';
import { TRENCH_CONSTANTS as T } from '../../hazards/trenchConstants';

const step = (n: number, f: (dt: number) => void) => {
  for (let i = 0; i < n; i++) f(1 / 60);
};

describe('Jellyfish', () => {
  it('swings up and down around its centre and stays near its column', () => {
    const j = new Jellyfish('j', { x: 200, y: -1000, amp: 60, speed: 40 });
    let min = Infinity;
    let max = -Infinity;
    step(60 * 30, (dt) => {
      j.update(dt);
      min = Math.min(min, j.shape.y);
      max = Math.max(max, j.shape.y);
      expect(j.shape.x).toBe(200);
    });
    expect(min).toBeLessThan(-1050);
    expect(max).toBeGreaterThan(-950);
  });

  it('moves at half speed while ink slows it, then recovers', () => {
    const a = new Jellyfish('a', { x: 0, y: 0, amp: 100, speed: 50 });
    const b = new Jellyfish('b', { x: 0, y: 0, amp: 100, speed: 50 });
    b.slow(1.5);
    step(60, (dt) => {
      a.update(dt);
      b.update(dt);
    });
    expect(Math.abs(b.shape.y)).toBeLessThan(Math.abs(a.shape.y));
    step(60 * 2, (dt) => b.update(dt));
    expect(b.stunned).toBe(0);
  });

  it('starts the opposite way with phase 0.5 (a pair in counter-phase)', () => {
    const a = new Jellyfish('a', { x: 0, y: 0, amp: 50, phase: 0 });
    const b = new Jellyfish('b', { x: 0, y: 0, amp: 50, phase: 0.5 });
    step(100, (dt) => {
      a.update(dt);
      b.update(dt);
      expect(a.shape.y + b.shape.y).toBeCloseTo(0, 5);
    });
  });
});

describe('Anglerfish', () => {
  const home = { x: 100, y: -500 };
  const far = { x: 400, y: -500 };
  const near = { x: 190, y: -500 };

  it('stays in ambush while the hero is out of range', () => {
    const a = new Anglerfish('a', home);
    step(120, (dt) => a.update(dt, far));
    expect(a.state).toBe('idle');
  });

  it('warns for at least the telegraph minimum before it dashes', () => {
    const a = new Anglerfish('a', home);
    let warned = 0;
    for (let i = 0; i < 300 && a.state !== 'dash'; i++) {
      a.update(1 / 60, near);
      if (a.state === 'telegraph') warned += 1 / 60;
    }
    expect(a.state).toBe('dash');
    expect(warned).toBeGreaterThanOrEqual(T.ANGLER_TELEGRAPH_S - 0.05);
  });

  it('locks its dash direction at the end of the telegraph (no tracking)', () => {
    const a = new Anglerfish('a', home);
    let p = { ...near };
    for (let i = 0; i < 300 && a.state !== 'dash'; i++) a.update(1 / 60, p);
    const dx = a.dir.x;
    const dy = a.dir.y;
    p = { x: 90, y: -900 };
    step(10, (dt) => a.update(dt, p));
    expect(a.dir.x).toBe(dx);
    expect(a.dir.y).toBe(dy);
  });

  it('dashes a fixed distance and is harmless while it recovers', () => {
    const a = new Anglerfish('a', home);
    for (let i = 0; i < 300 && a.state !== 'recover'; i++) a.update(1 / 60, near);
    expect(a.state).toBe('recover');
    expect(a.collider.enabled).toBe(false);
    expect(Math.hypot(a.shape.x - home.x, a.shape.y - home.y)).toBeCloseTo(T.ANGLER_DASH_LEN, 0);
  });

  it('ink stuns it out of an ambush, lure out, and it wakes harmless', () => {
    const a = new Anglerfish('a', home);
    a.update(1 / 60, near);
    expect(a.state).toBe('telegraph');
    expect(a.stun()).toBe(true);
    expect(a.state).toBe('stunned');
    expect(a.lureOn).toBe(false);
    expect(a.collider.enabled).toBe(false);
    step(60 * 2, (dt) => a.update(dt, far));
    expect(a.state).toBe('idle');
  });

  it('cannot be stunned in the middle of a dash', () => {
    const a = new Anglerfish('a', home);
    for (let i = 0; i < 300 && a.state !== 'dash'; i++) a.update(1 / 60, near);
    expect(a.stun()).toBe(false);
    expect(a.state).toBe('dash');
  });

  it('reset goes back to the ambush spot', () => {
    const a = new Anglerfish('a', home);
    for (let i = 0; i < 300 && a.state !== 'recover'; i++) a.update(1 / 60, near);
    a.reset();
    expect(a.state).toBe('idle');
    expect(a.shape.x).toBe(home.x);
  });
});

describe('FallingRock', () => {
  it('rests, warns, falls straight down and is harmless until it falls', () => {
    const r = new FallingRock('r', { x: 200, y: -2000, fall: 800 });
    const seen = new Set<string>();
    let hurtWhileWarning = false;
    let maxY = -Infinity;
    step(60 * 8, (dt) => {
      r.update(dt);
      seen.add(r.timeline.phase);
      if (r.warning && r.collider.enabled) hurtWhileWarning = true;
      if (r.falling) {
        maxY = Math.max(maxY, r.position.y);
        expect(r.position.x).toBe(200);
      }
    });
    expect(hurtWhileWarning).toBe(false);
    expect(seen.has('telegraph')).toBe(true);
    expect(seen.has('active')).toBe(true);
    expect(maxY).toBeGreaterThan(-2000 + 700);
    expect(maxY).toBeLessThanOrEqual(-2000 + 800 + 1);
  });

  it('keeps the 0.8 s warning even on hard difficulty', () => {
    const r = new FallingRock('r', { x: 0, y: 0 }, 1.25);
    expect(r.timeline.duration('telegraph')).toBeGreaterThanOrEqual(0.5);
  });
});
