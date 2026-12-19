import type { Vec2 } from '../../physics/types';

/**
 * The finale of Level 2: once the hero stands on the small ledge of the canyon wall, the probe of
 * the depths (the glowing explorer seen in the far background all along) glides in, the hero hops
 * onto its back and it carries them up and away, toward the reef. Pure logic: the runtime pins the
 * hero to `hero` while it runs; the scene draws the probe from `probe`, `rot` and `facing`.
 */
export interface RescueDef {
  /** Where the probe comes in from (off the side of the screen). */
  start: Vec2;
  /** Where it stops beside the ledge, at the height of the ledge top. */
  hover: Vec2;
  /** How far up it carries the hero (px) and the X it drifts toward on the way. */
  rise: number;
  driftX: number;
  /** Seconds: the approach, the hero's hop onto its back, the ride up. */
  approachS?: number;
  hopS?: number;
  rideS?: number;
}

export type RescuePhase = 'idle' | 'approach' | 'hop' | 'ride';

/** Size of the probe's body (world px): half length, half height; the back is its top. */
export const PROBE_HALF_LENGTH = 62;
export const PROBE_HALF_HEIGHT = 22;
/** Tilt of the nose while it climbs (radians). */
const CLIMB_TILT = 0.62;

const ease = (u: number): number => u * u * (3 - 2 * u);
const easeOut = (u: number): number => 1 - (1 - u) ** 3;
const clamp01 = (u: number): number => Math.min(1, Math.max(0, u));

export class RescueRide {
  public phase: RescuePhase = 'idle';
  /** Centre of the probe. */
  public readonly probe: Vec2 = { x: 0, y: 0 };
  /** Rotation of the probe (radians, screen-clockwise) and which way its nose points (−1 = left). */
  public rot = 0;
  public readonly facing = -1;
  /** 0..1: the lamp brightness (it switches on as it comes in). */
  public lamp = 0;
  /** 0..1 through the ride (the reef fades in with it). */
  public rideU = 0;
  /** Where the hero is now and the way the probe's back faces (unit vector). */
  public readonly hero: Vec2 = { x: 0, y: 0 };
  public readonly heroNormal: Vec2 = { x: 0, y: -1 };
  /** Velocity of the hero for the views (px/s). */
  public readonly heroVelocity: Vec2 = { x: 0, y: 0 };

  private time = 0;
  private from: Vec2 = { x: 0, y: 0 };
  private readonly approachS: number;
  private readonly hopS: number;
  private readonly rideS: number;
  private prevHero: Vec2 = { x: 0, y: 0 };

  constructor(
    public readonly def: RescueDef,
    private readonly heroRadius: number,
  ) {
    this.approachS = def.approachS ?? 3;
    this.hopS = def.hopS ?? 0.9;
    this.rideS = def.rideS ?? 8.5;
    this.reset();
  }

  /** Whole length of the scene (s). */
  public get totalS(): number {
    return this.approachS + this.hopS + this.rideS;
  }

  public get active(): boolean {
    return this.phase !== 'idle';
  }

  public reset(): void {
    this.phase = 'idle';
    this.time = 0;
    this.rot = 0;
    this.lamp = 0;
    this.rideU = 0;
    this.probe.x = this.def.start.x;
    this.probe.y = this.def.start.y;
    this.heroNormal.x = 0;
    this.heroNormal.y = -1;
    this.heroVelocity.x = 0;
    this.heroVelocity.y = 0;
  }

  /** Starts the scene with the hero standing at `heroPos` (on the ledge). */
  public begin(heroPos: Vec2): void {
    if (this.phase !== 'idle') return;
    this.reset();
    this.phase = 'approach';
    this.from = { x: heroPos.x, y: heroPos.y };
    this.hero.x = heroPos.x;
    this.hero.y = heroPos.y;
    this.prevHero = { x: heroPos.x, y: heroPos.y };
  }

  /** Where a hero sitting on the probe's back is, for the probe at `p` tilted by `rot`. */
  public seat(p: Vec2, rot: number): Vec2 {
    // The back is flat and a little behind the middle; the hero's centre is one radius above it.
    const lx = -this.facing * 14;
    const ly = -PROBE_HALF_HEIGHT - this.heroRadius + 2;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return { x: p.x + lx * c - ly * s, y: p.y + lx * s + ly * c };
  }

  /** Advances; returns 'boarded' on the step the hero lands on the probe. */
  public update(dt: number): 'boarded' | null {
    if (this.phase === 'idle') return null;
    this.prevHero.x = this.hero.x;
    this.prevHero.y = this.hero.y;
    this.time += dt;
    const { def } = this;
    let event: 'boarded' | null = null;
    const bob = Math.sin(this.time * 2.6) * 3;

    if (this.phase === 'approach') {
      const u = clamp01(this.time / this.approachS);
      const e = easeOut(u);
      this.probe.x = def.start.x + (def.hover.x - def.start.x) * e;
      this.probe.y = def.start.y + (def.hover.y - def.start.y) * e + bob * u;
      // It banks gently while it slows down.
      this.rot = -0.08 * (1 - e);
      this.lamp = clamp01(u * 3);
      if (u >= 1) {
        this.phase = 'hop';
        this.time = 0;
      }
    } else if (this.phase === 'hop') {
      const u = clamp01(this.time / this.hopS);
      this.probe.x = def.hover.x;
      this.probe.y = def.hover.y + bob;
      this.rot = 0;
      this.lamp = 1;
      // An arc from the ledge to the probe's back (a hop of its own, not the physics).
      const to = this.seat(this.probe, this.rot);
      const e = ease(u);
      this.hero.x = this.from.x + (to.x - this.from.x) * e;
      this.hero.y = this.from.y + (to.y - this.from.y) * e - Math.sin(u * Math.PI) * 46;
      if (u >= 1) {
        this.phase = 'ride';
        this.time = 0;
        event = 'boarded';
      }
    } else {
      const u = clamp01(this.time / this.rideS);
      this.rideU = u;
      // Slow at first, then a steady climb; the nose lifts, it drifts toward the middle.
      const up = u * u * (1.6 - 0.6 * u);
      const tilt = ease(clamp01(u * 3)) * CLIMB_TILT;
      this.probe.x = def.hover.x + (def.driftX - def.hover.x) * ease(u) + Math.sin(this.time * 1.3) * 8;
      this.probe.y = def.hover.y - def.rise * up + Math.sin(this.time * 2.6) * 3;
      this.rot = tilt;
      this.lamp = 1;
      const seat = this.seat(this.probe, this.rot);
      this.hero.x = seat.x;
      this.hero.y = seat.y;
    }

    if (this.phase === 'ride') {
      const c = Math.cos(this.rot);
      const s = Math.sin(this.rot);
      // The back faces "up" in the probe's own frame.
      this.heroNormal.x = s;
      this.heroNormal.y = -c;
    }
    this.heroVelocity.x = dt > 0 ? (this.hero.x - this.prevHero.x) / dt : 0;
    this.heroVelocity.y = dt > 0 ? (this.hero.y - this.prevHero.y) / dt : 0;
    return event;
  }
}
