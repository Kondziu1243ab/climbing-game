import gsap from 'gsap';
import { Container, Graphics, Text, type Application, type Ticker } from 'pixi.js';
import { FrameStats, type FrameSummary } from './frameStats';

/** Runs before every other ticker listener (the event system uses 50). */
const FIRST_PRIORITY = 100;
/** Runs after the render (-25) and post-render utilities (-50). */
const LAST_PRIORITY = -100;
/** Overlay refresh rate: a `Text` redraw twice a second is cheap enough. */
const REFRESH_S = 0.5;

export interface PerfCounts {
  /** Every container in the stage tree. */
  objects: number;
  /** Containers that would be drawn (visible and renderable, all ancestors too). */
  drawn: number;
  /** GPU textures the renderer currently manages (WebGL only; -1 when unknown). */
  textures: number;
  /** Active GSAP tweens and timelines (nested ones included). */
  tweens: number;
}

export interface PerfSnapshot extends FrameSummary, PerfCounts {
  renderer: string;
  resolution: number;
  screen: { width: number; height: number };
}

/**
 * Performance monitor (plan 03, H1): frame times and object counts of the running app.
 *
 * Measures every frame with two ticker listeners, the first before all others and the last after
 * the render, so `cpuMs` covers the whole frame's JS work. The overlay (key `F` in debug builds)
 * shows FPS, p50 / p95 / max frame and CPU times, hitches and counts; `window.__perf` gives the same
 * data to the `npm run perf` script.
 */
export class PerfMonitor {
  public readonly overlay = new Container();
  private readonly stats = new FrameStats(600);
  private readonly bg = new Graphics();
  private readonly label = new Text({
    text: '',
    style: { fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: 10, fill: 0xe2e8f0, lineHeight: 13 },
  });
  /** Extra line for the overlay (quality preset). */
  public info: (() => string) | null = null;
  private frameStart = 0;
  private sinceRefresh = 0;

  constructor(private readonly app: Application) {
    this.overlay.visible = false;
    this.overlay.eventMode = 'none';
    this.overlay.addChild(this.bg, this.label);
    this.label.position.set(6, 5);
    app.ticker.add(this.onFrameStart, this, FIRST_PRIORITY);
    app.ticker.add(this.onFrameEnd, this, LAST_PRIORITY);
  }

  public get visible(): boolean {
    return this.overlay.visible;
  }

  public setVisible(visible: boolean): void {
    this.overlay.visible = visible;
    if (visible) this.refresh();
  }

  /** Starts a new measurement window. */
  public reset(): void {
    this.stats.reset();
  }

  /** Frame statistics alone (cheap: no scene walk). */
  public frameSummary(): FrameSummary {
    return this.stats.summary();
  }

  public snapshot(): PerfSnapshot {
    const renderer = this.app.renderer;
    return {
      ...this.stats.summary(),
      ...this.counts(),
      renderer: renderer.name,
      resolution: renderer.resolution,
      screen: { width: this.app.screen.width, height: this.app.screen.height },
    };
  }

  public counts(): PerfCounts {
    let objects = 0;
    let drawn = 0;
    const walk = (node: Container, shown: boolean): void => {
      objects++;
      const visible = shown && node.visible && node.renderable;
      if (visible) drawn++;
      for (const child of node.children) walk(child, visible);
    };
    walk(this.app.stage, true);
    const textures = (this.app.renderer.texture as { managedTextures?: readonly unknown[] }).managedTextures;
    return {
      objects,
      drawn,
      textures: textures ? textures.length : -1,
      tweens: gsap.globalTimeline.getChildren(true, true, true).length,
    };
  }

  private onFrameStart(): void {
    this.frameStart = performance.now();
  }

  private onFrameEnd(ticker: Ticker): void {
    // `elapsedMS` is the real time since the previous frame (not capped by `minFPS`).
    this.stats.push(ticker.elapsedMS, performance.now() - this.frameStart);
    if (!this.overlay.visible) return;
    this.sinceRefresh += ticker.elapsedMS / 1000;
    if (this.sinceRefresh >= REFRESH_S) this.refresh();
  }

  private refresh(): void {
    this.sinceRefresh = 0;
    const s = this.snapshot();
    const f = (v: number) => v.toFixed(1).padStart(5);
    this.label.text = [
      `${s.fps.toFixed(0).padStart(3)} fps   ${s.renderer} ×${s.resolution}`,
      `frame ${f(s.frameP50)} ${f(s.frameP95)} ${f(s.frameMax)}`,
      `cpu   ${f(s.cpuP50)} ${f(s.cpuP95)} ${f(s.cpuMax)}`,
      `      p50   p95   max   ms`,
      `hitch ${s.spikes}  tween ${s.tweens}  tex ${s.textures}`,
      `obj   ${s.objects}  drawn ${s.drawn}`,
      ...(this.info ? [this.info()] : []),
    ].join('\n');
    const w = this.label.width + 12;
    const h = this.label.height + 10;
    this.bg.clear().roundRect(0, 0, w, h, 6).fill({ color: 0x020617, alpha: 0.82 });
    this.overlay.position.set(Math.max(0, this.app.screen.width - w - 6), Math.max(6, this.app.screen.height - h - 6));
  }
}
