import type { Vec2 } from '../../physics/types';
import { MORAY as M, type MorayTuning } from './morayConstants';

export interface GlowSurroundings {
  /** The moray hunts here: elsewhere the hero may rest as long as they like. */
  hunted: boolean;
  /** In a hide: the glow still grows, only slower. */
  hidden: boolean;
  /** In sunlight or a safe bay: it stands still. */
  safe: boolean;
}

/**
 * "Do not stand still" (plan 13 §3.1): while the moray hunts, a hero staying around one place glows
 * ever brighter; at full glow it attacks at once. Hopping on the spot does not help, moving on does.
 * One for burrows, the chase and the arena. Pure logic.
 */
export class GlowUp {
  private readonly anchor: Vec2 = { x: 0, y: 0 };
  private anchored = false;
  private time = 0;

  constructor(private readonly tuning: MorayTuning) {}

  /** Seconds of staying until the full glow. */
  public get fullS(): number {
    return this.tuning.glowS;
  }

  /** 0 (calm) .. 1 (full glow). */
  public get level(): number {
    const from = this.fullS * M.GLOW_CALM_SHARE;
    return Math.min(1, Math.max(0, (this.time - from) / (this.fullS - from)));
  }

  public get full(): boolean {
    return this.time >= this.fullS;
  }

  public update(dt: number, hero: Vec2, attached: boolean, around: GlowSurroundings): void {
    const away = !around.hunted || !this.anchored || Math.hypot(hero.x - this.anchor.x, hero.y - this.anchor.y) > M.GLOW_ANCHOR_R;
    if (away) {
      this.time = Math.max(0, this.time - (dt * this.fullS) / M.GLOW_FADE_S);
      if (attached && around.hunted) {
        this.anchor.x = hero.x;
        this.anchor.y = hero.y;
        this.anchored = true;
        this.time = 0;
      }
      return;
    }
    if (around.safe) return;
    this.time = Math.min(this.fullS, this.time + dt * (around.hidden ? M.GLOW_HIDDEN_RATE : 1));
  }

  public reset(): void {
    this.anchored = false;
    this.time = 0;
  }
}
