import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Collider, RectShape } from '../../physics/types';
import { CycleTimeline, type CycleTiming } from './CycleTimeline';
import { easeInOutSine, easeOutCubic } from './easing';
import { LAB_CONSTANTS as L } from './labConstants';

export interface SideClampDef {
  /** Top Y of the bolts. */
  y: number;
  height: number;
  /** Free gap left in the middle when closed (px). */
  gap: number;
  timing?: CycleTiming;
  offset?: number;
}

/**
 * Lock clamps of the ventilation shaft (`opis-przeciwnikow.md` §5.2): a pair of bolts that
 * periodically narrow the channel, always leaving a clear gap in the middle. Only the bolt faces
 * hurt (throwing the player up and inward); the bolt bodies never block the way.
 */
export class SideClamp {
  public readonly left: Collider;
  public readonly right: Collider;
  public readonly timeline: CycleTimeline;
  /** 0 = open, 1 = closed. */
  public closure = 0;
  /** Bolt length when fully closed. */
  public readonly boltLength: number;
  private readonly leftFace: RectShape;
  private readonly rightFace: RectShape;

  constructor(id: string, public readonly def: SideClampDef, speedMultiplier = 1) {
    this.boltLength = Math.max(0, (C.WORLD_WIDTH - def.gap) / 2);
    this.leftFace = { kind: 'rect', x: 0, y: def.y, w: L.CLAMP_FACE_W, h: def.height };
    this.rightFace = { kind: 'rect', x: C.WORLD_WIDTH - L.CLAMP_FACE_W, y: def.y, w: L.CLAMP_FACE_W, h: def.height };
    const common = { surface: 'HAZARD' as const, enabled: false, knockback: { kind: 'up-inward' as const }, tag: 'clamp' as const };
    this.left = { id: `${id}-left`, shape: this.leftFace, ...common };
    this.right = { id: `${id}-right`, shape: this.rightFace, ...common };
    const timing: CycleTiming = def.timing ?? L.CLAMP_TIMING;
    this.timeline = new CycleTimeline({ ...timing, offset: def.offset ?? timing.offset }, speedMultiplier);
    this.reset();
  }

  /** Current bolt length from each wall. */
  public get boltOut(): number {
    return this.closure * this.boltLength;
  }

  public update(dt: number): void {
    this.timeline.update(dt);
    this.applyGeometry();
  }

  public reset(): void {
    this.timeline.reset();
    this.applyGeometry();
  }

  private applyGeometry(): void {
    const tl = this.timeline;
    switch (tl.phase) {
      case 'rest':
      case 'telegraph':
        this.closure = 0;
        break;
      case 'active':
        this.closure = easeOutCubic(tl.phaseTime / L.CLAMP_CLOSE_S);
        break;
      case 'recover':
        this.closure = 1 - easeInOutSine(tl.progress);
        break;
    }
    const out = this.boltOut;
    this.leftFace.x = Math.max(0, out - L.CLAMP_FACE_W);
    this.rightFace.x = Math.min(C.WORLD_WIDTH - L.CLAMP_FACE_W, C.WORLD_WIDTH - out);
    const dangerous = this.closure > 0.1;
    this.left.enabled = dangerous;
    this.right.enabled = dangerous;
  }
}
