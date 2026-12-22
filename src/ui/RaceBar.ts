import { Container, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../app/fonts';
import { RACE_PALETTE as C, UI_PALETTE as P } from '../art/palette';

export type RacerKind = 'own' | 'leader';

export interface Racer {
  kind: RacerKind;
  /** Shown beside the marker for the first seconds of the run. */
  label: string;
  /** No recording behind it, only a steady pace: a hollow marker. */
  estimated: boolean;
}

const WIDTH = 6;
const EDGE = 12;
/** The labels go after this long, so they cover nothing during the climb. */
const LABEL_S = 6;
/** How quickly a marker glides to its height (1/s): a respawn slides, it does not blink. */
const GLIDE = 8;

/**
 * The race up the level: a thin bar on the right edge, start at the bottom and finish at the top,
 * with the hero's marker and those of the runs being raced. Heights only, not where they swam.
 */
export class RaceBar extends Container {
  private readonly rail = new Graphics();
  private readonly fill = new Graphics();
  private readonly hero = new Graphics();
  private racers: { mark: Graphics; label: Text; share: number }[] = [];
  private heroShare = 0;
  private top = 0;
  private length = 1;

  constructor() {
    super({ label: 'race-bar', eventMode: 'none', visible: false });
    this.hero.circle(0, 0, 6).fill({ color: C.hero }).stroke({ width: 2, color: P.text });
    this.addChild(this.rail, this.fill, this.hero);
  }

  public setRacers(racers: readonly Racer[]): void {
    for (const r of this.racers) {
      r.mark.destroy();
      r.label.destroy();
    }
    this.racers = racers.map(({ kind, label: text, estimated }) => {
      // An arrow head pointing at the rail from the left.
      const mark = new Graphics().poly([-5, 0, -15, -6, -15, 6]);
      if (estimated) mark.fill({ color: P.panel, alpha: 0.8 }).stroke({ width: 2, color: C[kind], join: 'round' });
      else mark.fill({ color: C[kind] }).stroke({ width: 1.5, color: P.panel, join: 'round' });
      const label = new Text({ text, style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '800', fill: C[kind], stroke: { color: P.panel, width: 3 } } });
      label.anchor.set(1, 0.5);
      label.x = -20;
      this.addChildAt(mark, this.getChildIndex(this.hero));
      this.addChildAt(label, this.getChildIndex(this.hero));
      return { mark, label, share: 0 };
    });
  }

  /** `shares`: how far up each racer is (0..1), in the order given to `setRacers`. */
  public update(dt: number, runTime: number, hero: number, shares: readonly number[]): void {
    const k = Math.min(1, dt * GLIDE);
    this.heroShare += (hero - this.heroShare) * k;
    const heroY = this.at(this.heroShare);
    this.hero.y = heroY;
    this.fill.y = heroY;
    this.fill.scale.y = Math.max(0.001, this.top + this.length - heroY);
    this.racers.forEach((r, i) => {
      r.share += ((shares[i] ?? 0) - r.share) * k;
      r.mark.y = r.label.y = this.at(r.share);
      r.label.alpha = Math.min(1, Math.max(0, LABEL_S - runTime));
      r.label.visible = r.label.alpha > 0;
    });
    // Level at the start: the two names would lie on each other.
    if (this.racers.length === 2) {
      const [a, b] = this.racers;
      if (Math.abs(a.label.y - b.label.y) < 14) {
        a.label.y += 7;
        b.label.y -= 7;
      }
    }
  }

  public layout(width: number, height: number, hudBottom: number): void {
    this.x = width - EDGE;
    this.top = hudBottom + 24;
    this.length = Math.max(60, height - 48 - this.top);
    this.rail
      .clear()
      .roundRect(-WIDTH / 2, this.top, WIDTH, this.length, WIDTH / 2)
      .fill({ color: P.panel, alpha: 0.65 })
      .stroke({ width: 1, color: P.pillStroke, alpha: 0.6 });
    // One px high, stretched to the hero.
    this.fill.clear().rect(-WIDTH / 2 + 1, 0, WIDTH - 2, 1).fill({ color: C.hero, alpha: 0.55 });
  }

  private at(share: number): number {
    return this.top + this.length * (1 - share);
  }

  public override destroy(): void {
    super.destroy({ children: true });
  }
}
