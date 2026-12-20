import { describe, expect, it } from 'vitest';
import { PROBE_HALF_HEIGHT, PROBE_HALF_LENGTH, RescueRide, type RescueDef } from '../RescueRide';

const def: RescueDef = { start: { x: 600, y: -100 }, hover: { x: 160, y: 20 }, rise: 1500, driftX: 230, approachS: 3, rideS: 8 };
const R = 16;
const run = (ride: RescueRide, s: number, dt = 1 / 60) => {
  const events: string[] = [];
  for (let t = 0; t < s - 1e-9; t += dt) {
    const e = ride.update(dt);
    if (e) events.push(e);
  }
  return events;
};

describe('RescueRide', () => {
  it('does nothing until it arrives, then glides in, stops beside the mast and waits as a landing place', () => {
    const ride = new RescueRide(def, R);
    expect(ride.active).toBe(false);
    expect(ride.update(1)).toBeNull();
    expect(ride.collider.enabled).toBe(false);
    ride.arrive();
    expect(ride.phase).toBe('approach');
    // On the way in it slows toward its stop and cannot be landed on yet.
    run(ride, 1.5);
    expect(ride.probe.x).toBeLessThan(def.start.x);
    expect(ride.probe.x).toBeGreaterThan(def.hover.x);
    expect(ride.collider.enabled).toBe(false);
    expect(ride.lamp).toBe(1);
    // It stops: 'ready' once, and from then on its back is a solid right where it hovers.
    expect(run(ride, 1.6)).toEqual(['ready']);
    expect(ride.phase).toBe('wait');
    expect(ride.probe).toEqual(def.hover);
    expect(ride.collider.enabled).toBe(true);
    const shape = ride.collider.shape as { x: number; y: number; w: number; h: number };
    expect(shape.x).toBeCloseTo(def.hover.x - PROBE_HALF_LENGTH);
    expect(shape.y).toBeCloseTo(def.hover.y - PROBE_HALF_HEIGHT);
    expect(shape.w).toBe(PROBE_HALF_LENGTH * 2);
    // It keeps waiting (and does not move) as long as nobody lands.
    run(ride, 5);
    expect(ride.phase).toBe('wait');
    expect(ride.probe).toEqual(def.hover);
  });

  it('boards the hero where they landed, blends them to the seat and carries them up', () => {
    const ride = new RescueRide(def, R);
    ride.board({ x: 1, y: 2 });
    expect(ride.phase).toBe('idle');
    ride.arrive();
    run(ride, 3.2);
    const landed = { x: def.hover.x + 30, y: def.hover.y - PROBE_HALF_HEIGHT - R };
    ride.board(landed);
    expect(ride.phase).toBe('ride');
    expect(ride.aboard).toBe(true);
    expect(ride.collider.enabled).toBe(false);
    // The first step is where they landed; they slide onto the seat within a moment and stay on it.
    run(ride, 1 / 60);
    expect(Math.hypot(ride.hero.x - landed.x, ride.hero.y - landed.y)).toBeLessThan(6);
    run(ride, 1.2);
    for (let i = 0; i < 6; i++) {
      run(ride, 1);
      const seat = ride.seat(ride.probe, ride.rot);
      expect(Math.hypot(ride.hero.x - seat.x, ride.hero.y - seat.y)).toBeLessThan(0.01);
    }
    // The back faces away from the probe (up while level, tilting with the nose); it climbs `rise` px.
    expect(ride.heroNormal.y).toBeLessThan(-0.6);
    run(ride, 1);
    expect(ride.rideU).toBe(1);
    expect(ride.probe.y).toBeLessThan(def.hover.y - def.rise * 0.99);
  });

  it('reset puts it back to its start; it can run again', () => {
    const ride = new RescueRide(def, R);
    ride.arrive();
    run(ride, 5);
    ride.reset();
    expect(ride.active).toBe(false);
    expect(ride.probe).toEqual(def.start);
    expect(ride.collider.enabled).toBe(false);
    ride.arrive();
    expect(ride.phase).toBe('approach');
  });
});
