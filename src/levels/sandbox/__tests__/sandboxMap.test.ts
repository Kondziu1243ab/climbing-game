import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { PhysicsWorld } from '../../../physics/PhysicsWorld';
import type { PhysicsBody } from '../../../physics/types';
import { staticWorldFor, validateLevel } from '../../../game/level/levelValidation';
import { SANDBOX_MAP } from '../sandboxMap';

function worldFromMap(): PhysicsWorld {
  return staticWorldFor(SANDBOX_MAP);
}

describe('sandbox map', () => {
  it('passes the structural level checks (spawns, checkpoints, depth, sections)', () => {
    expect(validateLevel(SANDBOX_MAP)).toEqual([]);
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
