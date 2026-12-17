import { describe, expect, it } from 'vitest';
import { circleVsCapsule } from '../collision';
import { PHYSICS_CONSTANTS as C } from '../constants';
import { jetForce, PhysicsWorld } from '../PhysicsWorld';
import type { Collider, JetForceZone, PhysicsBody } from '../types';

function body(x: number, y: number, vx = 0, vy = 0): PhysicsBody {
  return {
    position: { x, y },
    velocity: { x: vx, y: vy },
    mass: 1,
    radius: C.PLAYER_PHYSICS_R,
    state: 'SWIMMING',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
    impulseMultiplier: 1,
    canAttach: false,
  };
}

const JET: JetForceZone = {
  kind: 'jet',
  id: 'jet',
  origin: { x: 200, y: 0 },
  axis: { x: 0, y: -1 },
  length: 400,
  halfWidth: 40,
  strength: 1500,
  centering: 6,
  enabled: true,
};

describe('capsule collision', () => {
  const capsule = { kind: 'capsule' as const, ax: 0, ay: 0, bx: 100, by: 0, r: 5 };
  it('hits the segment body and the rounded ends', () => {
    expect(circleVsCapsule(50, 15, 11, capsule)?.normal).toEqual({ x: 0, y: 1 });
    expect(circleVsCapsule(50, 17, 11, capsule)).toBeNull();
    expect(circleVsCapsule(-12, 0, 11, capsule)?.normal.x).toBeCloseTo(-1);
  });
});

describe('jet zone', () => {
  it('pushes along the axis inside the box only', () => {
    const f = jetForce(JET, { x: 200, y: -100 })!;
    expect(f.x).toBeCloseTo(0);
    expect(f.y).toBeCloseTo(-1500);
    expect(jetForce(JET, { x: 200, y: 10 })).toBeNull();
    expect(jetForce(JET, { x: 200, y: -401 })).toBeNull();
    expect(jetForce(JET, { x: 241, y: -100 })).toBeNull();
    expect(jetForce({ ...JET, enabled: false }, { x: 200, y: -100 })).toBeNull();
  });

  it('gently pulls toward the axis', () => {
    expect(jetForce(JET, { x: 230, y: -100 })!.x).toBeLessThan(0);
    expect(jetForce(JET, { x: 170, y: -100 })!.x).toBeGreaterThan(0);
  });

  it('lifts a falling player against gravity and a shot can leave it', () => {
    const world = new PhysicsWorld();
    world.addForceZone(JET);
    const b = body(210, -20, 0, 100);
    for (let i = 0; i < 30; i++) world.step(b, C.FIXED_DT);
    expect(b.velocity.y).toBeLessThan(-300);
    // A sideways shot overrides the stream: it exits the box quickly.
    b.velocity = { x: 900, y: 0 };
    for (let i = 0; i < 8; i++) world.step(b, C.FIXED_DT);
    expect(b.position.x).toBeGreaterThan(240);
  });
});

describe('bounce pad direction and cooldown', () => {
  it('launches along bounceDirection and reports one bounce per contact', () => {
    const world = new PhysicsWorld();
    const pad: Collider = {
      id: 'pad',
      shape: { kind: 'rect', x: 0, y: 0, w: 400, h: 20 },
      surface: 'BOUNCE_PAD',
      enabled: true,
      bounceSpeed: 900,
      bounceDirection: { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
    };
    world.addCollider(pad);
    const b = body(200, -20, 0, 300);
    let bounces = 0;
    for (let i = 0; i < 10; i++) bounces += world.step(b, C.FIXED_DT).contacts.filter((c) => c.collider === pad).length;
    expect(bounces).toBe(1);
    expect(b.velocity.x).toBeGreaterThan(400);
    expect(b.velocity.y).toBeLessThan(-400);
  });
});

describe('moving solids vs an attached body', () => {
  it('push it off the wall', () => {
    const world = new PhysicsWorld();
    const shaft: Collider = { id: 's', shape: { kind: 'rect', x: 0, y: -10, w: 30, h: 20 }, surface: 'NON_STICKY', enabled: true };
    world.addCollider(shaft);
    const b = body(46, 0);
    b.state = 'ATTACHED';
    expect(world.resolveAttachedOverlap(b)).toBeNull();
    (shaft.shape as { w: number }).w = 40;
    const contact = world.resolveAttachedOverlap(b);
    expect(contact?.collider).toBe(shaft);
    expect(b.state).toBe('SWIMMING');
    expect(b.position.x).toBeCloseTo(40 + C.PLAYER_PHYSICS_R);
    expect(b.velocity.x).toBeGreaterThan(0);
  });
});
