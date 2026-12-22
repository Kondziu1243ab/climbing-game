import gsap from 'gsap';
import { killTweens } from '../../../anim/killTweens';
import { Container, Graphics, Text } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import type { ScientistReaction } from '../../../game/script/LevelScript';
import type { StationLook } from '../../../game/script/StationState';
import type { LabBackdropDef, ObservationWindow, ScientistKind, ScientistPlacement, WindowProp } from '../data/level1Backdrop';
import { UI_FONT } from '../../../app/fonts';

const FONT_FAMILY = UI_FONT;

const FIGURE: Record<ScientistKind, { coat: number; scale: number }> = {
  scientist: { coat: 0xcbd5e1, scale: 1 },
  young: { coat: 0xa5f3fc, scale: 0.88 },
  chief: { coat: 0xf1f5f9, scale: 1.1 },
  technician: { coat: 0xfbbf24, scale: 1 },
};

/** Arm angles (radians from pointing right): hanging, reaching to the glass, pressing ahead. */
/** How far (world px, vertically) a window may be to count as "near" the hero. */
const WINDOW_NEAR_PX = 700;
const ARM_DOWN = 1.2;
const ARM_UP = -0.9;
const ARM_FORWARD = -0.1;
/** Arm out to the side (helpless shrug). */
const ARM_SPREAD = 0.35;

interface ScientistView {
  def: ScientistPlacement;
  window: ObservationWindow;
  figure: Container;
  head: Graphics;
  arm: Graphics;
  baseX: number;
}

/**
 * Greybox background of the laboratory (plan §3.14): observation windows with scientist
 * silhouettes reacting to the escape (simple GSAP tweens), status panels with the station state,
 * empty specimen tanks, FEED tubes, alarm beacons and portholes.
 *
 * `back` goes behind the level geometry; `decor` (beacons) goes above it, under the blackout.
 */
export class LabBackdropView {
  public readonly back = new Container();
  public readonly decor = new Container();
  /** Tanks, feeders, portholes, panels (greybox look; `LabFittingsView` is their art look). */
  public readonly fittings = new Container();
  /** Observation windows with the people (greybox look; `LabWindowsView` is their art look). */
  public readonly windows = new Container();

  private readonly scientists = new Map<string, ScientistView>();
  private readonly props = new Map<ObservationWindow, Graphics>();
  private readonly panels: { box: Graphics; text: Text }[] = [];
  private readonly beacons: { lamp: Graphics; beam: Graphics }[] = [];
  private readonly windowGlass: Graphics[] = [];
  private alarm = false;
  private elapsed = 0;

  /** @param clock world animation clock (the people behind the glass freeze with the world). */
  constructor(
    private readonly def: LabBackdropDef,
    private readonly clock: AnimClock,
  ) {
    this.back.addChild(this.fittings);
    for (const tank of def.tanks) this.drawTank(tank.x, tank.y, tank.label, Boolean(tank.plankton));
    for (const feeder of def.feeders) this.drawFeeder(feeder.x, feeder.y);
    for (const porthole of def.portholes) this.drawPorthole(porthole.x, porthole.y);
    this.back.addChild(this.windows);
    for (const window of def.windows) this.drawWindow(window);
    for (const panel of def.panels) this.drawPanel(panel.x, panel.y);
    for (const beacon of def.beacons) this.drawBeacon(beacon.x, beacon.y);

    const label = new Text({
      text: def.tankLabel.text,
      style: { fontFamily: FONT_FAMILY, fontSize: 9, fontWeight: '700', fill: 0x67e8f9, letterSpacing: 1 },
    });
    label.anchor.set(0.5);
    // Read up close under the start menu.
    label.resolution = 5;
    label.alpha = 0.7;
    label.position.set(def.tankLabel.x, def.tankLabel.y);
    this.back.addChild(label);
  }

  /** Station mood: panel text and colour, alarm beacons. */
  public setStation(look: StationLook, panelText: string): void {
    for (const panel of this.panels) {
      panel.text.text = panelText;
      panel.text.style.fill = look.color;
      this.drawPanelBox(panel.box, panel.text.width + 16);
      panel.box.tint = look.color;
    }
    this.alarm = look.alarm;
    for (const { lamp, beam } of this.beacons) {
      lamp.tint = look.alarm ? 0xef4444 : 0x334155;
      beam.visible = look.alarm;
    }
  }

  /** Centre of the observation window nearest to world `y` (within one screen), or null. */
  public windowNear(y: number): { x: number; y: number } | null {
    let best: ObservationWindow | null = null;
    let bestD = WINDOW_NEAR_PX;
    for (const window of this.def.windows) {
      const d = Math.abs(window.y + window.h / 2 - y);
      if (d < bestD) {
        bestD = d;
        best = window;
      }
    }
    return best ? { x: best.x + best.w / 2, y: best.y + best.h / 2 } : null;
  }

  /** Plays a scientist's reaction; `instant` jumps to its end pose (restarts). */
  public react(id: string, reaction: ScientistReaction, instant: boolean): void {
    const s = this.scientists.get(id);
    if (!s) return;
    this.kill(s);
    const propX = s.window.x + (s.window.propX ?? s.window.w - 20);
    const pose = (vars: { x?: number; scale?: number; arm?: number; head?: number }, duration = 0.5, ease = 'power2.out') => {
      const target = {
        x: vars.x ?? s.figure.x,
        scale: (vars.scale ?? s.figure.scale.y / FIGURE[s.def.kind].scale) * FIGURE[s.def.kind].scale,
      };
      if (instant) {
        s.figure.x = target.x;
        s.figure.scale.set(target.scale);
        if (vars.arm !== undefined) s.arm.rotation = vars.arm;
        if (vars.head !== undefined) s.head.x = vars.head;
        return null;
      }
      const tl = this.clock.sequence();
      tl.to(s.figure, { x: target.x, duration, ease }, 0);
      tl.to(s.figure.scale, { x: target.scale, y: target.scale, duration, ease }, 0);
      if (vars.arm !== undefined) tl.to(s.arm, { rotation: vars.arm, duration: duration * 0.6, ease }, 0);
      if (vars.head !== undefined) tl.to(s.head, { x: vars.head, duration: 0.2 }, 0);
      return tl;
    };

    switch (reaction) {
      case 'idle':
        pose({ x: s.baseX, scale: 1, arm: ARM_DOWN, head: 0 }, 0.3);
        break;
      case 'notice': {
        // Turns to the shaft, steps up to the glass in disbelief.
        const tl = pose({ x: s.baseX + 12, scale: 1.15, head: 3 }, 0.8);
        tl?.to(s.figure, { y: s.figure.y - 3, duration: 0.12, yoyo: true, repeat: 1 }, 0.8);
        break;
      }
      case 'tapGlass': {
        const tl = pose({ scale: 1.18, arm: ARM_UP, head: 3 }, 0.4);
        tl?.to(s.arm, { rotation: ARM_UP - 0.35, duration: 0.09, yoyo: true, repeat: 7 }, 0.45);
        break;
      }
      case 'pressPanel': {
        const tl = pose({ x: propX - 14, arm: ARM_FORWARD, head: 2 }, 0.45);
        tl?.to(s.arm, { rotation: ARM_FORWARD + 0.25, duration: 0.08, yoyo: true, repeat: 5 }, 0.5);
        if (tl) this.flashProp(s.window, 0.5);
        break;
      }
      case 'backAway':
        pose({ x: s.baseX - 26, scale: 0.88, arm: ARM_DOWN, head: -2 }, 1.1, 'power1.inOut');
        break;
      case 'runLevers': {
        const tl = pose({ x: propX - 16, head: 2 }, 1.6, 'power1.inOut');
        tl?.to(s.figure, { y: s.figure.y - 3, duration: 0.1, yoyo: true, repeat: 15 }, 0);
        tl?.to(s.arm, { rotation: ARM_UP, duration: 0.2 }, 1.6);
        tl?.to(s.arm, { rotation: ARM_DOWN, duration: 0.15, yoyo: true, repeat: 3 }, 1.8);
        if (instant) s.arm.rotation = ARM_DOWN;
        break;
      }
      case 'cutPower': {
        const tl = pose({ x: propX - 14, arm: ARM_UP }, 0.25);
        tl?.to(s.arm, { rotation: ARM_DOWN, duration: 0.15, ease: 'power3.in' }, 0.3);
        if (instant) s.arm.rotation = ARM_DOWN;
        this.setPropOn(s.window, true, instant ? 0 : 0.4);
        break;
      }
      case 'pressButton': {
        const tl = pose({ x: propX - 16, arm: ARM_UP, scale: 1.05 }, 0.3);
        tl?.to(s.arm, { rotation: ARM_FORWARD + 0.3, duration: 0.1, ease: 'power4.in' }, 0.35);
        if (instant) s.arm.rotation = ARM_FORWARD + 0.3;
        this.setPropOn(s.window, true, instant ? 0 : 0.45);
        break;
      }
      case 'slamConsole': {
        // Rushes to the console, slams it twice, then steps back and spreads his arms helplessly.
        if (instant) {
          pose({ x: propX - 30, arm: ARM_SPREAD, head: -2 });
          this.setPropOn(s.window, true, 0);
          break;
        }
        const tl = pose({ x: propX - 14, scale: 1.05, arm: ARM_UP, head: 2 }, 0.3);
        tl?.to(s.arm, { rotation: ARM_FORWARD + 0.4, duration: 0.09, ease: 'power4.in' }, 0.32);
        tl?.to(s.figure, { y: s.figure.y + 2, duration: 0.05, yoyo: true, repeat: 1 }, 0.41);
        tl?.to(s.arm, { rotation: ARM_UP, duration: 0.14, ease: 'power2.out' }, 0.5);
        tl?.to(s.arm, { rotation: ARM_FORWARD + 0.4, duration: 0.09, ease: 'power4.in' }, 0.66);
        tl?.to(s.figure, { y: s.figure.y + 2, duration: 0.05, yoyo: true, repeat: 1 }, 0.75);
        tl?.to(s.figure, { x: propX - 30, duration: 0.5, ease: 'power1.inOut' }, 1.0);
        tl?.to(s.arm, { rotation: ARM_SPREAD, duration: 0.35, ease: 'back.out(2)' }, 1.15);
        tl?.to(s.head, { x: -2, duration: 0.15, yoyo: true, repeat: 3 }, 1.2);
        this.flashProp(s.window, 0.4);
        this.setPropOn(s.window, true, 0.8);
        break;
      }
      case 'restrain': {
        // The young researcher grabs the chief's arm and is pushed back.
        const chief = [...this.scientists.values()].find((o) => o.window === s.window && o.def.kind === 'chief');
        const near = (chief?.figure.x ?? s.baseX + 30) - 18;
        if (instant) {
          pose({ x: s.baseX - 10, arm: ARM_DOWN, head: -2 });
          break;
        }
        const tl = pose({ x: near, arm: ARM_FORWARD }, 0.3);
        tl?.to(s.figure, { x: s.baseX - 10, duration: 0.35, ease: 'power2.out' }, 0.55);
        tl?.to(s.arm, { rotation: ARM_DOWN, duration: 0.2 }, 0.55);
        tl?.to(s.head, { x: -2, duration: 0.2 }, 0.55);
        break;
      }
    }
  }

  /** Back to the start of the level (before a restart replays the script). */
  public reset(): void {
    for (const s of this.scientists.values()) {
      this.kill(s);
      s.figure.x = s.baseX;
      s.figure.y = s.window.y + s.window.h - 4;
      s.figure.scale.set(FIGURE[s.def.kind].scale);
      s.arm.rotation = ARM_DOWN;
      s.head.x = 0;
    }
    for (const window of this.props.keys()) this.setPropOn(window, false, 0);
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.alarm) {
      for (const { beam } of this.beacons) beam.rotation = this.elapsed * 5;
    }
    // Monitors in the windows flicker faintly.
    const glow = 0.85 + Math.sin(this.elapsed * 9) * 0.08;
    for (const glass of this.windowGlass) glass.alpha = glow;
  }

  public destroy(): void {
    for (const s of this.scientists.values()) this.kill(s);
    killTweens([...this.props.values()]);
    this.back.destroy({ children: true });
    this.decor.destroy({ children: true });
  }

  // ---------------------------------------------------------------------------

  private kill(s: ScientistView): void {
    killTweens([s.figure, s.figure.scale, s.arm, s.head]);
  }

  private drawWindow(w: ObservationWindow): void {
    const room = new Graphics()
      .roundRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8, 6)
      .fill({ color: 0x0b1220 })
      .stroke({ width: 2, color: 0x475569 });
    const glass = new Graphics().rect(w.x, w.y, w.w, w.h).fill({ color: 0x0e7490, alpha: 0.28 });
    this.windowGlass.push(glass);
    this.windows.addChild(room, glass);

    if (w.prop) {
      const prop = this.drawProp(w.prop, w.x + (w.propX ?? w.w - 20), w.y + w.h);
      this.props.set(w, prop);
      this.windows.addChild(prop);
    }
    for (const placement of w.scientists) this.windows.addChild(this.drawScientist(placement, w));

    // Reflection stripes in front of the people (they are behind armoured glass).
    const reflection = new Graphics();
    for (let x = w.x + 12; x < w.x + w.w - 10; x += 40) {
      reflection.moveTo(x, w.y + w.h - 4).lineTo(Math.min(x + 18, w.x + w.w - 2), w.y + 4);
    }
    reflection.stroke({ width: 2, color: 0xe0f2fe, alpha: 0.12 });
    this.windows.addChild(reflection);
  }

  private drawScientist(def: ScientistPlacement, window: ObservationWindow): Container {
    const look = FIGURE[def.kind];
    const figure = new Container();
    const body = new Graphics().roundRect(-9, -32, 18, 32, 6).fill({ color: look.coat, alpha: 0.85 });
    const head = new Graphics().circle(0, -40, 7).fill({ color: 0xe2e8f0, alpha: 0.9 });
    const arm = new Graphics().roundRect(0, -2, 15, 4, 2).fill({ color: look.coat });
    arm.position.set(5, -27);
    arm.rotation = ARM_DOWN;
    figure.addChild(body, arm, head);
    const baseX = window.x + def.x;
    figure.position.set(baseX, window.y + window.h - 4);
    figure.scale.set(look.scale);
    this.scientists.set(def.id, { def, window, figure, head, arm, baseX });
    return figure;
  }

  private drawProp(kind: WindowProp, x: number, floorY: number): Graphics {
    const g = new Graphics();
    switch (kind) {
      case 'console':
        g.rect(x - 16, floorY - 22, 32, 22).fill({ color: 0x1e293b }).rect(x - 13, floorY - 40, 26, 16).fill({ color: 0x22d3ee, alpha: 0.6 });
        break;
      case 'panel':
        g.rect(x - 12, floorY - 60, 24, 34).fill({ color: 0x1e293b });
        for (let i = 0; i < 6; i++) g.rect(x - 9 + (i % 2) * 10, floorY - 56 + Math.floor(i / 2) * 10, 7, 6).fill({ color: 0xf59e0b, alpha: 0.7 });
        break;
      case 'levers':
        for (let i = 0; i < 3; i++) g.rect(x - 12 + i * 10, floorY - 34, 3, 26).fill({ color: 0x94a3b8 }).circle(x - 10.5 + i * 10, floorY - 36, 3.5).fill({ color: 0xef4444 });
        break;
      case 'lever':
        g.rect(x - 10, floorY - 30, 20, 30).fill({ color: 0x1e293b }).rect(x - 1.5, floorY - 48, 3, 20).fill({ color: 0xfacc15 });
        break;
      case 'button':
        g.rect(x - 14, floorY - 26, 28, 26).fill({ color: 0x1e293b }).circle(x, floorY - 30, 6).fill({ color: 0xdc2626 });
        break;
    }
    return g;
  }

  /** Prop in its "pressed / switched" state (red glow). */
  private setPropOn(window: ObservationWindow, on: boolean, delay: number): void {
    const prop = this.props.get(window);
    if (!prop) return;
    gsap.killTweensOf(prop);
    if (delay <= 0) {
      prop.tint = on ? 0xff6b6b : 0xffffff;
      return;
    }
    // A zero-length tween (not a delayed call) so `killTweensOf(prop)` cancels it on restarts.
    this.clock.to(prop, { delay, duration: 0, onComplete: () => void (prop.tint = on ? 0xff6b6b : 0xffffff) });
  }

  private flashProp(window: ObservationWindow, delay: number): void {
    const prop = this.props.get(window);
    if (!prop) return;
    this.clock.fromTo(prop, { alpha: 1 }, { alpha: 0.4, duration: 0.1, yoyo: true, repeat: 5, delay });
  }

  private drawPanel(x: number, y: number): void {
    const box = this.drawPanelBox(new Graphics(), 88);
    box.position.set(x, y);
    const text = new Text({ text: 'NOMINAL', style: { fontFamily: FONT_FAMILY, fontSize: 8, fontWeight: '800', fill: 0x2dd4bf, letterSpacing: 1 } });
    text.anchor.set(0.5);
    text.position.set(x, y);
    this.fittings.addChild(box, text);
    this.panels.push({ box, text });
  }

  private drawPanelBox(g: Graphics, width: number): Graphics {
    const w = Math.max(88, width);
    return g.clear().roundRect(-w / 2, -11, w, 22, 4).fill({ color: 0x0f172a, alpha: 0.85 }).stroke({ width: 1.5, color: 0xffffff, alpha: 0.6 });
  }

  private drawTank(x: number, y: number, label: string, plankton: boolean): void {
    const g = new Graphics().roundRect(x - 26, y - 70, 52, 70, 8).fill({ color: 0x0c4a6e, alpha: 0.25 }).stroke({ width: 2, color: 0x38bdf8, alpha: 0.45 });
    if (plankton) {
      for (let i = 0; i < 9; i++) g.circle(x - 18 + ((i * 13) % 36), y - 12 - ((i * 23) % 48), 1.6).fill({ color: 0x5eead4, alpha: 0.8 });
    }
    const text = new Text({ text: label, style: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', fill: 0x7dd3fc } });
    text.anchor.set(0.5);
    text.alpha = 0.65;
    text.position.set(x, y - 80);
    this.fittings.addChild(g, text);
  }

  private drawFeeder(x: number, y: number): void {
    const g = new Graphics().roundRect(x - 7, y - 60, 14, 60, 5).fill({ color: 0x14532d, alpha: 0.3 }).stroke({ width: 1.5, color: 0x86efac, alpha: 0.5 });
    const text = new Text({ text: 'FEED', style: { fontFamily: FONT_FAMILY, fontSize: 8, fontWeight: '800', fill: 0x86efac } });
    text.anchor.set(0.5);
    text.alpha = 0.7;
    text.position.set(x, y - 68);
    this.fittings.addChild(g, text);
  }

  private drawPorthole(x: number, y: number): void {
    const g = new Graphics().circle(x, y, 24).fill({ color: 0x000000 }).stroke({ width: 5, color: 0x475569 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.circle(x + Math.cos(a) * 24, y + Math.sin(a) * 24, 1.8);
    }
    g.fill({ color: 0x94a3b8 });
    this.fittings.addChild(g);
  }

  private drawBeacon(x: number, y: number): void {
    const beam = new Graphics().moveTo(0, 0).lineTo(60, -14).lineTo(60, 14).closePath().fill({ color: 0xef4444, alpha: 0.18 });
    beam.position.set(x, y);
    beam.visible = false;
    const lamp = new Graphics().roundRect(-6, -6, 12, 12, 3).fill({ color: 0xffffff }).stroke({ width: 1.5, color: 0x0f172a });
    lamp.position.set(x, y);
    lamp.tint = 0x334155;
    this.decor.addChild(beam, lamp);
    this.beacons.push({ lamp, beam });
  }
}
