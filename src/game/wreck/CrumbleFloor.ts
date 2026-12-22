import type { CapsuleShape, Collider, RectShape } from '../../physics/types';

/**
 * A rotten walkway or floor of the collapsing wreck (plan 09 §4.5): grippy, but it cracks under the
 * hero — after `holdS` of standing on it (or at once with a short fuse when a quake strikes near
 * it, `quake: true`) it gives way and falls; it is back after a restart.
 */
export interface CrumbleFloorDef {
  id?: string;
  shape: RectShape | CapsuleShape;
  /** Seconds the hero may hang on it before it breaks (default 0.8). */
  holdS?: number;
  /** A quake striking near it breaks it too (after `QUAKE_FUSE_S`). */
  quake?: boolean;
  /** Seconds after falling until a new plank is back (default: only after a restart). */
  backS?: number;
  /** A restart at a spawn at or above this Y finds it already fallen (a passage the hero has been through). */
  goneAbove?: number;
  /**
   * A floor that gives way behind the hero (plan 11 B): it falls once the hero has climbed above
   * this Y, never while they stand on it. Standing on it does nothing.
   */
  behindY?: number;
  /** Level 3: only the moray's bite breaks it (`bitten`), never the hero's weight. */
  bite?: boolean;
}

export type CrumbleState = 'whole' | 'cracking' | 'fallen';

/** Cracking after a quake: a short warning before it drops. */
export const QUAKE_FUSE_S = 0.45;
/** A floor behind the hero cracks this long before it drops. */
const BEHIND_FUSE_S = 0.7;
/** How long the falling pieces are shown dropping (views). */
const CRUMBLE_FALL_S = 0.9;

export class CrumbleFloor {
  public readonly collider: Collider;
  public state: CrumbleState = 'whole';
  /** 0..1 through the cracking. */
  public progress = 0;
  /** Seconds since it fell (views animate the pieces). */
  public fallenFor = 0;
  private fuse = 0;
  /** Length of the cracking in progress. */
  private total = 1;
  private readonly holdS: number;

  constructor(id: string, public readonly def: CrumbleFloorDef) {
    this.holdS = def.holdS ?? 0.8;
    this.collider = { id, shape: def.shape, surface: 'SAFE_STICKY', enabled: true };
  }

  /** The hero hangs on it this step; true when that starts to crack it. */
  public stand(): boolean {
    if (this.state !== 'whole' || this.def.behindY !== undefined || this.def.bite) return false;
    this.state = 'cracking';
    this.fuse = this.holdS;
    this.total = Math.max(this.holdS, QUAKE_FUSE_S);
    return true;
  }

  /** The moray's jaws struck it: it falls in `fuseS`. */
  public bitten(fuseS: number): boolean {
    if (this.state !== 'whole' || !this.def.bite) return false;
    this.state = 'cracking';
    this.fuse = fuseS;
    this.total = fuseS;
    return true;
  }

  /** A quake strikes near it. */
  public shake(): void {
    if (!this.def.quake || this.state === 'fallen') return;
    if (this.state === 'cracking') this.fuse = Math.min(this.fuse, QUAKE_FUSE_S);
    else {
      this.state = 'cracking';
      this.fuse = QUAKE_FUSE_S;
      this.total = Math.max(this.holdS, QUAKE_FUSE_S);
    }
  }

  /** The hero is at `y`: a floor left behind starts to give way (true on the step it does). */
  public leftBehind(y: number): boolean {
    if (this.def.behindY === undefined || this.state !== 'whole' || y >= this.def.behindY) return false;
    this.state = 'cracking';
    this.fuse = BEHIND_FUSE_S;
    this.total = BEHIND_FUSE_S;
    return true;
  }

  /** Advances; true on the step it gives way. */
  public update(dt: number): boolean {
    if (this.state === 'fallen') {
      this.fallenFor += dt;
      if (this.def.backS !== undefined && this.fallenFor >= this.def.backS) this.reset();
      return false;
    }
    if (this.state !== 'cracking') return false;
    this.fuse -= dt;
    this.progress = Math.min(1, 1 - this.fuse / this.total);
    if (this.fuse > 0) return false;
    this.state = 'fallen';
    this.collider.enabled = false;
    this.fallenFor = 0;
    return true;
  }

  /** Already fallen (a restart past it). */
  public collapse(): void {
    this.state = 'fallen';
    this.progress = 1;
    this.fallenFor = CRUMBLE_FALL_S + 1;
    this.fuse = 0;
    this.collider.enabled = false;
  }

  public reset(): void {
    this.state = 'whole';
    this.progress = 0;
    this.fallenFor = 0;
    this.fuse = 0;
    this.collider.enabled = true;
  }
}
