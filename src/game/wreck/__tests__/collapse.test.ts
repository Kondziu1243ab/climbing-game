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
  const def = { id: 'm', base: { x: 330, y: 0 }, length: 900, leanDeg: -17, yards: [{ at: 500, half: 60 }], leanS: 4 };

  it('stands until started, leans toward the wall, strikes it and stays there', () => {
    const m = new FallingMast(def);
    expect(m.update(1)).toBeNull();
    expect(m.tip.x).toBeCloseTo(330);
    m.start();
    let event: string | null = null;
    for (let t = 0; t < 4.05 && !event; t += 0.05) event = m.update(0.05);
    expect(event).toBe('strike');
    expect(m.state).toBe('down');
    expect(m.tip.x).toBeLessThan(330 - 250);
    const tip = { ...m.tip };
    for (let t = 0; t < 5; t += 0.05) expect(m.update(0.05)).toBeNull();
    expect(m.tip).toEqual(tip);
    expect(m.colliders.every((c) => c.enabled)).toBe(true);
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
