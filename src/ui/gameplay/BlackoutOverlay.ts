import gsap from 'gsap';
import { Container, FillGradient, Graphics } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';

/** Radius of the clear circle of the octopus's own bioluminescence (world px). */
const LIGHT_RADIUS = 130;
/** Big enough to cover the whole screen around the player at any zoom. */
const COVER = 2600;
/** Max darkness: geometry stays faintly visible so wall edges remain readable. */
const MAX_DARKNESS = 0.82;

/**
 * Blackout (Level 1 §3.13): darkens the world except for a soft circle of the octopus's own light.
 * World-space, follows the player. Hazards and pickups draw above it (they glow on their own).
 */
export class BlackoutOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly gradient: FillGradient;
  private readonly state = { darkness: 0 };
  private active = false;

  /** @param clock world animation clock (the lamps freeze with the world). */
  constructor(private readonly clock: AnimClock) {
    super();
    this.gradient = new FillGradient({
      type: 'radial',
      center: { x: 0.5, y: 0.5 },
      innerRadius: 0,
      outerCenter: { x: 0.5, y: 0.5 },
      outerRadius: 0.5,
      colorStops: [
        { offset: 0, color: 'rgba(0,0,0,0)' },
        { offset: 0.55, color: 'rgba(0,0,0,0.1)' },
        { offset: 1, color: 'rgba(0,0,0,1)' },
      ],
    });
    this.shade
      .rect(-COVER, -COVER, COVER * 2, COVER * 2)
      .fill({ color: 0x000000 })
      .circle(0, 0, LIGHT_RADIUS)
      .cut()
      .circle(0, 0, LIGHT_RADIUS)
      .fill(this.gradient);
    this.addChild(this.shade);
    this.alpha = 0;
    this.visible = false;
  }

  public get isActive(): boolean {
    return this.active;
  }

  /**
   * @param reducedFlashes smooth fade instead of flickering lamps (accessibility).
   * @param instant jump to the end state (restarts).
   */
  public setActive(active: boolean, reducedFlashes = false, instant = false): void {
    if (active === this.active && !instant) return;
    this.active = active;
    gsap.killTweensOf(this.state);
    if (instant) {
      this.state.darkness = active ? MAX_DARKNESS : 0;
      this.visible = active;
      return;
    }
    if (active) {
      this.visible = true;
      if (reducedFlashes) {
        this.clock.to(this.state, { darkness: MAX_DARKNESS, duration: 1, ease: 'sine.inOut' });
      } else {
        // Lamps flicker harder and harder, then go out.
        this.clock
          .sequence()
          .to(this.state, { darkness: 0.5, duration: 0.08 })
          .to(this.state, { darkness: 0.1, duration: 0.1 })
          .to(this.state, { darkness: 0.65, duration: 0.07 }, '+=0.15')
          .to(this.state, { darkness: 0.2, duration: 0.08 })
          .to(this.state, { darkness: 0.75, duration: 0.06 }, '+=0.1')
          .to(this.state, { darkness: 0.45, duration: 0.06 })
          .to(this.state, { darkness: MAX_DARKNESS, duration: 0.25 });
      }
    } else {
      this.clock.to(this.state, {
        darkness: 0,
        duration: reducedFlashes ? 0.8 : 0.35,
        ease: 'power2.out',
        onComplete: () => {
          this.visible = false;
        },
      });
    }
  }

  /** Call every frame with the player's world position. */
  public sync(x: number, y: number): void {
    this.position.set(x, y);
    this.alpha = this.state.darkness;
  }

  public override destroy(): void {
    gsap.killTweensOf(this.state);
    this.gradient.destroy();
    super.destroy({ children: true });
  }
}
