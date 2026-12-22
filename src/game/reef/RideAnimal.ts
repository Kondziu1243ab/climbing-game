import type { Collider, RectShape, Vec2 } from '../../physics/types';
import { Polyline } from './polyline';
import { REEF as R } from './reefConstants';

export interface RideDef {
  kind: 'turtle' | 'manta';
  /** Track of the middle of its back (where the hero sits). */
  points: Vec2[];
  /**
   * The turtle's meeting places, bottom first: the ledge at height `ledge` (its top) and the point
   * on the track (`at`) where the turtle waits for whoever stands there.
   */
  stops?: RideStop[];
}

export interface RideStop {
  ledge: number;
  at: Vec2;
}

export type RideState = 'waiting' | 'swimming' | 'fetching';

/**
 * An animal that carries the hero on its back (plan 13 §3.5). The turtle sets off when they climb on.
 * While they are off its back it comes to the meeting place of the ledge they stand on and waits
 * there; it holds still while they are in the water. The manta goes to and fro and waits for nobody. It does not
 * bump into rock.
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
  /** Seconds it lets the hero through (it has just thrown them off). */
  private slipS = 0;
  /** `def.stops` as distances along the track. */
  private readonly stops: { ledge: number; along: number }[];

  constructor(
    id: string,
    public readonly def: RideDef,
  ) {
    const size = def.kind === 'turtle' ? R.TURTLE : R.MANTA;
    this.track = new Polyline(def.points);
    this.stops = (def.stops ?? []).map((s) => ({ ledge: s.ledge, along: this.track.nearest(s.at) }));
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
    if (this.def.kind === 'manta') this.cruise(dt);
    else this.carry(dt, ridden, hero, standing);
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

  private carry(dt: number, ridden: boolean, hero: Vec2, standing: boolean): void {
    if (ridden) {
      this.forward = 1;
      this.state = 'swimming';
      this.along = Math.min(this.track.length, this.along + R.TURTLE.speed * dt);
      return;
    }
    const goal = this.meeting(hero, standing);
    const way = goal - this.along;
    if (Math.abs(way) < 0.5) {
      this.state = 'waiting';
      return;
    }
    this.forward = way > 0 ? 1 : -1;
    this.state = way > 0 ? 'swimming' : 'fetching';
    const step = (way > 0 ? R.TURTLE.speed : R.TURTLE_FETCH_SPEED) * dt;
    this.along += this.forward * Math.min(step, Math.abs(way));
  }

  /** Where the riderless turtle is bound. It stays put until it has carried somebody. */
  private meeting(hero: Vec2, standing: boolean): number {
    // In mid-water it holds still: no hopping over an urchin and down onto the shell again.
    if (!standing) return this.along;
    // The highest meeting place whose ledge is not above the hero.
    let at = 0;
    for (const s of this.stops) if (hero.y <= s.ledge + 8) at = s.along;
    return at;
  }

  private place(): void {
    const p = this.track.point(this.along);
    this.shape.x = p.x - this.shape.w / 2;
    this.shape.y = p.y;
  }
}
