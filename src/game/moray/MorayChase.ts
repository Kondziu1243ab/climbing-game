import type { HuntedLights } from './lightHunt';
import { MorayBurrows, type BurrowDef } from './MorayBurrows';
import { MORAY as M, type MorayTuning } from './morayConstants';

/** The chase up the canyon: burrows on both walls, used only once the moray has swum up to them. */
export interface MorayChaseDef {
  id: string;
  burrows: BurrowDef[];
  /** Inner faces of the canyon walls. */
  left: number;
  right: number;
  /** The moray never follows above this Y. */
  top: number;
}

/** `waiting`: awake, but it only starts at the hero's first shot. */
export type MorayChaseState = 'asleep' | 'waiting' | 'running' | 'over';

/**
 * The chase of the Lair (plan 13 §3.1). No wall of death: the moray swims up a tunnel behind the
 * rock (`trail`), just below the hero, and strikes from the burrows it has reached — or through the
 * bare rock where none is near. A quick hero
 * leaves them behind; a slow one has them right underneath, and shorter pauses between the strikes.
 */
export class MorayChase {
  public state: MorayChaseState = 'asleep';
  /** Y of the moray in its tunnel. */
  public trail = 0;
  /** Px between the hero and the moray. */
  public gap: number = M.CHASE_FAR;
  public readonly brain: MorayBurrows;

  constructor(
    public readonly def: MorayChaseDef,
    private readonly tuning: MorayTuning,
  ) {
    this.brain = new MorayBurrows(`moray-chase-${def.id}`, def, tuning, {
      reachY: M.CHASE_REACH_Y,
      usable: (b) => b.y >= this.trail - M.CHASE_AT_BURROW,
      pauseS: () => this.pauseS(),
      // No hole below the hero (the bottom of the canyon, a long stretch between two): the rock
      // itself bursts where the moray swims, so there is no spot to stand on for ever.
      breakout: (seen) =>
        Math.abs(this.trail - seen.y) <= M.CHASE_REACH_Y ? { x: seen.x < (def.left + def.right) / 2 ? def.left : def.right, y: this.trail } : null,
    });
  }

  public get running(): boolean {
    return this.state === 'running';
  }

  public wake(): void {
    if (this.state === 'asleep') this.state = 'waiting';
  }

  /** True when this shot started the chase. */
  public onLaunch(heroY: number): boolean {
    if (this.state !== 'waiting') return false;
    this.state = 'running';
    this.trail = heroY + M.CHASE_FAR;
    return true;
  }

  public leave(): void {
    if (this.state === 'asleep') return;
    this.state = 'over';
    this.brain.reset();
  }

  public update(dt: number, lights: HuntedLights): void {
    if (!this.running) return;
    const heroY = lights.hero.y;
    const speed = (this.trail - heroY > M.CHASE_FAR ? M.CHASE_CATCH_UP : M.CHASE_SPEED) * this.tuning.chase;
    this.trail = Math.max(this.trail - speed * dt, heroY + M.CHASE_NEAR, this.def.top);
    this.gap = this.trail - heroY;
    this.brain.update(dt, lights);
  }

  public reset(): void {
    this.state = 'asleep';
    this.gap = M.CHASE_FAR;
    this.brain.reset();
  }

  private pauseS(): number {
    const u = Math.min(1, Math.max(0, (this.gap - M.CHASE_NEAR) / (M.CHASE_FAR - M.CHASE_NEAR)));
    return M.CHASE_PAUSE_NEAR + (M.CHASE_PAUSE_FAR - M.CHASE_PAUSE_NEAR) * u;
  }
}
