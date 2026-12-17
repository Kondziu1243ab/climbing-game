import { Container, Graphics } from 'pixi.js';
import { PHYSICS_CONSTANTS } from '../physics/constants';
import type { Hero } from './Hero';

/**
 * Optional debug overlay visualizing the three concentric "Fair Arcade Hitboxes"
 * from `designs/physics-main-mechanics.md`, plus velocity and surface normal vectors.
 */
export class HeroHitboxDebug extends Container {
  private readonly circles = new Graphics();
  private readonly vectors = new Graphics();

  constructor() {
    super();
    this.eventMode = 'none';

    // Static concentric hitbox rings centered on (0, 0):
    // - Pickup radius (24 px): turquoise dashed/soft ring
    // - Physics radius (16 px): amber wall-collision ring
    // - Hurtbox radius (11 px): red damage ring
    this.circles
      .circle(0, 0, PHYSICS_CONSTANTS.PLAYER_PICKUP_R)
      .stroke({ width: 1.2, color: 0x3ae8ff, alpha: 0.65 })
      .circle(0, 0, PHYSICS_CONSTANTS.PLAYER_PHYSICS_R)
      .stroke({ width: 1.5, color: 0xfbbf24, alpha: 0.85 })
      .circle(0, 0, PHYSICS_CONSTANTS.PLAYER_HURTBOX_R)
      .fill({ color: 0xff3b5c, alpha: 0.14 })
      .stroke({ width: 1.5, color: 0xff4d6d, alpha: 0.9 });

    this.addChild(this.circles, this.vectors);
  }

  public sync(hero: Hero): void {
    this.position.set(hero.body.position.x, hero.body.position.y);
    this.vectors.clear();

    // Velocity vector
    const vx = hero.body.velocity.x * 0.08;
    const vy = hero.body.velocity.y * 0.08;
    if (Math.hypot(vx, vy) > 2) {
      this.vectors
        .moveTo(0, 0)
        .lineTo(vx, vy)
        .stroke({ width: 2, color: 0x38bdf8, alpha: 0.9 })
        .circle(vx, vy, 2.5)
        .fill({ color: 0x38bdf8 });
    }

    // Surface normal when attached
    if (hero.body.state === 'ATTACHED') {
      const nx = hero.body.surfaceNormal.x * 26;
      const ny = hero.body.surfaceNormal.y * 26;
      this.vectors
        .moveTo(0, 0)
        .lineTo(nx, ny)
        .stroke({ width: 2, color: 0x4ade80, alpha: 0.9 })
        .circle(nx, ny, 2.5)
        .fill({ color: 0x4ade80 });
    }
  }
}
