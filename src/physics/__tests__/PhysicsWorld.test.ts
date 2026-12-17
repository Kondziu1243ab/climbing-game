import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../constants';
import { PhysicsWorld } from '../PhysicsWorld';
import type { Collider, PhysicsBody, SurfaceType } from '../types';

function makeBody(x: number, y: number, vx = 0, vy = 0): PhysicsBody {
  return {
    position: { x, y },
    velocity: { x: vx, y: vy },
    mass: 1,
    radius: C.PLAYER_PHYSICS_R,
    state: 'SWIMMING',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
    impulseMultiplier: 1,
    canAttach: true,
  };
}

function floor(surface: SurfaceType, y = 0, h = 20): Collider {
  return { id: 'floor', shape: { kind: 'rect', x: -100, y, w: 650, h }, surface, enabled: true };
}

function run(world: PhysicsWorld, body: PhysicsBody, seconds: number) {
  const results = [];
  for (let t = 0; t < seconds; t += C.FIXED_DT) results.push(world.step(body, C.FIXED_DT));
  return results;
}

describe('PhysicsWorld', () => {
  it('falls under water gravity toward a terminal speed', () => {
    const world = new PhysicsWorld();
    const body = makeBody(0, 0);
    run(world, body, 5);
    expect(body.velocity.y).toBeGreaterThan(0);
    expect(body.velocity.y).toBeLessThanOrEqual(C.GRAVITY_WATER / C.DRAG_Y + 1);
  });

  it('attaches to SAFE_STICKY surfaces', () => {
    const world = new PhysicsWorld();
    world.addCollider(floor('SAFE_STICKY'));
    const body = makeBody(100, -100, 0, 300);
    const results = run(world, body, 1);
    expect(body.state).toBe('ATTACHED');
    expect(results.some((r) => r.attached)).toBe(true);
    expect(body.surfaceNormal).toEqual({ x: 0, y: -1 });
    expect(body.position.y).toBeCloseTo(-C.PLAYER_PHYSICS_R);
  });

  it('does not attach during cooldown (slides instead)', () => {
    const world = new PhysicsWorld();
    world.addCollider(floor('SAFE_STICKY'));
    const body = makeBody(100, -100, 0, 300);
    body.canAttach = false;
    run(world, body, 1);
    expect(body.state).toBe('SWIMMING');
    expect(body.position.y).toBeLessThanOrEqual(-C.PLAYER_PHYSICS_R + 0.01);
  });

  it('bounces off NON_STICKY with restitution', () => {
    const world = new PhysicsWorld();
    world.addCollider(floor('NON_STICKY'));
    const body = makeBody(100, -C.PLAYER_PHYSICS_R - 1, 0, 600);
    world.step(body, C.FIXED_DT);
    world.step(body, C.FIXED_DT);
    expect(body.velocity.y).toBeLessThan(0);
    expect(-body.velocity.y).toBeLessThan(600 * C.NON_STICKY_RESTITUTION + 20);
  });

  it('BOUNCE_PAD launches along its normal', () => {
    const world = new PhysicsWorld();
    world.addCollider({ ...floor('BOUNCE_PAD'), bounceSpeed: 800 });
    const body = makeBody(100, -C.PLAYER_PHYSICS_R - 1, 50, 300);
    world.step(body, C.FIXED_DT);
    world.step(body, C.FIXED_DT);
    expect(body.velocity.y).toBeLessThan(-700);
  });

  it('never tunnels through a 4 px wall at max speed', () => {
    const world = new PhysicsWorld();
    world.addCollider({ id: 'thin', shape: { kind: 'rect', x: -100, y: -300, w: 650, h: 4 }, surface: 'NON_STICKY', enabled: true });
    const body = makeBody(200, 0, 0, -C.MAX_SPEED);
    run(world, body, 1);
    expect(body.position.y).toBeGreaterThan(-296);
  });

  it('ignores HAZARD as a solid but reports overlap', () => {
    const world = new PhysicsWorld();
    world.addCollider(floor('HAZARD'));
    const body = makeBody(100, -100, 0, 300);
    run(world, body, 1);
    expect(body.position.y).toBeGreaterThan(0);
    expect(world.findHazardOverlap({ x: 100, y: 10 }, C.PLAYER_HURTBOX_R)).not.toBeNull();
  });

  it('applies directional force zones', () => {
    const world = new PhysicsWorld();
    world.addForceZone({ kind: 'directional', id: 'up', force: { x: 0, y: -1000 }, contains: () => true });
    const body = makeBody(0, 0);
    run(world, body, 1);
    expect(body.velocity.y).toBeLessThan(0);
  });

  it('trajectory prediction matches the real simulation', () => {
    const world = new PhysicsWorld();
    const start = { x: 200, y: 0 };
    const v = { x: 300, y: -800 };
    const dots = world.predict(start, v, C.PLAYER_PHYSICS_R, 0.45, 9);
    const body = makeBody(start.x, start.y, v.x, v.y);
    const steps = Math.round(0.45 / C.FIXED_DT);
    for (let i = 0; i < steps; i++) world.step(body, C.FIXED_DT);
    expect(dots).toHaveLength(9);
    const last = dots[dots.length - 1];
    expect(last.x).toBeCloseTo(body.position.x, 6);
    expect(last.y).toBeCloseTo(body.position.y, 6);
  });

  it('trajectory prediction stops at the first wall', () => {
    const world = new PhysicsWorld();
    world.addCollider({ id: 'ceil', shape: { kind: 'rect', x: -100, y: -100, w: 650, h: 20 }, surface: 'SAFE_STICKY', enabled: true });
    const dots = world.predict({ x: 200, y: 0 }, { x: 0, y: -900 }, C.PLAYER_PHYSICS_R, 0.45, 9);
    expect(dots.length).toBeLessThan(9);
    expect(dots[dots.length - 1].y).toBeGreaterThan(-80 - C.PLAYER_PHYSICS_R);
  });
});
