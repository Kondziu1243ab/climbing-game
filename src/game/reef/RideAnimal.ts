import type { Collider, RectShape, Vec2 } from '../../physics/types';
import { Polyline } from './polyline';
import { REEF as R } from './reefConstants';

export interface RideDef {
  kind: 'turtle' | 'manta';
  /** Track of the middle of its back (where the hero sits). */
  points: Vec2[];
  /**
   * The height (top of the ledge) the hero has to arrive at before the animal sets off; left out, it
   * swims from the start.
   */
  wakeAt?: number;
}

export type RideState = 'asleep' | 'swimming';

/**
 * An animal that carries the hero on its back (plan 13 §3.5): it goes up and down its track without
 * stopping, rider or no rider (an unridden turtle is quicker). It does not bump into rock.
 */
export class RideAnimal {
  public readonly collider: Collider;
  public readonly shape: RectShape;
  public readonly track: Polyline;
  /** Movement in the last step (carries the rider). */
  public readonly delta: Vec2 = { x: 0, y: 0 };
  public state: RideState = 'asleep';
  /** Way along the track (px). */
  public along = 0;
  private forward: 1 | -1 = 1;
  /** Seconds it lets the hero through (it has just thrown them off). */
  private slipS = 0;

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

  /** `standing`: the hero holds on to something that is not an animal. */
  public update(dt: number, ridden: boolean, hero: Vec2, standing = false): void {
    this.slipS = Math.max(0, this.slipS - dt);
    this.collider.enabled = this.slipS === 0;
    const before = this.back;
    const wakeAt = this.def.wakeAt;
    if (this.state === 'asleep' && (wakeAt === undefined || ridden || (standing && hero.y <= wakeAt + 8))) this.state = 'swimming';
    if (this.state === 'swimming') this.cruise(dt, this.speed(ridden));
    this.place();
    this.delta.x = this.shape.x + this.shape.w / 2 - before.x;
    this.delta.y = this.shape.y - before.y;
  }

  /** The rider was hit: nothing to land on for `seconds`. */
  public throwOff(seconds: number): void {
    this.slipS = seconds;
    this.collider.enabled = false;
  }

  public reset(): void {
    this.slipS = 0;
    this.collider.enabled = true;
    this.along = 0;
    this.forward = 1;
    this.state = this.def.wakeAt === undefined ? 'swimming' : 'asleep';
    this.delta.x = 0;
    this.delta.y = 0;
    this.place();
  }

  private speed(ridden: boolean): number {
    if (this.def.kind === 'manta') return R.MANTA.speed;
    return ridden ? R.TURTLE.speed : R.TURTLE_FREE_SPEED;
  }

  private cruise(dt: number, speed: number): void {
    this.along += this.forward * speed * dt;
    if (this.along >= this.track.length) this.forward = -1;
    else if (this.along <= 0) this.forward = 1;
    this.along = Math.min(this.track.length, Math.max(0, this.along));
  }

  private place(): void {
    const p = this.track.point(this.along);
    this.shape.x = p.x - this.shape.w / 2;
    this.shape.y = p.y;
  }
}
