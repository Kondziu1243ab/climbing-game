import type { CircleShape, Collider, Vec2 } from '../../physics/types';
import { REEF as R } from './reefConstants';

export interface PufferDef {
  x: number;
  y: number;
  /** Corks a passage: starts puffed up and shrinks only when no ink flashes near it for a while. */
  cork?: boolean;
}

export type PufferState = 'calm' | 'inflating' | 'inflated' | 'warning' | 'deflating';

/**
 * A pufferfish (plan 13 §3.3): the hero or an ink flash nearby startles it into a springy ball that
 * throws the hero off and refills their ink. It never hurts. Calm, it is too small to touch.
 */
export class Pufferfish {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  public state: PufferState = 'calm';
  /** 0..1 through the state (0 while calm). */
  public progress = 0;
  private left = 0;

  constructor(
    id: string,
    public readonly def: PufferDef,
    private readonly holdS: number,
  ) {
    this.shape = { kind: 'circle', x: def.x, y: def.y, r: R.PUFF_CALM_R };
    this.collider = { id, shape: this.shape, surface: 'BOUNCE_PAD', enabled: false, bounceSpeed: R.PUFF_SPEED };
    this.reset();
  }

  /** Returns true on the step it starts to puff up. */
  public update(dt: number, hero: Vec2, flashes: readonly { x: number; y: number; age: number }[]): boolean {
    const far = (p: Vec2) => Math.hypot(p.x - this.def.x, p.y - this.def.y);
    // Only a flash of this very moment startles it, not its long afterglow.
    const flashed = flashes.some((f) => f.age <= 0.1 && far(f) <= R.PUFF_FLASH_R);
    this.left -= dt;
    const total = this.lengthOf(this.state);
    this.progress = total > 0 ? Math.min(1, 1 - Math.max(0, this.left) / total) : 0;
    let puffs = false;
    switch (this.state) {
      case 'calm':
        if (this.def.cork ? this.left <= 0 : flashed || far(hero) <= R.PUFF_HERO_R) {
          this.enter('inflating');
          puffs = true;
        }
        break;
      case 'inflating':
        if (this.left <= 0) this.enter('inflated');
        break;
      case 'inflated':
      case 'warning':
        if (flashed) this.enter('inflated');
        else if (this.left <= 0) this.enter(this.state === 'inflated' ? 'warning' : 'deflating');
        break;
      case 'deflating':
        if (this.left <= 0) this.enter('calm');
        break;
    }
    this.size();
    return puffs;
  }

  public reset(): void {
    this.enter(this.def.cork ? 'inflated' : 'calm');
    this.size();
  }

  private enter(state: PufferState): void {
    this.state = state;
    this.left = this.lengthOf(state);
    this.progress = 0;
  }

  private lengthOf(state: PufferState): number {
    switch (state) {
      case 'calm':
        return this.def.cork ? R.CORK_OPEN_S : 0;
      case 'inflating':
        return R.PUFF_GROW_S;
      case 'inflated':
        return this.def.cork ? R.CORK_HOLD_S : this.holdS;
      case 'warning':
        return R.PUFF_WARN_S;
      case 'deflating':
        return R.PUFF_SHRINK_S;
    }
  }

  private size(): void {
    const grown = this.state === 'inflating' ? this.progress : this.state === 'deflating' ? 1 - this.progress : this.state === 'calm' ? 0 : 1;
    this.shape.r = R.PUFF_CALM_R + (R.PUFF_R - R.PUFF_CALM_R) * grown;
    // Shrinking it no longer bounces, so it never kicks the hero at the last moment.
    this.collider.enabled = this.state !== 'calm' && this.state !== 'deflating';
  }
}
