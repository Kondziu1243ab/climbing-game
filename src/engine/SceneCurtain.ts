import gsap from 'gsap';
import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';

const DURATION = 0.6;
const BUBBLES = 70;
/** Height of the band of bubbles that sweeps the old scene away. */
const BAND = 260;
const FOAM = 0xdff6ff;

const hash = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Between scenes (plan 14 §4.1): the picture of the scene being left stays on top of the new one
 * and a rising wall of bubbles wipes it away. The new scene is already running underneath, so
 * nothing waits for the curtain; taps are swallowed while it moves. Reduced motion: a crossfade.
 */
export class SceneCurtain extends Container {
  private readonly picture: Sprite;
  private readonly cut = new Graphics();
  private readonly bubbles = new Graphics();
  private readonly state = { k: 0 };
  private readonly tween: gsap.core.Tween;

  constructor(
    private readonly old: Texture,
    width: number,
    height: number,
    done: () => void,
  ) {
    super();
    this.eventMode = 'static';
    this.picture = new Sprite({ texture: old, width, height });
    this.addChild(this.picture, this.cut, this.bubbles);
    const still = prefersReducedMotion();
    if (!still) this.picture.mask = this.cut;
    const draw = () => {
      const k = this.state.k;
      if (still) {
        this.picture.alpha = 1 - k;
        return;
      }
      // The front travels from below the screen to above it.
      const front = height + BAND / 2 - k * (height + BAND);
      this.cut.clear().rect(0, 0, width, Math.max(0, front)).fill({ color: 0xffffff });
      const g = this.bubbles.clear();
      for (let i = 0; i < BUBBLES; i++) {
        const r = 6 + hash(i) * 22;
        const x = hash(i + 7) * width + Math.sin(k * 9 + i) * 8;
        const y = front + (hash(i + 3) - 0.5) * BAND;
        g.circle(x, y, r).fill({ color: FOAM, alpha: 0.35 }).stroke({ width: 1.5, color: 0xffffff, alpha: 0.8 });
        g.circle(x - r * 0.3, y - r * 0.3, r * 0.2).fill({ color: 0xffffff, alpha: 0.9 });
      }
    };
    draw();
    this.tween = gsap.to(this.state, { k: 1, duration: DURATION, ease: 'sine.inOut', onUpdate: draw, onComplete: done });
  }

  /** Takes the curtain down and frees the picture. */
  public finish(): void {
    this.tween.kill();
    this.removeFromParent();
    this.destroy({ children: true });
    this.old.destroy(true);
  }
}
