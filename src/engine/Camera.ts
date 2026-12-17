import { PHYSICS_CONSTANTS } from '../physics/constants';

/**
 * Vertical tracking camera with smooth follow, aim look-ahead, and screen shake.
 */
export class Camera {
  public x = PHYSICS_CONSTANTS.WORLD_WIDTH / 2;
  public y = 0;
  public zoom = 1;
  public shakeIntensity = 0;

  public follow(targetY: number, dt: number, aimLookAheadY = 0): void {
    const desiredY = targetY + aimLookAheadY;
    const smoothFactor = 1 - Math.exp(-8 * dt);
    this.y += (desiredY - this.y) * smoothFactor;
  }

  public addShake(intensity: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  public updateShake(dt: number): { offsetX: number; offsetY: number } {
    if (this.shakeIntensity <= 0.1) {
      this.shakeIntensity = 0;
      return { offsetX: 0, offsetY: 0 };
    }

    const angle = Math.random() * Math.PI * 2;
    const offset = {
      offsetX: Math.cos(angle) * this.shakeIntensity,
      offsetY: Math.sin(angle) * this.shakeIntensity,
    };
    this.shakeIntensity *= Math.exp(-14 * dt);
    return offset;
  }
}
