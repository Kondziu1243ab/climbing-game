import { describe, expect, it } from 'vitest';
import { RescueRide, type RescueDef } from '../RescueRide';

const def: RescueDef = { start: { x: 600, y: -100 }, hover: { x: 160, y: 20 }, rise: 1500, driftX: 230, approachS: 3, hopS: 1, rideS: 8 };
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
  it('does nothing until it begins, then comes in, takes the hero on its back and carries them up', () => {
    const ride = new RescueRide(def, R);
    expect(ride.active).toBe(false);
    expect(ride.update(1)).toBeNull();
    ride.begin({ x: 35, y: -50 });
    expect(ride.phase).toBe('approach');
    // On the way in the hero stays where they stand and the probe slows toward its stop.
    run(ride, 1.5);
    expect(ride.hero).toEqual({ x: 35, y: -50 });
    expect(ride.probe.x).toBeLessThan(def.start.x);
    expect(ride.probe.x).toBeGreaterThan(def.hover.x);
    expect(ride.lamp).toBe(1);
    // It arrives; the hero hops (an arc, above the straight line) and boards exactly once.
    run(ride, 1.6);
    expect(ride.phase).toBe('hop');
    run(ride, 0.5);
    expect(ride.hero.x).toBeGreaterThan(35);
    expect(ride.hero.y).toBeLessThan(Math.max(-50, ride.seat(ride.probe, 0).y) - 20);
    const boarded = run(ride, 0.6);
    expect(boarded).toEqual(['boarded']);
    expect(ride.phase).toBe('ride');
    // Sitting on its back, the back facing away from it (up while level, tilting with the nose).
    expect(ride.heroNormal.y).toBeLessThan(-0.7);
    // The ride: the hero stays on the seat all the way, and the whole thing climbs `rise` px.
    for (let i = 0; i < 8; i++) {
      run(ride, 1);
      const seat = ride.seat(ride.probe, ride.rot);
      expect(Math.hypot(ride.hero.x - seat.x, ride.hero.y - seat.y)).toBeLessThan(0.01);
    }
    expect(ride.rideU).toBe(1);
    expect(ride.probe.y).toBeLessThan(def.hover.y - def.rise * 0.99);
    expect(ride.totalS).toBe(12);
  });

  it('reset puts it back to its start; it can run again', () => {
    const ride = new RescueRide(def, R);
    ride.begin({ x: 30, y: 0 });
    run(ride, 5);
    ride.reset();
    expect(ride.active).toBe(false);
    expect(ride.probe).toEqual(def.start);
    ride.begin({ x: 30, y: 0 });
    expect(ride.phase).toBe('approach');
  });
});
