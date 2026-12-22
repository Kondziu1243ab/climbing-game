import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';

/** No two flashes closer than this (s). */
const FLASH_GAP_S = 2;
/** With reduced motion a flash is only this strong, and comes on softly. */
const SOFT_FLASH = 0.2;

export interface ScreenFxColors {
  sun: number;
  white: number;
  alarm: number;
}

/**
 * Full-screen light of Level 3 (plan 13 §5): the flash of sunlight through a broken crack, the white
 * flood of the garden's window, the red pulse of the moray's collar. Rare and short by design: at
 * most one flash in two seconds. On the world clock, so it stops with the world.
 */
export class ScreenFx {
  public readonly container = new Container();
  private readonly light = new Graphics();
  private readonly alarm = new Graphics();
  private readonly state = { light: 0, alarm: 0 };
  private lastFlash = -Infinity;
  private width = 0;
  private height = 0;

  constructor(
    private readonly clock: AnimClock,
    private readonly colors: ScreenFxColors,
  ) {
    this.container.eventMode = 'none';
    this.container.addChild(this.alarm, this.light);
  }

  /** Warm sunlight bursts in: `peak` 0..1, gone after `duration`. */
  public sunFlash(peak: number, duration: number): void {
    if (this.clock.time - this.lastFlash < FLASH_GAP_S) return;
    this.flood(this.colors.sun, peak, duration);
  }

  /** The screen fills with white that clears slowly (out of the dark into the garden). */
  public whiteOut(duration: number): void {
    this.flood(this.colors.white, 0.8, duration);
  }

  /** One red pulse: the moray's collar passes behind the rock. */
  public collarPulse(): void {
    if (prefersReducedMotion() || this.state.light > 0) return;
    gsap.killTweensOf(this.state, 'alarm');
    this.clock.sequence().to(this.state, { alarm: 0.12, duration: 0.1 }).to(this.state, { alarm: 0, duration: 0.2 });
  }

  public update(width: number, height: number): void {
    if (width !== this.width || height !== this.height) {
      this.width = width;
      this.height = height;
      this.light.clear().rect(0, 0, width, height).fill({ color: 0xffffff });
      this.alarm.clear().rect(0, 0, width, height).fill({ color: this.colors.alarm });
    }
    this.light.alpha = this.state.light;
    this.light.visible = this.state.light > 0.002;
    this.alarm.alpha = this.state.alarm;
    this.alarm.visible = this.state.alarm > 0.002;
  }

  /** A restart: the screen is clear at once. */
  public reset(): void {
    gsap.killTweensOf(this.state);
    this.state.light = 0;
    this.state.alarm = 0;
  }

  public destroy(): void {
    this.reset();
    this.container.destroy({ children: true });
  }

  private flood(color: number, peak: number, duration: number): void {
    this.lastFlash = this.clock.time;
    this.light.tint = color;
    gsap.killTweensOf(this.state, 'light');
    const soft = prefersReducedMotion();
    this.clock
      .sequence()
      .to(this.state, { light: soft ? Math.min(SOFT_FLASH, peak) : peak, duration: soft ? 0.3 : 0.05 })
      .to(this.state, { light: 0, duration, ease: 'power1.out' });
  }
}
