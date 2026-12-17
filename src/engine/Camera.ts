import { PHYSICS_CONSTANTS } from '../physics/constants';

/**
 * Vertical tracking camera (§8.2): smooth follow, aim look-ahead, a lower limit and screen shake.
 * `y` is the world Y shown at the player anchor line (~70% of the screen height).
 */
export class Camera {
  public x = PHYSICS_CONSTANTS.WORLD_WIDTH / 2;
  public y = 0;
  public shakeIntensity = 0;
  /** Largest world Y the camera may show at its anchor (keeps the floor from scrolling up). */
  public maxY = Number.POSITIVE_INFINITY;

  public follow(targetY: number, dt: number, aimLookAheadY = 0): void {
    const desiredY = Math.min(targetY + aimLookAheadY, this.maxY);
    const smoothFactor = 1 - Math.exp(-8 * dt);
    this.y += (desiredY - this.y) * smoothFactor;
  }

  public snapTo(targetY: number): void {
    this.y = Math.min(targetY, this.maxY);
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
