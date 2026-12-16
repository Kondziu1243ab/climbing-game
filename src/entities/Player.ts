import { PHYSICS_CONSTANTS } from '../physics/constants';
import type { PhysicsBody } from '../physics/types';

/**
 * Player entity ("Oktuś" / Obiekt #08) state model.
 */
export class Player {
  public hp: number = PHYSICS_CONSTANTS.PLAYER_MAX_HP;
  public ink: number = PHYSICS_CONSTANTS.INK_MAX;
  public invulnerabilityTimer = 0;

  public readonly body: PhysicsBody = {
    position: { x: PHYSICS_CONSTANTS.WORLD_WIDTH / 2, y: 0 },
    velocity: { x: 0, y: 0 },
    mass: 1,
    radius: PHYSICS_CONSTANTS.PLAYER_PHYSICS_R,
    state: 'ATTACHED',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
  };
}
