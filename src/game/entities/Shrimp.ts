import type { Vec2 } from '../../physics/types';

export const SHRIMP_RADIUS = 7;
/** In the sandbox eaten shrimps come back so sections can be retried. */
export const SHRIMP_RESPAWN_S = 6;

/**
 * Ink pickup (§6.2). Collected when it overlaps the player's pickup radius.
 */
export class Shrimp {
  public collected = false;
  private respawnTimer = 0;

  /**
   * @param respawnS seconds until an eaten shrimp comes back (sandbox); null keeps it eaten
   * until `reset()` (levels reset shrimps on a checkpoint restart).
   */
  constructor(
    public readonly position: Vec2,
    private readonly respawnS: number | null = SHRIMP_RESPAWN_S,
  ) {}

  public overlaps(center: Vec2, pickupRadius: number): boolean {
    if (this.collected) return false;
    const dx = center.x - this.position.x;
    const dy = center.y - this.position.y;
    const r = pickupRadius + SHRIMP_RADIUS;
    return dx * dx + dy * dy <= r * r;
  }

  public collect(): void {
    this.collected = true;
    this.respawnTimer = this.respawnS ?? Number.POSITIVE_INFINITY;
  }

  public reset(): void {
    this.collected = false;
    this.respawnTimer = 0;
  }

  public update(dt: number): void {
    if (!this.collected) return;
    this.respawnTimer -= dt;
    if (this.respawnTimer <= 0) this.collected = false;
  }
}
