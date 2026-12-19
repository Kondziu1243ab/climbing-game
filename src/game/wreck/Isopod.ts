import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * Giant isopod, a scavenger of the wreck (plan 08, Section 1): crawls back and forth along a wall,
 * floor or ceiling between `a` and `b` (its centre line, already off the surface). Touching it
 * hurts. It is afraid of light: an ink flash near it makes it curl into a ball for a moment — a
 * harmless, slick ball (`NON_STICKY`) the hero can even bounce off. Before it unrolls it twitches.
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
}

export type IsopodState = 'crawl' | 'curled' | 'waking';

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

  /** Curls up (light nearby); returns true when it was crawling. */
  public scare(): boolean {
    const was = this.state === 'crawl';
    this.curlLeft = T.ISOPOD_CURL_S;
    this.setState('curled');
    return was;
  }

  public update(dt: number): void {
    if (this.state !== 'crawl') {
      this.curlLeft = Math.max(0, this.curlLeft - dt);
      if (this.curlLeft <= 0) this.setState('crawl');
      else if (this.curlLeft <= T.ISOPOD_WAKE_S) this.setState('waking');
      return;
    }
    this.s = (this.s + this.speed * dt) % (2 * this.length);
    this.sync();
  }

  public reset(): void {
    this.s = ((this.def.phase ?? 0) % 1) * 2 * this.length;
    this.curlLeft = 0;
    this.setState('crawl');
    this.sync();
  }

  private setState(state: IsopodState): void {
    this.state = state;
    const curled = state !== 'crawl';
    this.collider.surface = curled ? 'NON_STICKY' : 'HAZARD';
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
