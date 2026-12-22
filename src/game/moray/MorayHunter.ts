import type { CapsuleShape, Collider, RectShape, Vec2 } from '../../physics/types';
import type { Crack, CrackedRoof } from './CrackedRoof';
import { clampInto, crossing, grow, inside, pushOut } from './lanes';
import { brightestLight, type HuntedLights } from './lightHunt';
import { MORAY as M, warningS, type MorayTuning } from './morayConstants';

export interface HunterDef {
  id: string;
  /** The open water it hunts in (inner faces of the walls): it never leaves it. */
  water: RectShape;
  /** Where it comes from and where it returns when it loses the light. */
  home: Vec2;
}

/** `asleep`: not in the level yet; `waiting`: there, but it only starts at the hero's first shot. */
export type HunterState = 'asleep' | 'waiting' | 'circle' | 'aim' | 'lunge' | 'recover' | 'stunned' | 'leaving' | 'gone';

export type HunterEvent = 'aim' | 'lunge' | 'miss' | 'crack' | 'gone';

/** Steps of the search for a circling spot (degrees). */
const SPOT_STEP = Math.PI / 12;

/**
 * The free moray (plan 13 §3.1): circles the brightest light, stops and shows its line of attack
 * (the target is locked from then on), lunges along it and needs a moment to turn back. It stays in
 * its water, never enters sunlight and never attacks what it cannot see. Near a crack the lunge is
 * drawn into the crack and stuns it. Pure logic; the body behind the head is only drawn.
 */
export class MorayHunter {
  public readonly collider: Collider;
  private readonly shape: CapsuleShape;
  public state: HunterState = 'asleep';
  /** 0..1 through the timed states. */
  public progress = 0;
  public readonly head: Vec2;
  /** Unit direction the head faces. */
  public readonly facing: Vec2 = { x: 1, y: 0 };
  /** End of the locked attack line (aim and lunge). */
  public readonly strikeAt: Vec2 = { x: 0, y: 0 };
  /** What the last look saw; the view points the eyes at it. */
  public readonly lookAt: Vec2 = { x: 0, y: 0 };
  /** Seconds without any light in sight. */
  public unseenS = 0;
  private crack: Crack | null = null;
  private left = 0;
  private duration = 1;
  private turn: 1 | -1 = 1;
  /** Where the head's centre may be. */
  private readonly room: RectShape;

  constructor(
    public readonly def: HunterDef,
    private readonly tuning: MorayTuning,
    /** Sunlit places that are always there. */
    private readonly brightZones: readonly RectShape[] = [],
    private readonly roof: CrackedRoof | null = null,
  ) {
    this.room = grow(def.water, -M.HEAD_R);
    this.head = { ...def.home };
    this.shape = { kind: 'capsule', ax: 0, ay: 0, bx: 0, by: 0, r: M.HEAD_R };
    this.collider = { id: `moray-${def.id}`, shape: this.shape, surface: 'HAZARD', enabled: false, tag: 'bite' };
    this.reset();
  }

  /** In the level and drawn. */
  public get present(): boolean {
    return this.state !== 'asleep' && this.state !== 'gone';
  }

  /** The crack the locked attack goes into (aim, lunge). */
  public get intoCrack(): Crack | null {
    return this.crack;
  }

  public reset(): void {
    this.state = 'asleep';
    this.progress = 0;
    this.left = 0;
    this.crack = null;
    this.unseenS = 0;
    this.turn = 1;
    this.collider.enabled = false;
    this.move(this.def.home);
    this.lookAt.x = this.def.home.x;
    this.lookAt.y = this.def.home.y;
  }

  /** The script brings it in; it starts hunting at the hero's next shot. */
  public wake(): void {
    if (this.state === 'asleep') this.state = 'waiting';
  }

  public onLaunch(): void {
    if (this.state === 'waiting') this.enter('circle');
  }

  /** The script sends it away: it dives out of its water and is gone. */
  public leave(): void {
    if (this.present) this.enter('leaving');
  }

  public update(dt: number, lights: HuntedLights): HunterEvent | null {
    if (!this.present || this.state === 'waiting') return null;
    this.left -= dt;
    this.progress = Math.min(1, 1 - Math.max(0, this.left) / this.duration);
    switch (this.state) {
      case 'circle':
        return this.updateCircle(dt, lights);
      case 'aim':
        if (this.left > 0) return null;
        this.enter('lunge');
        return 'lunge';
      case 'lunge':
        return this.updateLunge(dt);
      case 'recover': {
        // Turns back slowly toward the middle; harmless.
        const w = this.def.water;
        this.swim({ x: w.x + w.w / 2, y: this.head.y }, M.RECOVER_SPEED * dt);
        if (this.left <= 0) this.enter('circle');
        return null;
      }
      case 'stunned':
        if (this.left <= 0) this.enter('circle');
        return null;
      case 'leaving': {
        const below = this.def.water.y + this.def.water.h + 260;
        this.face(0, 1);
        this.move({ x: this.head.x, y: this.head.y + M.LEAVE_SPEED * dt });
        if (this.head.y < below) return null;
        this.state = 'gone';
        return 'gone';
      }
      default:
        return null;
    }
  }

  private updateCircle(dt: number, lights: HuntedLights): HunterEvent | null {
    const water = grow(this.def.water, 40);
    const seen = brightestLight(lights, (p) => inside(water, p));
    const step = M.CIRCLE_SPEED * dt;
    if (!seen) {
      this.unseenS += dt;
      const sniff = this.unseenS >= M.SNIFF_S && inside(water, lights.hero);
      if (sniff) this.swim(this.spotAround(lights.hero, M.SNIFF_R), step * 0.6);
      else if (this.unseenS >= M.LOST_S) this.swim(this.def.home, step * 0.6);
      else this.swim(this.spotAround(this.lookAt, M.CIRCLE_R), step);
      return null;
    }
    this.unseenS = 0;
    this.lookAt.x = seen.x;
    this.lookAt.y = seen.y;
    // A fair, open line is waited for a little longer; a cramped corner cannot hold it off for good.
    if (this.left <= 0 && (this.clearShot(this.head, seen) || this.left <= -M.CIRCLE_EXTRA_S)) {
      this.lock(seen);
      this.enter('aim');
      return 'aim';
    }
    this.swim(this.spotAround(seen, M.CIRCLE_R), step);
    return null;
  }

  private updateLunge(dt: number): HunterEvent | null {
    const to = this.strikeAt;
    const before = { ...this.head };
    const d = Math.hypot(to.x - before.x, to.y - before.y);
    const step = M.LUNGE_SPEED * dt;
    const there = d <= step;
    this.move(there ? to : { x: before.x + ((to.x - before.x) / d) * step, y: before.y + ((to.y - before.y) / d) * step });
    // The jaws cover the whole step.
    this.shape.ax = before.x;
    this.shape.ay = before.y;
    if (!there && this.left > 0) return null;
    const crack = this.crack;
    if (crack && there && !crack.broken) {
      crack.broken = true;
      this.enter('stunned');
      return 'crack';
    }
    this.enter('recover');
    return 'miss';
  }

  /** Locks the attack on a light: into the crack beside it, or straight through it and a bit past. */
  private lock(light: Vec2): void {
    this.crack = this.roof?.near(light) ?? null;
    const from = this.head;
    let end: Vec2;
    if (this.crack) end = clampInto(this.room, this.crack.def);
    else {
      const dx = light.x - from.x;
      const dy = light.y - from.y;
      const d = Math.hypot(dx, dy);
      const reach = Math.min(d + M.LUNGE_PAST, M.LUNGE_SPEED * M.LUNGE_MAX_S);
      const ux = d > 1 ? dx / d : this.facing.x;
      const uy = d > 1 ? dy / d : this.facing.y;
      end = { x: from.x + ux * reach, y: from.y + uy * reach };
      const out = crossing(this.room, from, end);
      if (out) end = { x: from.x + (end.x - from.x) * out.leave, y: from.y + (end.y - from.y) * out.leave };
      else end = { ...from };
    }
    // Sunlight stops it at its edge.
    let share = 1;
    for (const zone of this.suns()) share = Math.min(share, crossing(zone, from, end)?.enter ?? 1);
    if (share < 1) this.crack = null;
    this.strikeAt.x = from.x + (end.x - from.x) * share;
    this.strikeAt.y = from.y + (end.y - from.y) * share;
    this.face(end.x - from.x, end.y - from.y);
  }

  /** Sunlit places, grown so that the jaws never reach a hero inside. */
  private suns(): RectShape[] {
    return [...this.brightZones, ...(this.roof?.suns() ?? [])].map((z) => grow(z, M.SUN_MARGIN));
  }

  private clearShot(from: Vec2, light: Vec2): boolean {
    if (Math.hypot(light.x - from.x, light.y - from.y) < M.MIN_ATTACK_DIST) return false;
    const crack = this.roof?.near(light);
    const to = crack ? clampInto(this.room, crack.def) : light;
    // A hero sitting in the sun is attacked all the same (the lunge stops at the edge of the light).
    return this.suns().every((z) => inside(z, to) || !crossing(z, from, to));
  }

  /** The next spot on the ring around `centre`, going round in one direction. */
  private spotAround(centre: Vec2, radius: number): Vec2 {
    const suns = this.suns();
    const start = Math.atan2(this.head.y - centre.y, this.head.x - centre.x);
    const open = (p: Vec2) => suns.every((z) => !inside(z, p) && !crossing(z, this.head, p));
    let fallback: Vec2 | null = null;
    for (let k = 1; k <= 24; k++) {
      const a = start + this.turn * k * SPOT_STEP;
      const p = clampInto(this.room, { x: centre.x + Math.cos(a) * radius, y: centre.y + Math.sin(a) * radius });
      if (Math.hypot(p.x - centre.x, p.y - centre.y) < Math.min(radius, M.MIN_ATTACK_DIST + 30)) continue;
      if (Math.hypot(p.x - this.head.x, p.y - this.head.y) < 20) continue;
      if (open(p) && this.clearShot(p, centre)) {
        // The way on is walled off: go back round the other side from now on.
        if (k > 8) this.turn = this.turn === 1 ? -1 : 1;
        return p;
      }
      fallback ??= p;
    }
    return fallback ?? this.def.home;
  }

  private swim(goal: Vec2, step: number): void {
    let to = goal;
    // The light it has just let in falls on its own head: it backs out of it first.
    const lit = this.suns().find((z) => inside(z, this.head));
    if (lit) {
      to = { ...this.head };
      pushOut(lit, to, this.room);
      step *= 1.5;
    }
    const dx = to.x - this.head.x;
    const dy = to.y - this.head.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return;
    const k = Math.min(1, step / d);
    const p = clampInto(this.room, { x: this.head.x + dx * k, y: this.head.y + dy * k });
    if (!lit) for (const zone of this.suns()) pushOut(zone, p, this.room);
    this.face(dx, dy);
    this.move(p);
  }

  private enter(state: HunterState): void {
    this.state = state;
    const rage = this.roof?.brokenCount ?? 0;
    const pause = this.tuning.pause;
    switch (state) {
      case 'circle':
        this.duration = M.CIRCLE_S * pause * M.RAGE_CIRCLE ** rage;
        this.crack = null;
        break;
      case 'aim':
        this.duration = warningS(M.AIM_S * M.RAGE_AIM ** rage, this.tuning.warning);
        break;
      case 'lunge':
        // A crack is always within reach of its lunge.
        this.duration = this.crack ? 2 : M.LUNGE_MAX_S;
        break;
      case 'recover':
        this.duration = M.RECOVER_S * pause;
        break;
      case 'stunned':
        this.duration = M.STUN_S;
        break;
      default:
        this.duration = 1;
    }
    this.left = this.duration;
    this.progress = 0;
    this.collider.enabled = state === 'lunge';
  }

  private face(dx: number, dy: number): void {
    const d = Math.hypot(dx, dy);
    if (d < 1e-6) return;
    this.facing.x = dx / d;
    this.facing.y = dy / d;
  }

  private move(p: Vec2): void {
    this.head.x = p.x;
    this.head.y = p.y;
    this.shape.ax = this.shape.bx = p.x;
    this.shape.ay = this.shape.by = p.y;
  }
}
