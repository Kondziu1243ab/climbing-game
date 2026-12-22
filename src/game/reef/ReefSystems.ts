import type { PhysicsWorld } from '../../physics/PhysicsWorld';
import type { Collider, StreamForceZone, Vec2 } from '../../physics/types';
import type { LevelDef } from '../level/LevelDef';
import { CrackedRoof } from '../moray/CrackedRoof';
import { GlowUp } from '../moray/GlowUp';
import { crossing, grow, inside } from '../moray/lanes';
import type { HuntedLights } from '../moray/lightHunt';
import { MorayBurrows, type BurrowPhase } from '../moray/MorayBurrows';
import { MorayChase } from '../moray/MorayChase';
import { MORAY as M, morayTuning, type MorayTuning } from '../moray/morayConstants';
import { MorayHunter } from '../moray/MorayHunter';
import type { CrumbleFloor } from '../wreck/CrumbleFloor';
import { BubbleZone } from './BubbleZone';
import { ClamCatapult } from './ClamCatapult';
import { inHide } from './HideZone';
import { Pufferfish } from './Pufferfish';
import { puffHoldS } from './reefConstants';
import { RideAnimal } from './RideAnimal';
import { streamZone } from './streams';

/** Moments the scene answers with sound, shakes and screen effects. */
export type ReefEventKind =
  | 'burrowEyes'
  | 'burrowStrike'
  | 'morayAim'
  | 'morayLunge'
  | 'chaseStarted'
  | 'crackBroken'
  | 'roofBroken'
  | 'roarWarn'
  | 'roar'
  | 'bubblesComing'
  | 'bubblesOn'
  | 'glowing'
  | 'glowFull'
  | 'puffed'
  | 'clamFired'
  | 'rideBoarded';

export interface ReefEvents {
  event?(kind: ReefEventKind, at: Vec2): void;
}

/** What the reef reads from the rest of the simulation. */
export interface ReefWorld {
  /** Ink flashes alive now (they belong to `TrenchSystems`). */
  flashes(): readonly { x: number; y: number; age: number }[];
  /** Ledges the moray may break. */
  crumbles(): readonly CrumbleFloor[];
}

/** The jaws' effect on a bitten hero. */
export interface Bite {
  /** Ends the attempt at once. */
  lethal: boolean;
  /** The chase: thrown up the canyon instead of away from the jaws. */
  toss: Vec2 | null;
}

/**
 * Level 3's creatures, waters and hides (plan 13 §4), modelled on `TrenchSystems`: owned by
 * `GameplayRuntime` when the level defines any of them, which only forwards updates and events.
 */
export class ReefSystems {
  public readonly burrows: MorayBurrows[] = [];
  public readonly chases: MorayChase[] = [];
  public readonly hunters: MorayHunter[] = [];
  public readonly roof: CrackedRoof | null;
  public readonly glow: GlowUp;
  public readonly bubbles: BubbleZone[] = [];
  public readonly puffers: Pufferfish[] = [];
  public readonly clams: ClamCatapult[] = [];
  public readonly rides: RideAnimal[] = [];
  public readonly streams: StreamForceZone[] = [];
  /** The hero is in a hide right now. */
  public hidden = false;
  /** Scale of the hero's own light (dims in a hide, grows while they stand still). */
  public auraScale = 1;
  /** Seconds until the arena's bubbles carry (null = not coming). */
  private bubblesIn: number | null = null;
  private wasGlowing = false;
  private wasFull = false;
  /** Pushes for the runtime to apply to the hero after this step. */
  private launchVelocity: Vec2 | null = null;
  private shoveVelocity: Vec2 | null = null;
  private rider: RideAnimal | null = null;
  private readonly tuning: MorayTuning;

  constructor(
    private readonly level: LevelDef,
    physics: PhysicsWorld,
    private readonly world: ReefWorld,
    private readonly events: ReefEvents = {},
    difficultyRank = 1,
  ) {
    const moray = level.moray ?? {};
    this.tuning = morayTuning(difficultyRank);
    this.glow = new GlowUp(this.tuning);
    this.roof = moray.cracks?.length ? new CrackedRoof(moray.cracks) : null;
    (moray.burrows ?? []).forEach((def, i) => {
      const b = new MorayBurrows(`moray-burrows-${i}`, def, this.tuning);
      this.burrows.push(b);
      physics.addCollider(b.collider);
    });
    for (const def of moray.chases ?? []) {
      const c = new MorayChase(def, this.tuning);
      this.chases.push(c);
      physics.addCollider(c.brain.collider);
    }
    for (const def of moray.hunters ?? []) {
      const h = new MorayHunter(def, this.tuning, moray.brightZones, this.roof);
      this.hunters.push(h);
      physics.addCollider(h.collider);
    }
    (level.bubbles ?? []).forEach((def, i) => {
      const zone = new BubbleZone(def.id ?? `bubbles-${i}`, def);
      this.bubbles.push(zone);
      physics.addForceZone(zone.force);
    });
    (level.puffers ?? []).forEach((def, i) => {
      const p = new Pufferfish(`puffer-${i}`, def, puffHoldS(difficultyRank));
      this.puffers.push(p);
      physics.addCollider(p.collider);
    });
    (level.clams ?? []).forEach((def, i) => {
      const c = new ClamCatapult(`clam-${i}`, def);
      this.clams.push(c);
      physics.addCollider(c.collider);
    });
    (level.rides ?? []).forEach((def, i) => {
      const r = new RideAnimal(`ride-${i}`, def);
      this.rides.push(r);
      physics.addCollider(r.collider);
    });
    (level.streams ?? []).forEach((def, i) => {
      const s = streamZone(`stream-${i}`, def);
      this.streams.push(s);
      physics.addForceZone(s);
    });
  }

  public static wanted(level: LevelDef): boolean {
    return !!(level.hides?.length || level.moray || level.bubbles?.length || level.puffers?.length || level.clams?.length || level.rides?.length || level.streams?.length);
  }

  /** `dt` is world time: warnings stop with a pause and slow down with the aim's slow motion. */
  public update(dt: number, hero: Vec2, holding: boolean): void {
    const hide = (this.level.hides ?? []).find((h) => inHide(h, hero));
    this.hidden = !!hide;
    this.updateGlow(dt, hero, holding, !!hide?.safe);

    const lights: HuntedLights = { flashes: this.world.flashes(), hero, heroHidden: this.hidden, heroGlows: this.glow.full };
    for (const b of this.burrows) this.watchBurrows(b, () => b.update(dt, lights));
    for (const c of this.chases) this.watchBurrows(c.brain, () => c.update(dt, lights));
    this.roof?.update(dt);
    for (const h of this.hunters) this.updateHunter(h, dt, lights, holding);
    this.updateBubbles(dt);
    for (const p of this.puffers) if (p.update(dt, hero, lights.flashes)) this.emit('puffed', p.def);
  }

  /**
   * The animals swim and the clams tremble. `held` is what the hero holds on to; returns how far it
   * carried them. Called when the runtime moves its platforms.
   */
  public moveHolds(dt: number, held: Collider | null, hero: Vec2): Vec2 | null {
    let carried: Vec2 | null = null;
    const rider = this.rides.find((r) => r.collider === held) ?? null;
    if (rider && rider !== this.rider) this.emit('rideBoarded', rider.back);
    this.rider = rider;
    for (const r of this.rides) {
      r.update(dt, r === rider, hero, held !== null && !rider);
      if (r === rider) carried = r.delta;
    }
    for (const c of this.clams) {
      // Clinging to its underside is no seat.
      if (!c.update(dt, c.collider === held && hero.y < c.shape.y)) continue;
      this.launchVelocity = c.launch;
      this.emit('clamFired', c.def);
    }
    return carried;
  }

  /** A clam has just thrown the hero: their new velocity (once). */
  public takeLaunch(): Vec2 | null {
    const v = this.launchVelocity;
    this.launchVelocity = null;
    return v;
  }

  /** A roar has just shaken the hero off the rock: the push (once). */
  public takeShove(): Vec2 | null {
    const v = this.shoveVelocity;
    this.shoveVelocity = null;
    return v;
  }

  public onLaunch(hero: Vec2): void {
    for (const h of this.hunters) h.onLaunch();
    for (const c of this.chases) if (c.onLaunch(hero.y)) this.emit('chaseStarted', { x: hero.x, y: c.trail });
  }

  /** The script wakes a moray (free or chasing) or sends it away (`id` left out: all of them). */
  public wake(id?: string): void {
    for (const m of [...this.hunters, ...this.chases]) if (id === undefined || m.def.id === id) m.wake();
  }

  public leave(id?: string): void {
    for (const m of [...this.hunters, ...this.chases]) if (id === undefined || m.def.id === id) m.leave();
  }

  /** The script turns a stream on or off. */
  public setStream(id: string, on: boolean): void {
    for (const s of this.streams) if (s.id === id) s.enabled = on;
  }

  /** Whether gravity pulls up at a point. */
  public inBubbles(p: Vec2): boolean {
    return this.bubbles.some((b) => b.on && b.covers(p));
  }

  /** Whether a hazard is a moray's mouth, and what its bite does to a hero at `hero`. */
  public jaws(collider: Collider, hero: Vec2): Bite | null {
    if (this.hunters.some((h) => h.collider === collider)) return { lethal: this.tuning.lethal, toss: null };
    const chase = this.chases.find((c) => c.brain.collider === collider);
    if (chase) {
      const middle = (chase.def.left + chase.def.right) / 2;
      return { lethal: this.tuning.lethal, toss: { x: Math.max(-140, Math.min(140, (middle - hero.x) * 1.5)), y: -M.CHASE_TOSS } };
    }
    return this.burrows.some((b) => b.collider === collider) ? { lethal: false, toss: null } : null;
  }

  public reset(): void {
    this.hidden = false;
    this.auraScale = 1;
    this.bubblesIn = null;
    this.wasGlowing = false;
    this.wasFull = false;
    this.launchVelocity = null;
    this.shoveVelocity = null;
    this.rider = null;
    this.glow.reset();
    this.roof?.reset();
    for (const thing of [...this.burrows, ...this.chases, ...this.hunters, ...this.bubbles, ...this.puffers, ...this.clams, ...this.rides]) thing.reset();
    (this.level.streams ?? []).forEach((def, i) => (this.streams[i].enabled = !def.off));
  }

  private emit(kind: ReefEventKind, at: Vec2): void {
    this.events.event?.(kind, { x: at.x, y: at.y });
  }

  // ---------------------------------------------------------------------------
  // The hero's light
  // ---------------------------------------------------------------------------

  /** A moray hunts around the hero now (elsewhere, or while it waits or is stunned, they may rest). */
  private hunted(hero: Vec2): boolean {
    if (this.burrows.some((b) => b.def.burrows.some((o) => Math.abs(o.y - hero.y) <= M.BURROW_REACH_Y))) return true;
    if (this.chases.some((c) => c.running)) return true;
    return this.hunters.some((h) => ['circle', 'aim', 'lunge', 'recover', 'roar'].includes(h.state) && inside(h.def.water, hero));
  }

  private inSun(hero: Vec2): boolean {
    return [...(this.level.moray?.brightZones ?? []), ...(this.roof?.suns() ?? [])].some((z) => inside(z, hero));
  }

  private updateGlow(dt: number, hero: Vec2, holding: boolean, bay: boolean): void {
    const glow = this.glow;
    glow.update(dt, hero, holding, { hunted: this.hunted(hero), hidden: this.hidden, safe: bay || this.inSun(hero) });
    if (glow.level > 0 && !this.wasGlowing) this.emit('glowing', hero);
    if (glow.full && !this.wasFull) this.emit('glowFull', hero);
    this.wasGlowing = glow.level > 0;
    this.wasFull = glow.full;
    if (glow.full) for (const m of [...this.burrows, ...this.chases.map((c) => c.brain), ...this.hunters]) m.provoke();

    const aura = (this.hidden ? M.HIDDEN_AURA : 1) + (M.GLOW_AURA - 1) * glow.level;
    const step = (dt / M.HIDDEN_FADE_S) * (1 - M.HIDDEN_AURA);
    this.auraScale = aura < this.auraScale ? Math.max(aura, this.auraScale - step) : Math.min(aura, this.auraScale + step);
  }

  // ---------------------------------------------------------------------------
  // The moray
  // ---------------------------------------------------------------------------

  private watchBurrows(b: MorayBurrows, update: () => void): void {
    const before: BurrowPhase = b.phase;
    update();
    if (b.phase === before) return;
    if (b.phase === 'telegraph') this.emit('burrowEyes', b.head);
    else if (b.phase === 'strike') this.emit('burrowStrike', b.head);
    else if (b.phase === 'hold') this.biteLedges(b.from, b.target);
  }

  private updateHunter(h: MorayHunter, dt: number, lights: HuntedLights, holding: boolean): void {
    const before = h.state;
    const event = h.update(dt, lights);
    if (before === 'lunge' && h.state !== 'lunge' && event !== 'crack') this.biteLedges(h.lungeFrom, h.head);
    if (event === 'aim') this.emit('morayAim', h.head);
    else if (event === 'lunge') this.emit('morayLunge', h.head);
    else if (event === 'roarWarn' || event === 'roar') this.emit(event, h.head);
    else if (event === 'crack') {
      this.emit(this.roof?.allBroken ? 'roofBroken' : 'crackBroken', h.head);
      // With the roof every hold of the arena breaks: nothing stands in the way out.
      if (this.roof?.allBroken) for (const c of this.world.crumbles()) if (c.def.bite && c.def.backS !== undefined) c.bitten(M.ROOF_FALL_FUSE_S);
      if (this.roof?.lastLeft && this.arenaBubbles) {
        this.bubblesIn = M.BUBBLES_WARN_S;
        this.emit('bubblesComing', h.head);
      }
    }
    if (h.ring && holding && !this.inSun(lights.hero)) this.shoveVelocity ??= h.ring.shove(lights.hero);
  }

  /** Every breakable ledge in the way of the jaws cracks; in the arena never too many at once. */
  private biteLedges(from: Vec2, to: Vec2): void {
    const ledges = this.world.crumbles().filter((c) => c.def.bite);
    for (const ledge of ledges) {
      const s = ledge.collider.shape;
      if (s.kind !== 'rect' || ledge.state !== 'whole') continue;
      if (ledge.def.backS !== undefined && ledges.filter((c) => c.def.backS !== undefined && c.state !== 'whole').length >= M.BITE_MAX_DOWN) return;
      const near = grow(s, M.HEAD_R);
      if (inside(near, to) || crossing(near, from, to)) ledge.bitten(M.BITE_FUSE_S);
    }
  }

  // ---------------------------------------------------------------------------
  // Bubbles
  // ---------------------------------------------------------------------------

  private get arenaBubbles(): BubbleZone | null {
    const id = this.level.moray?.arenaBubbles;
    return (id && this.bubbles.find((b) => b.def.id === id)) || null;
  }

  private updateBubbles(dt: number): void {
    const zone = this.arenaBubbles;
    if (!zone || this.bubblesIn === null) return;
    this.bubblesIn -= dt;
    zone.warning = Math.min(1, 1 - this.bubblesIn / M.BUBBLES_WARN_S);
    if (this.bubblesIn > 0) return;
    this.bubblesIn = null;
    zone.warning = 0;
    zone.on = true;
    this.emit('bubblesOn', { x: zone.def.rect.x + zone.def.rect.w / 2, y: zone.def.rect.y + zone.def.rect.h });
  }
}
