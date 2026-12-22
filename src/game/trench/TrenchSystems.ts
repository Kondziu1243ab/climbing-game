import { Anglerfish } from '../enemies/Anglerfish';
import { Jellyfish } from '../enemies/Jellyfish';
import { FallingRock } from '../hazards/FallingRock';
import { Isopod } from '../wreck/Isopod';
import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import { darknessAt, flashRadius, flashStrength, type LightSource } from '../light/LightField';
import type { LevelDef } from '../level/LevelDef';
import type { PhysicsWorld } from '../../physics/PhysicsWorld';
import type { Vec2 } from '../../physics/types';

/** Pauses between falling crabs by difficulty (easy, normal, hard). */
const CRAB_REST = [1.3, 1, 0.85];

/** An ink flash left by a shot: it lights the water and stuns what is near. */
export interface InkFlash {
  x: number;
  y: number;
  age: number;
}

export interface TrenchEvents {
  /** Ink stunned (or slowed) a creature near the shot. */
  stunned?(target: Anglerfish | Jellyfish): void;
  /** The hero landed on an isopod's back: it curled up. */
  curled?(isopod: Isopod): void;
  /** An ink flash chased an isopod away. */
  repelled?(isopod: Isopod): void;
  /** A curled isopod was hit again and rolls away. */
  rolled?(isopod: Isopod): void;
  /** A rolling isopod ran into something and is gone. */
  crushed?(isopod: Isopod): void;
}

/**
 * The Ocean Trench's creatures and light (plan 07 §3.12, plan 08): jellyfish, anglerfish, falling rocks, isopods,
 * the ink flash and the darkness setting. Pure logic, owned by `GameplayRuntime` when the level
 * defines any of them (it only forwards `update`, `onLaunch` and `reset`).
 */
export class TrenchSystems {
  public readonly jellyfish: Jellyfish[] = [];
  public readonly anglers: Anglerfish[] = [];
  public readonly rocks: FallingRock[] = [];
  public readonly isopods: Isopod[] = [];
  private readonly physics: PhysicsWorld;
  public readonly flashes: InkFlash[] = [];
  /** Lanternfish schools (the Abyss): light; `darkFor` > 0 while scared dark by a flash. */
  public readonly schools: { x: number; y: number; r: number; darkFor: number }[] = [];
  /** Recent flashes, kept for their after-glow on the edges they lit (`FLASH_MEMORY_S`). */
  public readonly memories: InkFlash[] = [];
  /** Script-driven scale of the darkness (1 = as authored, 0 = clear water). */
  public darknessScale = 1;
  /** Script-driven scale of the hero's own light (the eyes adapting after the exit from the station). */
  public auraScale = 1;
  /** Debug switch (key `L`): no darkness at all. */
  public darknessOff = false;
  private darknessTarget = 1;
  private darknessRate = 0;
  private auraRate = 0;
  /** Seconds since the level started: drives blinking lamps. */
  public time = 0;

  constructor(
    private readonly level: LevelDef,
    speedMultiplier: number,
    physics: PhysicsWorld,
    private readonly events: TrenchEvents = {},
    difficultyRank = 1,
  ) {
    this.physics = physics;
    (level.jellyfish ?? []).forEach((def, i) => {
      const j = new Jellyfish(`jelly-${i}`, def);
      this.jellyfish.push(j);
      physics.addCollider(j.collider);
    });
    (level.anglers ?? []).forEach((def, i) => {
      const a = new Anglerfish(`angler-${i}`, def, speedMultiplier);
      this.anglers.push(a);
      physics.addCollider(a.collider);
    });
    (level.rocks ?? []).forEach((def, i) => {
      // Crabs keep their speed on every difficulty; only the pauses between them change.
      const crab = def.kind === 'crab';
      const own = crab && def.rest !== undefined ? { ...def, rest: def.rest * CRAB_REST[difficultyRank] } : def;
      const r = new FallingRock(`rock-${i}`, own, crab ? 1 : speedMultiplier);
      this.rocks.push(r);
      physics.addCollider(r.collider);
    });
    for (const s of level.schools ?? []) this.schools.push({ x: s.x, y: s.y, r: s.r ?? 90, darkFor: 0 });
    (level.isopods ?? []).forEach((def, i) => {
      if ((def.minDifficulty ?? 0) > difficultyRank) return;
      const iso = new Isopod(`isopod-${i}`, def, speedMultiplier);
      this.isopods.push(iso);
      physics.addCollider(iso.collider);
    });
  }

  /** Whether the level has anything for this system to run. */
  public static wanted(level: LevelDef): boolean {
    return !!(level.jellyfish?.length || level.anglers?.length || level.rocks?.length || level.isopods?.length || level.schools?.length || level.lights?.length || level.darkness?.length);
  }

  /** `worldDt` runs rocks and anglers (they carry the difficulty themselves), `hazardDt` the jellyfish. */
  public update(worldDt: number, hazardDt: number, player: Vec2): void {
    this.time += worldDt;
    for (const j of this.jellyfish) j.update(hazardDt);
    for (const a of this.anglers) a.update(worldDt, player);
    for (const r of this.rocks) r.update(worldDt);
    for (const iso of this.isopods) {
      iso.update(worldDt);
      if (iso.state === 'rolling') this.rollIsopod(iso, worldDt);
    }
    for (const f of this.flashes) f.age += worldDt;
    for (let i = this.flashes.length - 1; i >= 0; i--) if (this.flashes[i].age >= T.INK_FLASH_S) this.flashes.splice(i, 1);
    for (const m of this.memories) m.age += worldDt;
    for (const s of this.schools) s.darkFor = Math.max(0, s.darkFor - worldDt);
    for (let i = this.memories.length - 1; i >= 0; i--) if (this.memories[i].age >= T.FLASH_MEMORY_S) this.memories.splice(i, 1);
    if (this.darknessRate !== 0) {
      this.darknessScale += this.darknessRate * worldDt;
      if ((this.darknessRate > 0 && this.darknessScale >= this.darknessTarget) || (this.darknessRate < 0 && this.darknessScale <= this.darknessTarget)) {
        this.darknessScale = this.darknessTarget;
        this.darknessRate = 0;
      }
    }
    if (this.auraRate > 0) {
      this.auraScale = Math.min(1, this.auraScale + this.auraRate * worldDt);
      if (this.auraScale >= 1) this.auraRate = 0;
    }
  }

  /** A shot left at `origin`: an ink flash that stuns the anglers and slows the jellyfish near it. */
  public onLaunch(origin: Vec2): void {
    this.flashes.push({ x: origin.x, y: origin.y, age: 0 });
    this.memories.push({ x: origin.x, y: origin.y, age: 0 });
    if (this.memories.length > 6) this.memories.shift();
    const r2 = T.INK_STUN_RADIUS * T.INK_STUN_RADIUS;
    const near = (p: Vec2) => (p.x - origin.x) ** 2 + (p.y - origin.y) ** 2 <= r2;
    for (const a of this.anglers) if (near(a.position) && a.stun()) this.events.stunned?.(a);
    for (const j of this.jellyfish) {
      if (!near(j.position)) continue;
      j.slow(T.INK_STUN_S);
      this.events.stunned?.(j);
    }
    // Lanternfish scatter from the flash and go dark for a while (sometimes it is better not to shine).
    for (const s of this.schools) if ((s.x - origin.x) ** 2 + (s.y - origin.y) ** 2 <= (s.r + 60) ** 2) s.darkFor = T.SCHOOL_DARK_S;
    // Isopods are afraid of light: they turn away from it and hurry off.
    const s2 = T.ISOPOD_SCARE_R * T.ISOPOD_SCARE_R;
    for (const iso of this.isopods) {
      const p = iso.position;
      if ((p.x - origin.x) ** 2 + (p.y - origin.y) ** 2 > s2) continue;
      if (iso.repel(origin)) this.events.repelled?.(iso);
    }
  }

  /** A rolling ball falls with gravity; it dies as soon as it touches anything solid (after its first push). */
  private rollIsopod(iso: Isopod, dt: number): void {
    iso.roll(dt, this.physics.gravity);
    if (iso.rollGrace > 0) return;
    // (Its own collider is solid while it is a ball: look past it.)
    iso.collider.enabled = false;
    const hit = this.physics.findDeepestSolidContact({ x: iso.shape.x, y: iso.shape.y }, iso.shape.r);
    iso.collider.enabled = true;
    if (hit) {
      iso.die();
      this.events.crushed?.(iso);
    }
  }

  /**
   * The hero hit a collider hard: when it is a curled isopod (second hit) it rolls away from the hero, sideways
   * along its surface (and, off a ceiling, straight down with gravity). Returns true when one was kicked.
   */
  public kickIsopod(collider: unknown, normal: Vec2, impactSpeed: number): boolean {
    if (impactSpeed < T.ISOPOD_KICK_SPEED) return false;
    const iso = this.isopods.find((i) => i.collider === collider);
    if (!iso) return false;
    const up = iso.up;
    // `normal` points from the ball to the hero: the ball moves away from the hero, never into its surface.
    let vx = -normal.x * T.ISOPOD_ROLL_SPEED;
    let vy = -normal.y * T.ISOPOD_ROLL_SPEED;
    const into = vx * up.x + vy * up.y;
    if (into < 0) {
      vx -= into * up.x;
      vy -= into * up.y;
    }
    // Hit straight onto its surface: still roll, along the way it was crawling.
    if (Math.hypot(vx, vy) < 20) {
      vx = -up.y * iso.heading * T.ISOPOD_ROLL_SPEED;
      vy = up.x * iso.heading * T.ISOPOD_ROLL_SPEED;
    }
    const kicked = iso.kick({ x: vx, y: vy });
    if (kicked) this.events.rolled?.(iso);
    return kicked;
  }

  /**
   * The hero's body at `pos` moving at `vel` lands on a crawling isopod's back (from its `up` side,
   * moving into it fast enough): the isopod curls up and the hero bounces off it. Returns the
   * bounce velocity, or null when there was no stomp.
   */
  public tryStomp(pos: Vec2, vel: Vec2, bodyR: number): Vec2 | null {
    for (const iso of this.isopods) {
      if (iso.state !== 'crawl') continue;
      const dx = pos.x - iso.shape.x;
      const dy = pos.y - iso.shape.y;
      const d = Math.hypot(dx, dy);
      if (d > bodyR + iso.shape.r + 2 || d < 1e-3) continue;
      const up = iso.up;
      // On its back: the hero is on the side its back faces, and moving into it.
      if ((dx * up.x + dy * up.y) / d < 0.45) continue;
      if (-(vel.x * up.x + vel.y * up.y) < T.ISOPOD_STOMP_SPEED) continue;
      iso.stomp();
      this.events.curled?.(iso);
      return { x: up.x * T.ISOPOD_STOMP_BOUNCE + vel.x * 0.3, y: up.y * T.ISOPOD_STOMP_BOUNCE + vel.y * 0.1 };
    }
    return null;
  }

  public reset(): void {
    for (const j of this.jellyfish) j.reset();
    for (const a of this.anglers) a.reset();
    for (const r of this.rocks) r.reset();
    for (const iso of this.isopods) iso.reset();
    this.flashes.length = 0;
    this.memories.length = 0;
    for (const s of this.schools) s.darkFor = 0;
    this.darknessScale = 1;
    this.darknessTarget = 1;
    this.darknessRate = 0;
    this.auraScale = 1;
    this.auraRate = 0;
    this.time = 0;
  }

  /** Darkness opacity at world Y (0..1), with the script's scale applied. */
  public darknessOpacity(y: number): number {
    if (this.darknessOff) return 0;
    return darknessAt(this.level.darkness ?? [], y) * this.darknessScale;
  }

  /** Script: ease the darkness to `to` × authored over `duration` seconds (0 = at once). */
  public setDarkness(to: number, duration: number): void {
    this.darknessTarget = to;
    if (duration <= 0) {
      this.darknessScale = to;
      this.darknessRate = 0;
    } else {
      this.darknessRate = (to - this.darknessScale) / duration;
    }
  }

  /** Script: the hero's light starts at `from` × and grows to full over `duration` seconds. */
  public setAura(from: number, duration: number): void {
    this.auraScale = from;
    this.auraRate = duration > 0 ? (1 - from) / duration : 0;
    if (duration <= 0) this.auraScale = 1;
  }

  /** The ink flashes as light sources. */
  public flashLights(out: LightSource[]): void {
    for (const f of this.flashes) out.push({ x: f.x, y: f.y, r: flashRadius(f.age), a: flashStrength(f.age) });
  }
}
