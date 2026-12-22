import type { Collider, RectShape, Vec2 } from '../../physics/types';
import { Polyline } from './polyline';
import { REEF as R } from './reefConstants';

export interface RideDef {
  kind: 'turtle' | 'manta';
  /** Track of the middle of its back (where the hero sits). */
  points: Vec2[];
}

export type RideState = 'waiting' | 'swimming' | 'fetching';

/**
 * An animal that carries the hero on its back (plan 13 §3.5). The turtle sets off when they climb on
 * and swims on under a short hop, then stops; after a while it swims back along its track to where they are. The
 * manta goes to and fro and waits for nobody. It does not bump into rock.
 */
export class RideAnimal {
  public readonly collider: Collider;
  public readonly shape: RectShape;
  public readonly track: Polyline;
  /** Movement in the last step (carries the rider). */
  public readonly delta: Vec2 = { x: 0, y: 0 };
  public state: RideState = 'waiting';
  /** Way along the track (px). */
  public along = 0;
  private forward: 1 | -1 = 1;
  private alone = 0;

  constructor(
    id: string,
    public readonly def: RideDef,
  ) {
    const size = def.kind === 'turtle' ? R.TURTLE : R.MANTA;
    this.track = new Polyline(def.points);
    this.shape = { kind: 'rect', x: 0, y: 0, w: size.w, h: size.h };
    this.collider = { id, shape: this.shape, surface: 'SAFE_STICKY', enabled: true };
    this.reset();
  }

  /** Middle of its back. */
  public get back(): Vec2 {
    return { x: this.shape.x + this.shape.w / 2, y: this.shape.y };
  }

  /** Which way it looks. */
  public get facing(): 1 | -1 {
    const s = Math.min(this.track.length - 1, this.along);
    const dx = (this.track.point(s + 1).x - this.track.point(s).x) * this.forward;
    return dx < -0.1 ? -1 : 1;
  }

  public update(dt: number, ridden: boolean, hero: Vec2): void {
    const before = this.back;
    if (this.def.kind === 'manta') this.cruise(dt);
    else this.carry(dt, ridden, hero);
    this.place();
    this.delta.x = this.shape.x + this.shape.w / 2 - before.x;
    this.delta.y = this.shape.y - before.y;
  }

  public reset(): void {
    this.along = 0;
    this.forward = 1;
    this.alone = 0;
    this.state = this.def.kind === 'manta' ? 'swimming' : 'waiting';
    this.delta.x = 0;
    this.delta.y = 0;
    this.place();
  }

  private cruise(dt: number): void {
    this.along += this.forward * R.MANTA.speed * dt;
    if (this.along >= this.track.length) this.forward = -1;
    else if (this.along <= 0) this.forward = 1;
    this.along = Math.min(this.track.length, Math.max(0, this.along));
  }

  private carry(dt: number, ridden: boolean, hero: Vec2): void {
    if (ridden) {
      this.alone = 0;
      this.forward = 1;
      this.state = 'swimming';
      this.along = Math.min(this.track.length, this.along + R.TURTLE.speed * dt);
      return;
    }
    this.alone += dt;
    if (this.state === 'swimming' && this.alone < R.TURTLE_GLIDE_S) {
      this.along = Math.min(this.track.length, this.along + R.TURTLE.speed * dt);
      return;
    }
    this.state = 'waiting';
    if (this.alone < R.TURTLE_GLIDE_S + R.TURTLE_WAIT_S) return;
    const goal = this.track.nearest({ x: hero.x, y: hero.y + 40 });
    const step = R.TURTLE_FETCH_SPEED * dt;
    if (Math.abs(goal - this.along) <= Math.max(step, 30)) return;
    this.state = 'fetching';
    this.forward = goal > this.along ? 1 : -1;
    this.along += this.forward * step;
  }

  private place(): void {
    const p = this.track.point(this.along);
    this.shape.x = p.x - this.shape.w / 2;
    this.shape.y = p.y;
  }
}
