import { CycleTimeline, type CycleTiming } from './CycleTimeline';
import { TRENCH_CONSTANTS as T } from './trenchConstants';
import type { CapsuleShape, CircleShape, Collider, Vec2 } from '../../physics/types';

export interface FallingRockDef {
  /** Where the piece hangs (top of its path); the warning shows here. */
  x: number;
  y: number;
  /** How far it falls (px). */
  fall?: number;
  /** Rock, rusty scrap or a crab (only the look differs). */
  kind?: 'rock' | 'scrap' | 'crab';
  /** px/s (default: the standard rock's). */
  speed?: number;
  /** Seconds the emitter rests between falls. */
  rest?: number;
  /** Start offset (s) into the cycle. */
  offset?: number;
  /** Falls only when a quake strikes near it (once per strike), not on its own cycle (plan 09). */
  onQuake?: boolean;
  /**
   * A ceiling plate (plan 11 B) this wide (px) instead of a small piece: it covers two or three
   * lanes, so the map always leaves a free way past it.
   */
  w?: number;
  /** Seconds of warning before it drops (default: the standard rock's). */
  warn?: number;
  /**
   * Falls toward +X instead of +Y: the lying stretch of the wreck, where gravity pulls sideways
   * (plan 11 C). A plate then lies along Y.
   */
  side?: boolean;
  /** Quake pieces only: seconds after the strike before the warning starts (staggers a volley). */
  delay?: number;
}

/** The lane a piece falls through: from where it hangs to where it ends, and its world Y extent. */
export interface FallLane {
  from: Vec2;
  to: Vec2;
  top: number;
  bottom: number;
}

/** Half the thickness of a falling plate (its hitbox). */
const PLATE_HALF_H = 9;

/**
 * Falling rock or wreck scrap (`opis-przeciwnikow.md` §4): hangs hidden at the overhang, sheds
 * dust and shows a dashed lane for 0.8 s, then drops along gravity (a small HAZARD circle).
 * Rides a `CycleTimeline` (rest → telegraph → fall); the fall speed follows the difficulty.
 */
export class FallingRock {
  public readonly collider: Collider;
  /** A circle (rock, scrap) or a flat capsule (plate). */
  public readonly shape: CircleShape | CapsuleShape;
  public readonly timeline: CycleTimeline;
  public readonly fall: number;
  public readonly kind: 'rock' | 'scrap' | 'crab';
  /** Quake scrap: armed by a strike, runs one warning + fall, then waits again. */
  private triggered = false;

  constructor(id: string, public readonly def: FallingRockDef, speedMultiplier = 1) {
    this.fall = def.fall ?? 800;
    this.kind = def.kind ?? 'rock';
    const timing: CycleTiming = {
      rest: def.onQuake ? 0.01 + (def.delay ?? 0) : (def.rest ?? T.ROCK_TIMING.rest),
      telegraph: def.warn ?? T.ROCK_TIMING.telegraph,
      active: this.fall / (def.speed ?? T.ROCK_SPEED),
      recover: 0,
      offset: def.onQuake ? 0 : (def.offset ?? 0),
    };
    this.timeline = new CycleTimeline(timing, speedMultiplier);
    const reach = Math.max(0, (def.w ?? 0) / 2 - PLATE_HALF_H);
    const across = def.side ? { x: 0, y: reach } : { x: reach, y: 0 };
    this.shape = def.w
      ? { kind: 'capsule', ax: def.x - across.x, ay: def.y - across.y, bx: def.x + across.x, by: def.y + across.y, r: PLATE_HALF_H }
      : { kind: 'circle', x: def.x, y: def.y, r: T.ROCK_HURT_R };
    this.collider = { id, shape: this.shape, surface: 'HAZARD', enabled: false, tag: 'rock', knockback: { kind: def.side ? 'sideways-y' : 'sideways' } };
    this.sync();
  }

  /** Centre of the piece. */
  public get position(): Vec2 {
    const s = this.shape;
    return s.kind === 'circle' ? { x: s.x, y: s.y } : { x: (s.ax + s.bx) / 2, y: (s.ay + s.by) / 2 };
  }

  /** Width of a plate (0 for a small piece). */
  public get width(): number {
    return this.def.w ?? 0;
  }

  /** Whether the piece is on its way down. */
  public get falling(): boolean {
    return this.timeline.phase === 'active';
  }

  /** Whether the lane warning shows. */
  public get warning(): boolean {
    return this.timeline.phase === 'telegraph';
  }

  public get lane(): FallLane {
    const { x, y, side } = this.def;
    const to = side ? { x: x + this.fall, y } : { x, y: y + this.fall };
    const reach = Math.max(this.width / 2, T.ROCK_HURT_R);
    return { from: { x, y }, to, top: side ? y - reach : y, bottom: side ? y + reach : to.y };
  }

  /** A quake struck near it: a quake piece starts its warning and falls (no effect on others). */
  public trigger(): void {
    if (!this.def.onQuake || this.triggered) return;
    this.triggered = true;
    this.timeline.reset();
  }

  public update(dt: number): void {
    if (this.def.onQuake && !this.triggered) return;
    const before = this.timeline.phase;
    this.timeline.update(dt);
    // A quake piece is done after one fall: back to waiting.
    if (this.def.onQuake && before === 'active' && this.timeline.phase !== 'active') {
      this.triggered = false;
      this.timeline.reset();
    }
    this.sync();
  }

  public reset(): void {
    this.triggered = false;
    this.timeline.reset();
    this.sync();
  }

  private sync(): void {
    const active = this.timeline.phase === 'active';
    this.collider.enabled = active;
    const travel = active ? this.fall * this.timeline.progress : 0;
    const x = this.def.x + (this.def.side ? travel : 0);
    const y = this.def.y + (this.def.side ? 0 : travel);
    const s = this.shape;
    if (s.kind === 'circle') {
      s.x = x;
      s.y = y;
      return;
    }
    const dx = x - (s.ax + s.bx) / 2;
    const dy = y - (s.ay + s.by) / 2;
    s.ax += dx;
    s.bx += dx;
    s.ay += dy;
    s.by += dy;
  }
}
