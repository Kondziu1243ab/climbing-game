import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * Giant isopod, a scavenger of the wreck (plan 08, Section 1): crawls back and forth along a wall,
 * floor or ceiling between `a` and `b` (its centre line, already off the surface). Touching it
 * hurts from the front and the sides. Landing on its back stuns it (plan 09 §2): it curls into a
 * harmless, slick ball (`NON_STICKY`) for a moment and the hero bounces off; before it unrolls it
 * twitches. A second hit while it is curled kicks it into a roll: it falls with gravity and dies
 * as soon as it runs into something. It is afraid of light: an ink flash near it makes it turn and hurry away.
 */
export interface IsopodDef {
  a: Vec2;
  b: Vec2;
  /** Crawl speed (px/s). */
  speed?: number;
  /** Start position along the path, 0..1 of a full back-and-forth cycle. */
  phase?: number;
  /** Direction away from the surface it clings to (legs point the other way); default up. */
  up?: Vec2;
  /** Appears only from this difficulty up (0 = easy, 1 = normal, 2 = hard); default: on every difficulty. */
  minDifficulty?: 0 | 1 | 2;
}

/** `rolling`: kicked while curled — a slick ball that falls with gravity; `dead`: it hit something and is gone. */
export type IsopodState = 'crawl' | 'curled' | 'waking' | 'rolling' | 'dead';

export class Isopod {
  public readonly collider: Collider;
  public readonly shape: CircleShape;
  public state: IsopodState = 'crawl';
  /** Seconds of curl left (including the waking twitch). */
  public curlLeft = 0;
  /** Heading along the path: +1 toward `b`, -1 toward `a`. */
  public heading = 1;
  private readonly length: number;
  private readonly speed: number;
  /** Seconds of hurrying away from a flash left. */
  public fleeLeft = 0;
  /** Distance travelled along the back-and-forth loop (0..2·length). */
  private s = 0;

  constructor(id: string, public readonly def: IsopodDef, speedMultiplier = 1) {
    this.length = Math.max(1, Math.hypot(def.b.x - def.a.x, def.b.y - def.a.y));
    this.speed = (def.speed ?? T.ISOPOD_SPEED) * speedMultiplier;
    this.shape = { kind: 'circle', x: def.a.x, y: def.a.y, r: T.ISOPOD_R };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: true, tag: 'generic' };
    this.reset();
  }

  public get position(): Vec2 {
    return { x: this.shape.x, y: this.shape.y };
  }

  public get up(): Vec2 {
    return this.def.up ?? { x: 0, y: -1 };
  }

  /** 0..1 progress through the waking twitch (0 while crawling or fully curled). */
  public get wakeProgress(): number {
    return this.state === 'waking' ? 1 - this.curlLeft / T.ISOPOD_WAKE_S : 0;
  }

  /** An ink flash at `from`: turns away from the light and hurries; true when it was crawling. */
  public repel(from: Vec2): boolean {
    if (this.state !== 'crawl') return false;
    const len = this.length;
    const tx = ((this.def.b.x - this.def.a.x) / len) * this.heading;
    const ty = ((this.def.b.y - this.def.a.y) / len) * this.heading;
    // Heading toward the light: the same spot on the way back (s → 2L − s) turns it round.
    if (tx * (from.x - this.shape.x) + ty * (from.y - this.shape.y) > 0) {
      this.s = 2 * len - this.s;
      this.sync();
    }
    this.fleeLeft = T.ISOPOD_FLEE_S;
    return true;
  }

  /** Landing on its back: curls up (stunned); true when it was crawling. */
  public stomp(): boolean {
    return this.state === 'crawl' && this.scare();
  }

  /** Curls up; returns true when it was crawling. */
  public scare(): boolean {
    if (this.state === 'rolling' || this.state === 'dead') return false;
    const was = this.state === 'crawl';
    this.curlLeft = T.ISOPOD_CURL_S;
    this.setState('curled');
    return was;
  }

  /** Seconds a rolling ball is still pushed sideways before gravity takes it (it has not fallen yet). */
  public rollGrace = 0;
  /** Velocity of a rolling ball (px/s). */
  public readonly velocity: Vec2 = { x: 0, y: 0 };

  /** A hit on a curled ball: it rolls off with `v` (along its surface); true when it was curled. */
  public kick(v: Vec2): boolean {
    if (this.state !== 'curled' && this.state !== 'waking') return false;
    this.velocity.x = v.x;
    this.velocity.y = v.y;
    this.rollGrace = T.ISOPOD_ROLL_GRACE_S;
    this.setState('rolling');
    return true;
  }

  /** Gravity on a rolling ball (after the grace period); moves it. */
  public roll(dt: number, gravity: Vec2): void {
    if (this.state !== 'rolling') return;
    if (this.rollGrace > 0) this.rollGrace -= dt;
    else {
      this.velocity.x += gravity.x * dt;
      this.velocity.y += gravity.y * dt;
      const speed = Math.hypot(this.velocity.x, this.velocity.y);
      if (speed > T.ISOPOD_ROLL_MAX) {
        this.velocity.x *= T.ISOPOD_ROLL_MAX / speed;
        this.velocity.y *= T.ISOPOD_ROLL_MAX / speed;
      }
    }
    this.shape.x += this.velocity.x * dt;
    this.shape.y += this.velocity.y * dt;
  }

  /** The rolling ball ran into something: gone. */
  public die(): void {
    this.setState('dead');
  }

  public update(dt: number): void {
    if (this.state === 'rolling' || this.state === 'dead') return;
    if (this.state !== 'crawl') {
      this.curlLeft = Math.max(0, this.curlLeft - dt);
      if (this.curlLeft <= 0) this.setState('crawl');
      else if (this.curlLeft <= T.ISOPOD_WAKE_S) this.setState('waking');
      return;
    }
    const fast = this.fleeLeft > 0 ? T.ISOPOD_FLEE_MULT : 1;
    this.fleeLeft = Math.max(0, this.fleeLeft - dt);
    this.s = (this.s + this.speed * fast * dt) % (2 * this.length);
    this.sync();
  }

  public reset(): void {
    this.s = ((this.def.phase ?? 0) % 1) * 2 * this.length;
    this.curlLeft = 0;
    this.fleeLeft = 0;
    this.rollGrace = 0;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.setState('crawl');
    this.sync();
  }

  private setState(state: IsopodState): void {
    this.state = state;
    const curled = state !== 'crawl';
    this.collider.surface = curled ? 'NON_STICKY' : 'HAZARD';
    this.collider.enabled = state !== 'dead';
    this.shape.r = curled ? T.ISOPOD_CURLED_R : T.ISOPOD_R;
  }

  private sync(): void {
    const along = this.s <= this.length ? this.s : 2 * this.length - this.s;
    this.heading = this.s <= this.length ? 1 : -1;
    const u = along / this.length;
    this.shape.x = this.def.a.x + (this.def.b.x - this.def.a.x) * u;
    this.shape.y = this.def.a.y + (this.def.b.y - this.def.a.y) * u;
  }
}
