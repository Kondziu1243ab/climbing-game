/**
 * The wreck shaking itself apart (plan 11; before that the moray struck it): once started, a rumble
 * (`telegraph`, dust falls where something will drop) and then a strike, every `period` seconds.
 * Each strike breaks the quake floors, drops the quake scrap and starts the quake platforms near
 * the hero (the runtime does that). No countdown: the pressure is the world changing around you.
 */
export interface QuakeDef {
  /** Seconds between strikes (Normal). */
  period: number;
  /** Seconds of rumble before each strike. */
  telegraph: number;
  /** Only things within this distance (world Y) of the hero react to a strike. */
  range: number;
}

export type QuakePhase = 'off' | 'calm' | 'rumble';

export const DEFAULT_QUAKE: QuakeDef = { period: 7, telegraph: 1.1, range: 650 };

export class Quakes {
  public phase: QuakePhase = 'off';
  /** Seconds to the next strike. */
  public next = 0;
  /** Strikes since the start (views and tests). */
  public strikes = 0;
  /** How fast the time between strikes runs (1 = as defined; the collapsing wreck raises it). */
  public pace = 1;
  private readonly period: number;

  /** `speedMultiplier`: difficulty (Easy < 1 → strikes come more rarely). */
  constructor(public readonly def: QuakeDef = DEFAULT_QUAKE, speedMultiplier = 1) {
    this.period = def.period / Math.min(1.3, Math.max(0.7, speedMultiplier));
  }

  /** 0..1 through the rumble (0 when calm or off). */
  public get rumble(): number {
    return this.phase === 'rumble' ? 1 - this.next / this.def.telegraph : 0;
  }

  /** Starts the strikes; `strikeNow` makes the first one come after only the rumble. */
  public start(strikeNow = false): void {
    if (this.phase !== 'off' && !strikeNow) return;
    this.next = strikeNow ? this.def.telegraph : this.period;
    this.phase = strikeNow ? 'rumble' : 'calm';
  }

  public stop(): void {
    this.phase = 'off';
    this.next = 0;
  }

  /** Advances; true on the step a strike lands. */
  public update(dt: number): boolean {
    if (this.phase === 'off') return false;
    this.next -= dt * this.pace;
    if (this.phase === 'calm' && this.next <= this.def.telegraph) this.phase = 'rumble';
    if (this.next > 0) return false;
    this.strikes++;
    this.next += this.period;
    this.phase = this.next <= this.def.telegraph ? 'rumble' : 'calm';
    return true;
  }

  public reset(): void {
    this.stop();
    this.strikes = 0;
    this.pace = 1;
  }
}
