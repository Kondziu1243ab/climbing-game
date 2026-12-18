import { Container, Sprite } from 'pixi.js';
import type { TextureFactory } from '../../art/TextureFactory';
import { uiTextures } from '../../art/uiTextures';
import type { Vec2 } from '../../physics/types';

/** Dots flow along the path at this many points per second. */
const FLOW = 2.2;

/**
 * Trajectory in the target graphics (plan 03, O2): glowing dots that flow from the hero along the
 * predicted path, shrinking and fading toward its end, where a ring marks the landing point.
 * World space, the `aim` slot; `TrajectoryDots` is the greybox.
 */
export class TrajectoryArt extends Container {
  private readonly dots: Sprite[] = [];
  private readonly ring: Sprite;
  private time = 0;

  constructor(textures: TextureFactory, count: number) {
    super({ label: 'trajectory-art' });
    const t = uiTextures(textures);
    for (let i = 0; i < count; i++) {
      const dot = new Sprite({ texture: t.aimDot, anchor: 0.5, blendMode: 'add' });
      this.dots.push(dot);
      this.addChild(dot);
    }
    this.ring = new Sprite({ texture: t.aimRing, anchor: 0.5 });
    this.addChild(this.ring);
    this.renderable = false;
  }

  /** @param reduced no flow and no ring pulse (reduced motion). */
  public show(points: readonly Vec2[], color: number, dt: number, reduced: boolean): void {
    this.renderable = points.length > 1;
    if (!this.renderable) return;
    this.time += dt;
    const phase = reduced ? 0 : (this.time * FLOW) % 1;
    const last = points.length - 1;
    for (let i = 0; i < this.dots.length; i++) {
      const dot = this.dots[i];
      const s = i + phase;
      dot.visible = s < last;
      if (!dot.visible) continue;
      const a = points[Math.floor(s)];
      const b = points[Math.floor(s) + 1];
      const f = s - Math.floor(s);
      dot.position.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      const k = s / last;
      dot.scale.set(1 - k * 0.55);
      // Fade in from the hero, out toward the end.
      dot.alpha = Math.min(1, s * 1.5) * (1 - k * 0.6);
      dot.tint = color;
    }
    const end = points[last];
    this.ring.position.set(end.x, end.y);
    this.ring.tint = color;
    const pulse = reduced ? 0 : Math.sin(this.time * 6);
    this.ring.scale.set(0.8 + 0.08 * pulse);
    this.ring.alpha = 0.55 + 0.15 * pulse;
  }

  public hide(): void {
    this.renderable = false;
  }
}
