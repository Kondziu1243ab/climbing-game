import gsap from 'gsap';

type Animation = gsap.core.Tween | gsap.core.Timeline;

/**
 * Clock for world animations (plan 03, H6, §2.2).
 *
 * GSAP runs on its own ticker, separate from the game's fixed step, so a plain `gsap.to` keeps
 * playing while the game is frozen (freeze-frame tips, debug pause). World animations (doors,
 * scientists, station lights, camera zoom, scripted effects) therefore live in one paused GSAP
 * timeline that the scene moves forward itself, by the frame time, only while the world runs.
 *
 * UI animations (HUD, bubbles, menus) stay on GSAP's global timeline: real time, always running.
 *
 * Usage: `clock.add(gsap.to(target, vars))` moves a new tween or timeline onto this clock, starting
 * now. `gsap.killTweensOf` keeps working on it.
 */
export class AnimClock {
  /** Parent of every world animation; never plays on its own. */
  public readonly timeline: gsap.core.Timeline;
  /** World time this clock has advanced, in seconds. */
  private now = 0;
  private stopped = false;

  constructor() {
    this.timeline = gsap.timeline({ paused: true, autoRemoveChildren: true });
  }

  public get time(): number {
    return this.now;
  }

  public get paused(): boolean {
    return this.stopped;
  }

  /** Paused clocks ignore `advance` (the frame of a freeze-frame tip). */
  public setPaused(paused: boolean): void {
    this.stopped = paused;
  }

  /** Moves an animation onto this clock, starting now (its own `delay` still applies). */
  public add<T extends Animation>(animation: T): T {
    this.timeline.add(animation, this.now);
    return animation;
  }

  /** Shorthand for `add(gsap.to(target, vars))`. */
  public to(target: gsap.TweenTarget, vars: gsap.TweenVars): gsap.core.Tween {
    return this.add(gsap.to(target, vars));
  }

  /** Shorthand for `add(gsap.fromTo(target, from, to))`. */
  public fromTo(target: gsap.TweenTarget, from: gsap.TweenVars, to: gsap.TweenVars): gsap.core.Tween {
    return this.add(gsap.fromTo(target, from, to));
  }

  /** A new timeline on this clock, starting now. */
  public sequence(vars?: gsap.TimelineVars): gsap.core.Timeline {
    return this.add(gsap.timeline(vars));
  }

  /** Moves world time forward by `dt` seconds of real frame time (no-op while paused). */
  public advance(dt: number): void {
    if (this.stopped || dt <= 0) return;
    this.now += dt;
    this.timeline.totalTime(this.now);
  }

  /** Active animations on this clock (finished ones are removed automatically). */
  public activeCount(): number {
    return this.timeline.getChildren(true, true, true).length;
  }

  /** Kills every animation on the clock without reverting what they changed. */
  public clear(): void {
    this.timeline.clear();
  }

  public destroy(): void {
    this.timeline.kill();
  }
}
