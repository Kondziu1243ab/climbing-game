import { describe, expect, it } from 'vitest';
import { CrumbleFloor, QUAKE_FUSE_S } from '../CrumbleFloor';
import { FallingMast } from '../FallingMast';
import { Quakes } from '../Quakes';

const rect = { kind: 'rect' as const, x: 0, y: 0, w: 100, h: 16 };

describe('CrumbleFloor', () => {
  it('cracks under the hero and gives way after holdS; back after reset', () => {
    const f = new CrumbleFloor('f', { shape: rect, holdS: 0.8 });
    f.stand();
    expect(f.state).toBe('cracking');
    expect(f.update(0.5)).toBe(false);
    expect(f.update(0.31)).toBe(true);
    expect(f.state).toBe('fallen');
    expect(f.collider.enabled).toBe(false);
    f.reset();
    expect(f.collider.enabled).toBe(true);
  });

  it('a quake breaks only quake floors, after a short fuse', () => {
    const plain = new CrumbleFloor('a', { shape: rect });
    const quake = new CrumbleFloor('b', { shape: rect, quake: true });
    plain.shake();
    quake.shake();
    expect(plain.state).toBe('whole');
    expect(quake.update(QUAKE_FUSE_S + 0.01)).toBe(true);
  });
});

describe('Quakes', () => {
  it('rumbles before every strike and strikes each period', () => {
    const q = new Quakes({ period: 5, telegraph: 1, range: 600 });
    expect(q.update(10)).toBe(false);
    q.start();
    expect(q.update(3.5)).toBe(false);
    expect(q.phase).toBe('calm');
    expect(q.update(0.6)).toBe(false);
    expect(q.phase).toBe('rumble');
    expect(q.update(1)).toBe(true);
    expect(q.strikes).toBe(1);
    q.stop();
    expect(q.update(10)).toBe(false);
  });

  it('Easy (slower hazards) strikes more rarely', () => {
    const easy = new Quakes({ period: 7, telegraph: 1, range: 600 }, 0.8);
    easy.start();
    expect(easy.next).toBeGreaterThan(7);
  });
});

describe('FallingMast', () => {
  const def = { id: 'm', base: { x: 330, y: 0 }, length: 900, leanDeg: -17, fallDeg: -95, yards: [{ at: 500, half: 60 }], leanS: 4, holdS: 3, toppleS: 2 };
  const runUntil = (m: FallingMast, event: string, max = 30) => {
    for (let t = 0; t < max; t += 0.05) if (m.update(0.05) === event) return true;
    return false;
  };

  it('stands until started, leans, holds at its lean (creaking), then topples over and lies down', () => {
    const m = new FallingMast(def);
    expect(m.update(1)).toBeNull();
    expect(m.tip.x).toBeCloseTo(330);
    m.start();
    expect(m.state).toBe('leaning');
    expect(runUntil(m, 'strike', 4.2)).toBe(true);
    expect(m.state).toBe('holding');
    expect(m.tip.x).toBeLessThan(330 - 250);
    expect(m.hullAngle).toBe(0);
    // While it holds it hardly moves (a small shudder) and its parts stay grippy.
    const tip = { ...m.tip };
    for (let t = 0; t < 2.5; t += 0.05) expect(m.update(0.05)).toBeNull();
    expect(Math.hypot(m.tip.x - tip.x, m.tip.y - tip.y)).toBeLessThan(12);
    expect(runUntil(m, 'topple', 1)).toBe(true);
    expect(m.state).toBe('toppling');
    // Then it falls ever faster, the whole wreck with it, and stays down.
    let last = m.angle;
    let fastest = 0;
    let slowest = Infinity;
    for (let t = 0; t < 1.9; t += 0.05) {
      m.update(0.05);
      const step = last - m.angle;
      expect(step).toBeGreaterThanOrEqual(0);
      fastest = Math.max(fastest, step);
      slowest = Math.min(slowest, step);
      last = m.angle;
    }
    expect(fastest).toBeGreaterThan(slowest * 3);
    expect(runUntil(m, 'down', 1)).toBe(true);
    expect(m.state).toBe('down');
    expect(m.angle).toBeCloseTo((-95 * Math.PI) / 180, 3);
    expect(m.hullAngle).toBeLessThan(-1);
    for (let t = 0; t < 3; t += 0.05) expect(m.update(0.05)).toBeNull();
    m.reset();
    expect(m.state).toBe('standing');
    expect(m.hullAngle).toBe(0);
  });

  it('Easy is slower and Hard faster', () => {
    const time = (k: number) => {
      const m = new FallingMast(def, k);
      m.start();
      let t = 0;
      while (m.update(0.05) !== 'down' && t < 60) t += 0.05;
      return t;
    };
    expect(time(0.75)).toBeGreaterThan(time(1));
    expect(time(1.25)).toBeLessThan(time(1));
  });

  it('carries a point on it along the lean', () => {
    const m = new FallingMast(def);
    m.start();
    for (let i = 0; i < 40; i++) m.update(0.05);
    const p = m.point(500, 10);
    m.update(0.05);
    const d = m.carry(p);
    const q = m.point(500, 10);
    expect(p.x + d.x).toBeCloseTo(q.x, 3);
    expect(p.y + d.y).toBeCloseTo(q.y, 3);
  });
});
