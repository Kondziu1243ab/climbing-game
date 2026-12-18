import type { CapsuleShape, Collider, Vec2 } from '../../physics/types';
import { CycleTimeline, type CycleTiming } from './CycleTimeline';
import { LAB_CONSTANTS as L } from './labConstants';

export type LiveWireShapeDef =
  /** Hangs straight down from `anchor`. */
  | { kind: 'hanging'; anchor: Vec2; length: number }
  /** Stretched between two points (horizontal or slanted "gate"). */
  | { kind: 'gate'; a: Vec2; b: Vec2 }
  /** Swings around `anchor`: angle = amplitude·sin(2πt/period) (0 = straight down). */
  | { kind: 'pendulum'; anchor: Vec2; length: number; amplitude: number; period: number };

export type LiveWireDef = LiveWireShapeDef & {
  timing?: CycleTiming;
  offset?: number;
};

/**
 * Damaged live cable (`opis-przeciwnikow.md` §3): completely safe at rest → charging (sparks,
 * running pulse) → discharge arc (HAZARD, electric knockback). A capsule collider.
 */
export class LiveWire {
  public readonly collider: Collider;
  public readonly shape: CapsuleShape;
  public readonly timeline: CycleTimeline;
  /** Pendulum angle (radians). */
  public angle = 0;
  private clock = 0;
  private readonly speed: number;

  constructor(id: string, public readonly def: LiveWireDef, speedMultiplier = 1) {
    this.speed = speedMultiplier > 0 ? speedMultiplier : 1;
    this.shape = { kind: 'capsule', ax: 0, ay: 0, bx: 0, by: 0, r: L.WIRE_RADIUS_ARC };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: false, tag: 'electric' };
    const timing: CycleTiming = def.timing ?? L.WIRE_TIMING;
    this.timeline = new CycleTimeline({ ...timing, offset: def.offset ?? timing.offset }, speedMultiplier);
    this.reset();
  }

  public get a(): Vec2 {
    return { x: this.shape.ax, y: this.shape.ay };
  }

  public get b(): Vec2 {
    return { x: this.shape.bx, y: this.shape.by };
  }

  public update(dt: number): void {
    // The pendulum swings faster on harder difficulties, like every timed hazard.
    this.clock += dt * this.speed;
    this.timeline.update(dt);
    this.applyGeometry();
  }

  public reset(): void {
    this.clock = 0;
    this.timeline.reset();
    this.applyGeometry();
  }

  private applyGeometry(): void {
    const def = this.def;
    switch (def.kind) {
      case 'hanging':
        this.setSegment(def.anchor.x, def.anchor.y, def.anchor.x, def.anchor.y + def.length);
        break;
      case 'gate':
        this.setSegment(def.a.x, def.a.y, def.b.x, def.b.y);
        break;
      case 'pendulum':
        this.angle = def.amplitude * Math.sin((2 * Math.PI * this.clock) / def.period);
        this.setSegment(
          def.anchor.x,
          def.anchor.y,
          def.anchor.x + Math.sin(this.angle) * def.length,
          def.anchor.y + Math.cos(this.angle) * def.length,
        );
        break;
    }
    this.collider.enabled = this.timeline.phase === 'active';
  }

  private setSegment(ax: number, ay: number, bx: number, by: number): void {
    this.shape.ax = ax;
    this.shape.ay = ay;
    this.shape.bx = bx;
    this.shape.by = by;
  }
}
