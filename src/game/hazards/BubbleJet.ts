import type { JetForceZone, Vec2 } from '../../physics/types';
import { CycleTimeline, type CycleTiming } from './CycleTimeline';
import { LAB_CONSTANTS as L } from './labConstants';

export interface BubbleJetDef {
  /** Centre of the nozzle outlet. */
  origin: Vec2;
  /** Stream direction (unit vector); defaults to straight up. */
  axis?: Vec2;
  length: number;
  halfWidth?: number;
  strength?: number;
  /** Pull toward the stream axis (1/s²); default: the lab's value. */
  centering?: number;
  /** Pulsed jet: `true` for the standard rhythm or a custom timing. Omit for a continuous jet. */
  pulse?: boolean | CycleTiming;
  /** Start offset of a pulsed jet (s). */
  offset?: number;
}

/**
 * Bubble jet (`opis-przeciwnikow.md` §4): a force zone that pushes along its axis and gently
 * centres the player. Never deals damage; a slingshot shot always overrides it.
 * Pulsed jets telegraph each burst before switching on.
 */
export class BubbleJet {
  public readonly zone: JetForceZone;
  public readonly timeline: CycleTimeline | null;

  constructor(id: string, public readonly def: BubbleJetDef, speedMultiplier = 1) {
    const axis = def.axis ?? { x: 0, y: -1 };
    const len = Math.hypot(axis.x, axis.y) || 1;
    this.zone = {
      kind: 'jet',
      id,
      origin: { ...def.origin },
      axis: { x: axis.x / len, y: axis.y / len },
      length: def.length,
      halfWidth: def.halfWidth ?? L.JET_HALF_WIDTH,
      strength: def.strength ?? L.JET_STRENGTH,
      centering: def.centering ?? L.JET_CENTERING,
      enabled: true,
    };
    if (def.pulse) {
      const timing: CycleTiming = def.pulse === true ? L.JET_PULSE : def.pulse;
      this.timeline = new CycleTimeline({ ...timing, offset: def.offset ?? timing.offset }, speedMultiplier);
    } else {
      this.timeline = null;
    }
    this.sync();
  }

  public get pulsed(): boolean {
    return this.timeline !== null;
  }

  public update(dt: number): void {
    this.timeline?.update(dt);
    this.sync();
  }

  public reset(): void {
    this.timeline?.reset();
    this.sync();
  }

  private sync(): void {
    this.zone.enabled = this.timeline ? this.timeline.phase === 'active' : true;
  }
}
