import { Anglerfish } from '../enemies/Anglerfish';
import { Jellyfish } from '../enemies/Jellyfish';
import { FallingRock } from '../hazards/FallingRock';
import { Isopod } from '../wreck/Isopod';
import { TRENCH_CONSTANTS as T } from '../hazards/trenchConstants';
import { darknessAt, flashRadius, flashStrength, type LightSource } from '../light/LightField';
import type { LevelDef } from '../level/LevelDef';
import type { PhysicsWorld } from '../../physics/PhysicsWorld';
import type { Vec2 } from '../../physics/types';

/** An ink flash left by a shot: it lights the water and stuns what is near. */
export interface InkFlash {
  x: number;
  y: number;
  age: number;
}

export interface TrenchEvents {
  /** Ink stunned (or slowed) a creature near the shot. */
  stunned?(target: Anglerfish | Jellyfish): void;
  /** Ink light made an isopod curl up. */
  curled?(isopod: Isopod): void;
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
  public readonly flashes: InkFlash[] = [];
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
  ) {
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
      const r = new FallingRock(`rock-${i}`, def, speedMultiplier);
      this.rocks.push(r);
      physics.addCollider(r.collider);
    });
    (level.isopods ?? []).forEach((def, i) => {
      const iso = new Isopod(`isopod-${i}`, def, speedMultiplier);
      this.isopods.push(iso);
      physics.addCollider(iso.collider);
    });
  }

  /** Whether the level has anything for this system to run. */
  public static wanted(level: LevelDef): boolean {
    return !!(level.jellyfish?.length || level.anglers?.length || level.rocks?.length || level.isopods?.length || level.lights?.length || level.darkness?.length);
  }

  /** `worldDt` runs rocks and anglers (they carry the difficulty themselves), `hazardDt` the jellyfish. */
  public update(worldDt: number, hazardDt: number, player: Vec2): void {
    this.time += worldDt;
    for (const j of this.jellyfish) j.update(hazardDt);
    for (const a of this.anglers) a.update(worldDt, player);
    for (const r of this.rocks) r.update(worldDt);
    for (const iso of this.isopods) iso.update(worldDt);
    for (const f of this.flashes) f.age += worldDt;
    for (let i = this.flashes.length - 1; i >= 0; i--) if (this.flashes[i].age >= T.INK_FLASH_S) this.flashes.splice(i, 1);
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
    const r2 = T.INK_STUN_RADIUS * T.INK_STUN_RADIUS;
    const near = (p: Vec2) => (p.x - origin.x) ** 2 + (p.y - origin.y) ** 2 <= r2;
    for (const a of this.anglers) if (near(a.position) && a.stun()) this.events.stunned?.(a);
    for (const j of this.jellyfish) {
      if (!near(j.position)) continue;
      j.slow(T.INK_STUN_S);
      this.events.stunned?.(j);
    }
    // Isopods are afraid of light: they react a little farther than the stun reaches.
    const s2 = T.ISOPOD_SCARE_R * T.ISOPOD_SCARE_R;
    for (const iso of this.isopods) {
      const p = iso.position;
      if ((p.x - origin.x) ** 2 + (p.y - origin.y) ** 2 > s2) continue;
      if (iso.scare()) this.events.curled?.(iso);
    }
  }

  public reset(): void {
    for (const j of this.jellyfish) j.reset();
    for (const a of this.anglers) a.reset();
    for (const r of this.rocks) r.reset();
    for (const iso of this.isopods) iso.reset();
    this.flashes.length = 0;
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
