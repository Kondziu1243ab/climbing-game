import type { DirectionalForceZone, RectShape, Vec2 } from '../../physics/types';
import { REEF as R } from './reefConstants';

export interface BubbleZoneDef {
  id?: string;
  rect: RectShape;
  /** Not there at first (the arena's comes with its last phase). */
  off?: boolean;
}

/** Water full of bubbles (plan 13 §3.7): gravity pulls up in it. One rule everywhere: bubbles = up. */
export class BubbleZone {
  public readonly force: DirectionalForceZone;
  public on: boolean;
  /** The bubbles already rise but do not carry yet (0 = none, else 0..1 through the warning). */
  public warning = 0;

  constructor(
    id: string,
    public readonly def: BubbleZoneDef,
  ) {
    this.on = !def.off;
    this.force = { kind: 'directional', id, force: { x: 0, y: R.BUBBLE_FORCE }, contains: (p) => this.on && this.covers(p) };
  }

  public covers(p: Vec2): boolean {
    const r = this.def.rect;
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  public reset(): void {
    this.on = !this.def.off;
    this.warning = 0;
  }
}
