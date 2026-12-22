import type { PhysicsWorld } from '../../physics/PhysicsWorld';
import type { Collider, Vec2 } from '../../physics/types';
import type { LevelDef } from '../level/LevelDef';
import { CrackedRoof } from '../moray/CrackedRoof';
import type { HuntedLights } from '../moray/lightHunt';
import { MorayBurrows } from '../moray/MorayBurrows';
import { MORAY as M, morayTuning, type MorayTuning } from '../moray/morayConstants';
import { MorayHunter } from '../moray/MorayHunter';
import { inHide } from './HideZone';

/** Moments the scene answers with sound and shakes. */
export type ReefEventKind = 'burrowEyes' | 'burrowStrike' | 'morayAim' | 'morayLunge' | 'crackBroken' | 'roofBroken';

export interface ReefEvents {
  event?(kind: ReefEventKind, at: Vec2): void;
}

/**
 * Level 3's creatures and hides (plan 13 §4), modelled on `TrenchSystems`: owned by
 * `GameplayRuntime` when the level defines any of them, which only forwards updates and events.
 */
export class ReefSystems {
  public readonly burrows: MorayBurrows[] = [];
  public readonly hunters: MorayHunter[] = [];
  public readonly roof: CrackedRoof | null;
  /** The hero is in a hide right now. */
  public hidden = false;
  /** Scale of the hero's own light (dims in a hide). */
  public auraScale = 1;
  private readonly tuning: MorayTuning;

  constructor(
    private readonly level: LevelDef,
    physics: PhysicsWorld,
    /** Ink flashes alive now (they belong to `TrenchSystems`). */
    private readonly flashes: () => readonly { x: number; y: number; age: number }[],
    private readonly events: ReefEvents = {},
    difficultyRank = 1,
  ) {
    const moray = level.moray ?? {};
    this.tuning = morayTuning(difficultyRank);
    this.roof = moray.cracks?.length ? new CrackedRoof(moray.cracks) : null;
    (moray.burrows ?? []).forEach((def, i) => {
      const b = new MorayBurrows(`moray-burrows-${i}`, def, this.tuning);
      this.burrows.push(b);
      physics.addCollider(b.collider);
    });
    for (const def of moray.hunters ?? []) {
      const h = new MorayHunter(def, this.tuning, moray.brightZones, this.roof);
      this.hunters.push(h);
      physics.addCollider(h.collider);
    }
  }

  public static wanted(level: LevelDef): boolean {
    return !!(level.hides?.length || level.moray);
  }

  /** `dt` is world time: warnings stop with a pause and slow down with the aim's slow motion. */
  public update(dt: number, hero: Vec2): void {
    this.hidden = (this.level.hides ?? []).some((h) => inHide(h, hero));
    const aura = this.hidden ? M.HIDDEN_AURA : 1;
    const step = (dt / M.HIDDEN_FADE_S) * (1 - M.HIDDEN_AURA);
    this.auraScale = aura < this.auraScale ? Math.max(aura, this.auraScale - step) : Math.min(aura, this.auraScale + step);

    const lights: HuntedLights = { flashes: this.flashes(), hero, heroHidden: this.hidden };
    for (const b of this.burrows) {
      const before = b.phase;
      b.update(dt, lights);
      if (b.phase === before) continue;
      if (b.phase === 'telegraph') this.events.event?.('burrowEyes', { ...b.head });
      else if (b.phase === 'strike') this.events.event?.('burrowStrike', { ...b.head });
    }
    this.roof?.update(dt);
    for (const h of this.hunters) {
      const event = h.update(dt, lights);
      if (event === 'aim') this.events.event?.('morayAim', { ...h.head });
      else if (event === 'lunge') this.events.event?.('morayLunge', { ...h.head });
      else if (event === 'crack') this.events.event?.(this.roof?.allBroken ? 'roofBroken' : 'crackBroken', { ...h.head });
    }
  }

  public onLaunch(): void {
    for (const h of this.hunters) h.onLaunch();
  }

  /** The script wakes a free moray or sends it away (`id` left out: all of them). */
  public wake(id?: string): void {
    for (const h of this.hunters) if (id === undefined || h.def.id === id) h.wake();
  }

  public leave(id?: string): void {
    for (const h of this.hunters) if (id === undefined || h.def.id === id) h.leave();
  }

  /** Whether a hazard is a moray's mouth, and whether its bite ends the attempt at once. */
  public jaws(collider: Collider): { lethal: boolean } | null {
    if (this.hunters.some((h) => h.collider === collider)) return { lethal: this.tuning.lethal };
    return this.burrows.some((b) => b.collider === collider) ? { lethal: false } : null;
  }

  public reset(): void {
    this.hidden = false;
    this.auraScale = 1;
    this.roof?.reset();
    for (const b of this.burrows) b.reset();
    for (const h of this.hunters) h.reset();
  }
}
