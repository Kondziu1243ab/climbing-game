import gsap from 'gsap';
import type { Collider, RectShape, Vec2 } from '../../physics/types';

/**
 * The finale of Level 2: the probe of the depths (the glowing explorer seen in the far background
 * all along) glides in when the mast starts to fall and hovers near its tip. Its back is a grippy
 * surface: a hero who jumps from the mast and lands on it is carried up and away, toward the reef;
 * one who misses is toppled with the wreck. Pure logic: the runtime pins the hero to `hero` once
 * they are aboard; the scene draws the probe from `probe`, `rot` and `facing`. Motion uses GSAP's
 * eases (so it matches the rest of the game's animation), evaluated in the fixed step.
 */
export interface RescueDef {
  /** Where the probe comes in from (off the side of the screen). */
  start: Vec2;
  /** Where it hovers (its centre): the back of the probe is a platform. */
  hover: Vec2;
  /** How far up it carries the hero (px) and the X it drifts toward on the way. */
  rise: number;
  driftX: number;
  /** Seconds: the approach, and the ride up. */
  approachS?: number;
  rideS?: number;
}

export type RescuePhase = 'idle' | 'approach' | 'wait' | 'ride';

/** Size of the probe's body (world px): half length, half height; the back is its top. */
export const PROBE_HALF_LENGTH = 62;
export const PROBE_HALF_HEIGHT = 22;
/** Tilt of the nose while it climbs (radians). */
const CLIMB_TILT = 0.62;
/** Seconds the hero takes to slide from where they landed to the seat. */
const SETTLE_S = 0.7;

const eGlide = gsap.parseEase('power3.out');
const eBank = gsap.parseEase('sine.out');
const eClimb = gsap.parseEase('sine.in');
const eTilt = gsap.parseEase('back.out(1.7)');
const eSettle = gsap.parseEase('back.out(1.4)');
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
  /** Seconds since the hero boarded. */
  public rideTime = 0;
  /** Where the hero is while aboard and the way the probe's back faces (unit vector). */
  public readonly hero: Vec2 = { x: 0, y: 0 };
  public readonly heroNormal: Vec2 = { x: 0, y: -1 };
  public readonly heroVelocity: Vec2 = { x: 0, y: 0 };
  /** The probe's back as a solid (enabled only while it hovers, waiting). */
  public readonly collider: Collider;

  private time = 0;
  private readonly approachS: number;
  private readonly rideS: number;
  private offset: Vec2 = { x: 0, y: 0 };
  private prevHero: Vec2 = { x: 0, y: 0 };

  constructor(
    public readonly def: RescueDef,
    private readonly heroRadius: number,
  ) {
    this.approachS = def.approachS ?? 3;
    this.rideS = def.rideS ?? 8.5;
    const shape: RectShape = { kind: 'rect', x: 0, y: 0, w: PROBE_HALF_LENGTH * 2, h: PROBE_HALF_HEIGHT * 2 };
    this.collider = { id: 'rescue-probe', shape, surface: 'SAFE_STICKY', enabled: false };
    this.reset();
  }

  /** Whole length of the ride after boarding (s). */
  public get rideLengthS(): number {
    return this.rideS;
  }

  /** Anything of the scene is going on (the view draws the probe). */
  public get active(): boolean {
    return this.phase !== 'idle';
  }

  /** The hero is aboard and being carried. */
  public get aboard(): boolean {
    return this.phase === 'ride';
  }

  public reset(): void {
    this.phase = 'idle';
    this.time = 0;
    this.rot = 0;
    this.lamp = 0;
    this.rideU = 0;
    this.rideTime = 0;
    this.probe.x = this.def.start.x;
    this.probe.y = this.def.start.y;
    this.heroNormal.x = 0;
    this.heroNormal.y = -1;
    this.heroVelocity.x = 0;
    this.heroVelocity.y = 0;
    this.collider.enabled = false;
    this.syncCollider();
  }

  /** The probe starts to come in. */
  public arrive(): void {
    if (this.phase !== 'idle') return;
    this.reset();
    this.phase = 'approach';
  }

  /** The hero landed on its back at `heroPos`: the ride begins. */
  public board(heroPos: Vec2): void {
    if (this.phase !== 'wait') return;
    const seat = this.seat(this.probe, 0);
    this.offset = { x: heroPos.x - seat.x, y: heroPos.y - seat.y };
    this.hero.x = heroPos.x;
    this.hero.y = heroPos.y;
    this.prevHero = { x: heroPos.x, y: heroPos.y };
    this.phase = 'ride';
    this.time = 0;
    this.collider.enabled = false;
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

  /** Advances; returns 'ready' on the step the probe stops and its back can be landed on. */
  public update(dt: number): 'ready' | null {
    if (this.phase === 'idle') return null;
    this.time += dt;
    const { def } = this;

    if (this.phase === 'approach') {
      const u = clamp01(this.time / this.approachS);
      const e = eGlide(u);
      this.probe.x = def.start.x + (def.hover.x - def.start.x) * e;
      this.probe.y = def.start.y + (def.hover.y - def.start.y) * e;
      // It banks while it slows down and levels out.
      this.rot = -0.14 * (1 - eBank(u));
      this.lamp = clamp01(u * 2.5);
      if (u >= 1) {
        this.phase = 'wait';
        this.time = 0;
        this.rot = 0;
        this.collider.enabled = true;
        this.syncCollider();
        return 'ready';
      }
      this.syncCollider();
      return null;
    }

    if (this.phase === 'wait') {
      this.probe.x = def.hover.x;
      this.probe.y = def.hover.y;
      this.lamp = 1;
      return null;
    }

    // Riding.
    this.prevHero.x = this.hero.x;
    this.prevHero.y = this.hero.y;
    this.rideTime += dt;
    const u = clamp01(this.time / this.rideS);
    this.rideU = u;
    const up = eClimb(u);
    this.probe.x = def.hover.x + (def.driftX - def.hover.x) * eBank(u) + Math.sin(this.time * 1.3) * 8 * u;
    this.probe.y = def.hover.y - def.rise * up + Math.sin(this.time * 2.6) * 3;
    this.rot = eTilt(clamp01(u * 2.4)) * CLIMB_TILT;
    this.lamp = 1;
    const seat = this.seat(this.probe, this.rot);
    const k = 1 - eSettle(clamp01(this.time / SETTLE_S));
    this.hero.x = seat.x + this.offset.x * k;
    this.hero.y = seat.y + this.offset.y * k;
    const c = Math.cos(this.rot);
    const s = Math.sin(this.rot);
    // The back faces "up" in the probe's own frame.
    this.heroNormal.x = s;
    this.heroNormal.y = -c;
    this.heroVelocity.x = dt > 0 ? (this.hero.x - this.prevHero.x) / dt : 0;
    this.heroVelocity.y = dt > 0 ? (this.hero.y - this.prevHero.y) / dt : 0;
    return null;
  }

  private syncCollider(): void {
    const s = this.collider.shape as RectShape;
    s.x = this.probe.x - PROBE_HALF_LENGTH;
    s.y = this.probe.y - PROBE_HALF_HEIGHT;
  }
}
