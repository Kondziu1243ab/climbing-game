import { Container, Graphics, Rectangle, Sprite } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import { HAZARD_PALETTE } from '../../art/palette';
import type { TextureFactory } from '../../art/TextureFactory';

/** Depth of the edge glow, as a share of the shorter screen side. */
const EDGE = 0.22;
const PEAK = 0.6;
const PEAK_REDUCED = 0.25;
const HOLD_S = 0.08;
const FADE_S = 0.45;

/**
 * Hit flash (plan 03, M5): the screen edges glow red for a moment when the hero is hurt (blue-white
 * for an electric shock). No full-screen flash; with reduced motion it is softer and never blinks.
 * Runs on the world clock, so it freezes with the rest of the world.
 */
export class HitFlash {
  public readonly container = new Container({ label: 'hit-flash' });
  private readonly bands: Sprite[];
  private readonly state = { alpha: 0 };

  public constructor(
    textures: TextureFactory,
    private readonly clock: AnimClock,
  ) {
    // Alpha 1 at the top to 0 at the bottom (a soft edge band, turned for each screen side).
    const gradient = textures.bake('fx/edge-gradient', () => {
      const g = new Graphics();
      for (let i = 0; i < 32; i++) g.rect(0, i * 4, 8, 4).fill({ color: 0xffffff, alpha: 1 - i / 31 });
      return g;
    }, new Rectangle(0, 0, 8, 128));
    this.bands = [0, 1, 2, 3].map(() => new Sprite({ texture: gradient }));
    this.container.addChild(...this.bands);
    this.container.alpha = 0;
    this.container.visible = false;
  }

  public layout(width: number, height: number): void {
    const d = Math.min(width, height) * EDGE;
    const [top, bottom, left, right] = this.bands;
    top.position.set(0, 0);
    top.setSize(width, d);
    // Bottom: flipped vertically.
    bottom.position.set(0, height);
    bottom.setSize(width, d);
    bottom.scale.y *= -1;
    // Sides: the gradient turned on its side (its top along the screen edge).
    left.rotation = -Math.PI / 2;
    left.position.set(0, height);
    left.setSize(height, d);
    right.rotation = Math.PI / 2;
    right.position.set(width, 0);
    right.setSize(height, d);
  }

  public play(electric: boolean, reduced: boolean): void {
    const tint = electric ? HAZARD_PALETTE.electric : HAZARD_PALETTE.ledDanger;
    for (const b of this.bands) b.tint = tint;
    this.clock.timeline.killTweensOf(this.state);
    this.state.alpha = reduced ? PEAK_REDUCED : PEAK;
    this.clock.to(this.state, { alpha: 0, delay: HOLD_S, duration: reduced ? FADE_S * 1.5 : FADE_S, ease: 'sine.in' });
  }

  public update(): void {
    this.container.alpha = this.state.alpha;
    this.container.visible = this.state.alpha > 0.01;
  }

  public reset(): void {
    this.clock.timeline.killTweensOf(this.state);
    this.state.alpha = 0;
    this.update();
  }

  public destroy(): void {
    this.reset();
    this.container.destroy({ children: true });
  }
}
