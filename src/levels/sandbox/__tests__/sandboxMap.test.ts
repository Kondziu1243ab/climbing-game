import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { PhysicsWorld } from '../../../physics/PhysicsWorld';
import type { PhysicsBody } from '../../../physics/types';
import { SANDBOX_MAP } from '../sandboxMap';

function worldFromMap(): PhysicsWorld {
  const world = new PhysicsWorld();
  SANDBOX_MAP.solids.forEach((s, i) =>
    world.addCollider({ id: `s${i}`, shape: s.shape, surface: s.surface, enabled: true, bounceSpeed: s.bounceSpeed }),
  );
  return world;
}

describe('sandbox map', () => {
  it.each(SANDBOX_MAP.sections.map((s) => [s.id, s] as const))('spawn of "%s" rests on a sticky surface, away from hazards', (_id, section) => {
    const world = worldFromMap();
    const body: PhysicsBody = {
      position: { x: section.spawn.x, y: section.spawn.y - 2 },
      velocity: { x: 0, y: 0 },
      mass: 1,
      radius: C.PLAYER_PHYSICS_R,
      state: 'SWIMMING',
      surfaceNormal: { x: 0, y: -1 },
      speedMultiplier: 1,
      impulseMultiplier: 1,
      canAttach: true,
    };
    for (let i = 0; i < 30 && body.state !== 'ATTACHED'; i++) world.step(body, C.FIXED_DT);
    expect(body.state).toBe('ATTACHED');
    expect(Math.abs(body.position.y - section.spawn.y)).toBeLessThan(1);
    expect(world.findHazardOverlap(section.spawn, C.PLAYER_PICKUP_R)).toBeNull();
    expect(section.spawn.y).toBeLessThanOrEqual(section.bottom);
    expect(section.spawn.y).toBeGreaterThan(section.top);
  });
});

describe('sandbox tunnelling section', () => {
  it('the max-speed pad fires the player into the 4 px glass without passing through', () => {
    const world = worldFromMap();
    const body: PhysicsBody = {
      position: { x: 120, y: -6340 },
      velocity: { x: 0, y: 200 },
      mass: 1,
      radius: C.PLAYER_PHYSICS_R,
      state: 'SWIMMING',
      surfaceNormal: { x: 0, y: -1 },
      speedMultiplier: 1,
      impulseMultiplier: 1,
      canAttach: false,
    };
    let minY = body.position.y;
    let maxUpSpeed = 0;
    for (let i = 0; i < 90; i++) {
      world.step(body, C.FIXED_DT);
      minY = Math.min(minY, body.position.y);
      maxUpSpeed = Math.max(maxUpSpeed, -body.velocity.y);
    }
    expect(maxUpSpeed).toBeGreaterThan(1200);
    // Glass bottom edge is at y = -6696; the body centre must stay below it.
    expect(minY).toBeGreaterThanOrEqual(-6696 + C.PLAYER_PHYSICS_R - 0.01);
  });
});
