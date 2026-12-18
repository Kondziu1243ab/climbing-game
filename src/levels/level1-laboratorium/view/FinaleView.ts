import { Container, Graphics, Sprite } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { FINALE_PALETTE as P } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { DOME_H, finaleTextures, type FinaleTextures } from '../../../art/finaleTextures';

/** Dome beacons (relative to the dome's base centre): two on the shoulders, one by the hatch. */
const BEACONS: [number, number][] = [
  [-118, -70],
  [118, -70],
  [0, -150],
];
const BUBBLES = 36;

interface Bubble {
  s: Sprite;
  x: number;
  y: number;
  vy: number;
  wobble: number;
}

/**
 * The Level 1 outro (plan 03, L10), in screen space over the world: the pressure wave flashes
 * white, a curtain of bubbles rises, and through it the trench opens — the ABYSS dome pulling away
 * below with its cyan windows and red alarm, a far flash as the valve slams, the alarm dying, and
 * at last only Oktuś's glow in the dark. Runs on the world clock; `reset` hides it (restart).
 */
export class FinaleView {
  public readonly container = new Container({ label: 'finale' });
  private readonly t: FinaleTextures;
  private readonly back = new Graphics();
  private readonly flash = new Graphics();
  private readonly dome = new Container();
  private readonly windows: Sprite;
  private readonly beacons: Sprite[] = [];
  private readonly slam: Sprite;
  private readonly hero: Sprite;
  private readonly heroCore: Sprite;
  private readonly bubbleLayer = new Container();
  private readonly bubbles: Bubble[] = [];
  private readonly state = { back: 0, flash: 0, alarm: 1, lights: 1, glow: 0, pulse: 0, bubbles: 0 };
  private seq: gsap.core.Timeline | null = null;
  private width = 1;
  private height = 1;
  private time = 0;
  private reduced = false;

  public constructor(
    textures: TextureFactory,
    private readonly clock: AnimClock,
  ) {
    this.t = finaleTextures(textures);
    const body = new Sprite(this.t.dome);
    this.windows = new Sprite({ texture: this.t.windows, tint: P.window });
    this.windows.blendMode = 'add';
    for (const [x, y] of BEACONS) {
      const b = new Sprite({ texture: this.t.glow, tint: P.alarm, anchor: 0.5, scale: 0.35, position: { x, y } });
      b.blendMode = 'add';
      const dot = new Sprite({ texture: this.t.beacon, tint: P.alarm, anchor: 0.5, position: { x, y } });
      this.beacons.push(b, dot);
    }
    this.slam = new Sprite({ texture: this.t.glow, tint: P.flash, anchor: 0.5, position: { x: 0, y: -DOME_H + 12 }, alpha: 0 });
    this.slam.blendMode = 'add';
    this.dome.addChild(body, this.windows, ...this.beacons, this.slam);
    this.hero = new Sprite({ texture: this.t.glow, tint: P.hero, anchor: 0.5 });
    this.hero.blendMode = 'add';
    this.heroCore = new Sprite({ texture: this.t.beacon, tint: P.window, anchor: 0.5, scale: 1.4 });
    for (let i = 0; i < BUBBLES; i++) {
      const s = new Sprite({ texture: this.t.beacon, tint: P.window, anchor: 0.5 });
      this.bubbleLayer.addChild(s);
      this.bubbles.push({ s, x: 0, y: 0, vy: 0, wobble: 0 });
    }
    this.container.addChild(this.back, this.dome, this.bubbleLayer, this.hero, this.heroCore, this.flash);
    this.container.visible = false;
  }

  public layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.back.clear().rect(0, 0, width, height).fill({ color: P.trench });
    this.flash.clear().rect(0, 0, width, height).fill({ color: P.flash });
  }

  /** Plays the outro over `duration` seconds; `reduced` drops the zoom and softens the flash. */
  public play(duration: number, reduced: boolean): void {
    this.reset();
    this.reduced = reduced;
    this.container.visible = true;
    const k = duration / 3.4;
    const st = this.state;
    for (const b of this.bubbles) this.spawnBubble(b, true);
    this.dome.scale.set(reduced ? 1 : 1.5);
    const tl = this.clock.sequence();
    // Pressure wave and bubble curtain.
    tl.to(st, { flash: reduced ? 0.35 : 0.9, duration: 0.06 }, 0)
      .to(st, { flash: 0, duration: 0.5 * k, ease: 'power2.out' }, 0.06)
      .to(st, { bubbles: 1, duration: 0.15 }, 0)
      .to(st, { bubbles: 0, duration: 1.4 * k, ease: 'sine.in' }, 1.0 * k)
      // The trench opens: the dome pulls away below as Oktuś rises.
      .to(st, { back: 1, duration: 0.35 * k, ease: 'sine.out' }, 0.1)
      .to(st, { glow: 1, duration: 0.8 * k, ease: 'sine.out' }, 0.3 * k)
      .to(this.dome.scale, { x: 0.72, y: 0.72, duration: 2.6 * k, ease: 'sine.out' }, 0.1)
      // The valve slams: a far flash on the hatch (lines up with the slam sound).
      .to(this.slam, { alpha: 1, duration: 0.05 }, 0.6 * k)
      .to(this.slam, { alpha: 0, duration: 0.6 * k, ease: 'power2.out' }, 0.65 * k)
      // The alarm dies, then the station sinks into the dark.
      .to(st, { alarm: 0, duration: 0.5 * k, ease: 'power1.in' }, 1.2 * k)
      .to(st, { lights: 0, duration: 1.0 * k, ease: 'power1.in' }, 2.0 * k)
      .to(st, { pulse: 1, duration: 0.6 * k }, 2.4 * k);
    this.seq = tl;
  }

  public update(dt: number): void {
    if (!this.container.visible) return;
    this.time += dt;
    const st = this.state;
    const w = this.width;
    const h = this.height;
    this.back.alpha = st.back;
    this.flash.alpha = st.flash;
    // The dome sits low in the frame and sinks as it shrinks away.
    const s = this.dome.scale.x;
    this.dome.position.set(w / 2, h * (0.8 + (1.5 - s) * 0.12));
    this.dome.alpha = st.back * (0.15 + 0.85 * st.lights);
    const flicker = this.reduced ? 1 : 0.85 + 0.15 * Math.sin(this.time * 23) * Math.sin(this.time * 7);
    this.windows.alpha = st.lights * flicker;
    const blink = this.reduced ? 0.8 : 0.5 + 0.5 * Math.sin(this.time * 9);
    for (const b of this.beacons) b.alpha = st.alarm * st.lights * blink;
    // Oktuś: a cyan glow rising above the dome, breathing once alone in the dark.
    const breath = 1 + st.pulse * 0.25 * Math.sin(this.time * 3);
    this.hero.position.set(w / 2 + Math.sin(this.time * 1.3) * 10, h * (0.45 - 0.08 * st.glow));
    this.hero.scale.set(1.1 * breath);
    this.hero.alpha = st.glow;
    this.heroCore.position.copyFrom(this.hero.position);
    this.heroCore.alpha = st.glow;
    for (const b of this.bubbles) {
      b.y -= b.vy * dt;
      b.s.position.set(b.x + Math.sin(this.time * 4 + b.wobble) * 4, b.y);
      b.s.alpha = st.bubbles * 0.8;
      if (b.y < -10) this.spawnBubble(b, false);
    }
  }

  public reset(): void {
    this.seq?.kill();
    this.seq = null;
    Object.assign(this.state, { back: 0, flash: 0, alarm: 1, lights: 1, glow: 0, pulse: 0, bubbles: 0 });
    this.slam.alpha = 0;
    this.container.visible = false;
  }

  public destroy(): void {
    this.reset();
    this.container.destroy({ children: true });
  }

  private spawnBubble(b: Bubble, scatter: boolean): void {
    b.x = Math.random() * this.width;
    b.y = scatter ? this.height * (0.4 + Math.random() * 0.8) : this.height + 10;
    b.vy = 220 + Math.random() * 320;
    b.wobble = Math.random() * 6;
    b.s.scale.set(0.5 + Math.random() * 1.6);
  }
}
