import gsap from 'gsap';
import { Graphics } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';
import type { AudioManager } from '../../audio/AudioManager';
import type { WorldVfx } from '../../vfx/WorldVfx';

/**
 * Screen effects of the level script that are shared by every level: the full-screen black of the
 * lights flicker and the finale fade, the lights dip, a column of bubbles and bullet-time sound.
 * Everything runs on the world clock, so it freezes with the world.
 */
export class ScriptEffects {
  /** Full-screen black (or the colour of a finale) used by the lights flicker and the finale fade. */
  public readonly fade = new Graphics();
  public readonly state = { flicker: 0, fade: 0 };

  constructor(
    private readonly clock: AnimClock,
    private readonly audio: AudioManager,
    private readonly vfx: WorldVfx,
  ) {
    this.fade.alpha = 0;
    this.fade.tint = 0x000000;
  }

  /** How dark the lights are dipped now (0–1): art lighting dims with it. */
  public get lightDip(): number {
    return this.state.flicker;
  }

  public layout(width: number, height: number): void {
    this.fade.clear().rect(0, 0, width, height).fill({ color: 0xffffff });
  }

  /** Per frame: the black covers the flicker or the fade, whichever is stronger. */
  public update(): void {
    this.fade.alpha = Math.max(this.state.flicker, this.state.fade);
  }

  /** Fades the screen to black over `duration` (finale). */
  public fadeOut(duration: number, color = 0x000000): void {
    this.fade.tint = color;
    this.clock.to(this.state, { fade: 1, duration, ease: 'power1.in' });
  }

  /** A level without an outro cutscene fades out in the middle of the outro time. */
  public fadeOutroFallback(duration: number): void {
    this.fade.tint = 0x000000;
    this.clock.to(this.state, { fade: 1, duration: duration * 0.4, delay: duration * 0.3, ease: 'power1.in' });
  }

  /** The station lights dip (prologue tremor); a soft dim when reduced motion is preferred. */
  public flickerLights(): void {
    gsap.killTweensOf(this.state, 'flicker');
    const tl = this.clock.sequence();
    if (prefersReducedMotion()) {
      tl.to(this.state, { flicker: 0.45, duration: 0.3 }).to(this.state, { flicker: 0, duration: 0.5 });
      return;
    }
    tl.to(this.state, { flicker: 0.7, duration: 0.05 })
      .to(this.state, { flicker: 0.15, duration: 0.08 })
      .to(this.state, { flicker: 0.6, duration: 0.05 }, '+=0.1')
      .to(this.state, { flicker: 0.5, duration: 0.25 })
      .to(this.state, { flicker: 0, duration: 0.3 });
  }

  /** A column of rising bubbles (the tank lid pops, plan 03, L7): a fast core and a wider, slower spray. */
  public burstBubbles(x: number, y: number): void {
    const scale = prefersReducedMotion() ? 0.5 : 1;
    this.vfx.bubbles(x, y + 6, Math.round(18 * scale), 1.25, 0, -140, 22);
    this.vfx.bubbles(x, y + 10, Math.round(14 * scale), 0.8, 0, -70, 55);
  }

  /** Bullet-time sound: a whoosh in, music muffled, a whoosh out when time speeds up again. */
  public bulletTime(duration: number): void {
    const audio = this.audio;
    audio.playSfx('bullet_in');
    audio.setMuffle(0.08);
    this.clock.sequence().call(
      () => {
        audio.playSfx('bullet_out');
        audio.setMuffle(1);
      },
      [],
      duration,
    );
  }

  /** A script restart: lights and fade back to normal. */
  public reset(): void {
    gsap.killTweensOf(this.state);
    this.state.flicker = 0;
    this.state.fade = 0;
    this.fade.tint = 0x000000;
  }
}
