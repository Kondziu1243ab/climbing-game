import { Container, Graphics } from 'pixi.js';
import type { Anglerfish } from '../../game/enemies/Anglerfish';
import type { Jellyfish } from '../../game/enemies/Jellyfish';
import type { FallingRock } from '../../game/hazards/FallingRock';
import { TRENCH_CONSTANTS as T } from '../../game/hazards/trenchConstants';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { blinkLevel } from '../../game/light/LightField';
import type { Vec2 } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';
import { dashed } from './dashed';

// Flat greybox colours (greybox views are exempt from the palette rule).
const JELLY = 0xa86bff;
const JELLY_CORE = 0xe9d5ff;
const STING = 0xff4d8d;
const ANGLER = 0x1d2d3d;
const ANGLER_EDGE = 0x4b647c;
const LURE = 0xffba42;
const EYE_ALERT = 0xff3b30;
const ROCK = 0x6b7280;
const SCRAP = 0x9a4a2b;
const CRAB = 0xfb923c;
const CRAB_EDGE = 0x7c2d12;
const WARN = 0xffd166;
const STUN = 0x2ce8f5;
const LAMP = 0xffe9a8;

/**
 * Greybox views of the Ocean Trench creatures and warnings (jellyfish, anglerfish, falling rocks,
 * lamps). Everything here glows on its own or warns the hero, so it is drawn above the darkness
 * mask (`container`): a warning must never hide in the dark (plan 07 §3.1).
 */
export class TrenchGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private elapsed = 0;
  /** The art look draws the creatures, rocks and lamps. */
  public skip = false;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const trench = this.runtime.trench;
    if (!trench || this.skip) return;
    const player = this.runtime.player.body.position;
    for (const rock of trench.rocks) this.drawRock(g, rock, band);
    for (const j of trench.jellyfish) if (inBand(band, j.shape.y - 90, j.shape.y + 90)) this.drawJelly(g, j);
    for (const a of trench.anglers) if (inBand(band, a.shape.y - 200, a.shape.y + 200)) this.drawAngler(g, a, player);
    (this.runtime.level.lights ?? []).forEach((l, i) => {
      if (!inBand(band, l.y - 12, l.y + 12)) return;
      const level = l.blink ? blinkLevel(trench.time, i) : 1;
      g.circle(l.x, l.y, 5).fill({ color: LAMP, alpha: 0.9 * level });
      g.circle(l.x, l.y, 9).stroke({ width: 1.5, color: LAMP, alpha: 0.4 * level });
    });
  }

  private drawJelly(g: Graphics, j: Jellyfish): void {
    const { x, y } = j.shape;
    const calm = j.stunned > 0;
    const pulse = Math.sin(this.elapsed * (calm ? 2.6 : 5.2) + x);
    const bw = 26 + pulse * 2;
    const bh = 18 - pulse * 2;
    // Bell: a half ellipse, glowing; the sting hitbox is the small core.
    g.ellipse(x, y - 2, bw + 8, bh + 8).fill({ color: JELLY, alpha: 0.12 });
    g.ellipse(x, y - 2, bw, bh).fill({ color: JELLY, alpha: 0.55 }).stroke({ width: 1.5, color: JELLY_CORE, alpha: 0.8 });
    // Tentacles wave below the bell.
    for (let i = -2; i <= 2; i++) {
      const bx = x + i * 9;
      g.moveTo(bx, y + 6);
      for (let s = 1; s <= 4; s++) g.lineTo(bx + Math.sin(this.elapsed * 3 + i + s) * 4, y + 6 + s * 8);
      g.stroke({ width: 2, color: STING, alpha: 0.9 });
    }
    g.circle(x, y, T.JELLY_HURT_R).stroke({ width: 1, color: STING, alpha: 0.35 });
    if (calm) for (let i = 0; i < 3; i++) g.circle(x + Math.cos(this.elapsed * 2 + i * 2.1) * 20, y - 24, 2.5).fill({ color: STUN, alpha: 0.9 });
  }

  private drawAngler(g: Graphics, a: Anglerfish, player: Vec2): void {
    const { x, y } = a.shape;
    const f = a.facing;
    const stunned = a.state === 'stunned';
    const alert = a.state === 'telegraph' || a.state === 'dash';
    const open = a.state === 'telegraph' ? 0.4 + 0.6 * a.progress : a.state === 'dash' ? 1 : 0;
    const stretch = a.state === 'dash' ? 1.22 : 1;
    // Body.
    g.ellipse(x, y, 24 * stretch, 17).fill({ color: ANGLER }).stroke({ width: 2, color: ANGLER_EDGE });
    // Jaws.
    const mouth = 6 + open * 12;
    g.poly([x + f * 18, y - mouth * 0.5, x + f * 34, y - mouth, x + f * 34, y + mouth, x + f * 18, y + mouth * 0.5]).fill({ color: 0x090f16 });
    for (let i = 0; i < 3; i++) g.poly([x + f * (20 + i * 5), y - mouth * 0.5, x + f * (23 + i * 5), y - mouth * 0.5, x + f * (21.5 + i * 5), y - mouth * 0.5 + 5]).fill({ color: 0xf1f5f9 });
    // Eye.
    g.circle(x + f * 8, y - 5, alert ? 5 : 3.5).fill({ color: alert ? EYE_ALERT : 0xe2e8f0 });
    // Lure: a golden ball on a stalk (out while it attacks or is stunned).
    if (a.lureOn) {
      const sway = Math.sin(this.elapsed * 2 + x) * 3;
      const lx = x + f * 28 + sway;
      const ly = y - 30;
      g.moveTo(x + f * 6, y - 14).quadraticCurveTo(x + f * 16, y - 34, lx, ly).stroke({ width: 2, color: ANGLER_EDGE });
      const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 4);
      g.circle(lx, ly, 9).fill({ color: LURE, alpha: 0.25 * pulse });
      g.circle(lx, ly, 5).fill({ color: LURE, alpha: pulse });
    }
    if (a.state === 'telegraph') {
      // The dash lane (where it goes if the hero stays): a dashed arrow, visible through the dark.
      const dx = player.x - x;
      const dy = player.y - y;
      const len = Math.hypot(dx, dy) || 1;
      const ex = x + (dx / len) * T.ANGLER_DASH_LEN;
      const ey = y + (dy / len) * T.ANGLER_DASH_LEN;
      dashed(g, x, y, ex, ey);
      g.stroke({ width: 3, color: EYE_ALERT, alpha: 0.5 + 0.5 * a.progress });
      g.circle(ex, ey, 7).stroke({ width: 2, color: EYE_ALERT, alpha: 0.8 });
    }
    if (stunned) for (let i = 0; i < 3; i++) g.circle(x + Math.cos(this.elapsed * 3 + i * 2.1) * 18, y - 28 + Math.sin(this.elapsed * 3 + i) * 3, 3).fill({ color: STUN, alpha: 0.95 });
  }

  private drawRock(g: Graphics, r: FallingRock, band: WorldBand): void {
    const lane = r.lane;
    if (!inBand(band, lane.top - 30, lane.bottom + 30)) return;
    const { from, to } = lane;
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    // Down the lane and across it: a lying wreck drops its pieces toward +X.
    const d = { x: (to.x - from.x) / len, y: (to.y - from.y) / len };
    const p = { x: Math.abs(d.y), y: Math.abs(d.x) };
    const at = (origin: Vec2, along: number, across: number): Vec2 => ({ x: origin.x + d.x * along + p.x * across, y: origin.y + d.y * along + p.y * across });
    const poly = (...pts: Vec2[]): number[] => pts.flatMap((v) => [v.x, v.y]);
    const half = r.width / 2;
    const scrap = r.kind === 'scrap';
    if (r.warning) {
      const progress = r.timeline.progress;
      const blink = 0.55 + 0.45 * Math.sin(this.elapsed * 22);
      // Dashed lane and a pulsing triangle at its mouth: visible through the darkness.
      // A plate: a lane at each edge and a crack growing along the ceiling between them.
      for (const across of half ? [-half, half] : [0]) {
        const a = at(from, 14, across);
        const b = at(from, len, across);
        dashed(g, a.x, a.y, b.x, b.y);
      }
      g.stroke({ width: 2, color: WARN, alpha: 0.35 + 0.4 * progress });
      g.poly(poly(at(from, -8, -12), at(from, -8, 12), at(from, 12, 0))).fill({ color: WARN, alpha: blink }).stroke({ width: 2, color: 0x000000, alpha: 0.5 });
      if (half) {
        const start = at(from, 0, -half);
        g.moveTo(start.x, start.y);
        const steps = Math.ceil(8 * progress);
        for (let i = 1; i <= steps; i++) {
          const v = at(from, i % 2 ? 5 : -3, -half + (i / 8) * r.width);
          g.lineTo(v.x, v.y);
        }
        g.stroke({ width: 3, color: WARN, alpha: blink });
      }
      // Falling dust.
      const spread = half || 12;
      for (let i = 0; i < (half ? 12 : 5); i++) {
        const v = at(from, 14 + ((this.elapsed * 60 + i * 23) % 70), Math.sin(i * 7.3 + this.elapsed * 4) * spread);
        g.circle(v.x, v.y, 1.8).fill({ color: scrap ? SCRAP : ROCK, alpha: 0.8 });
      }
    } else if (r.falling) {
      const c = r.position;
      if (half) {
        const tilt = Math.sin(this.elapsed * 3 + c.x + c.y) * 4;
        g.poly(poly(at(c, -9 + tilt, -half), at(c, -9 - tilt, half), at(c, 9 - tilt, half), at(c, 9 + tilt, -half)))
          .fill({ color: SCRAP })
          .stroke({ width: 2, color: 0xfb923c, alpha: 0.9 });
        return;
      }
      if (r.kind === 'crab') {
        const rr = T.ROCK_HURT_R + 2;
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) g.moveTo(c.x + s * rr * 0.6, c.y - 4 + i * 5).lineTo(c.x + s * (rr + 8), c.y - 10 + i * 9 + Math.sin(this.elapsed * 30 + i) * 3);
          g.stroke({ width: 2.5, color: CRAB_EDGE });
          g.circle(c.x + s * (rr + 5), c.y + 10, 5).fill({ color: CRAB });
        }
        g.circle(c.x, c.y, rr).fill({ color: CRAB }).stroke({ width: 2.5, color: CRAB_EDGE });
        g.circle(c.x - 5, c.y + 3, 2.5).circle(c.x + 5, c.y + 3, 2.5).fill({ color: 0x0f172a });
        return;
      }
      const spin = this.elapsed * 1.4;
      const pts: number[] = [];
      for (let i = 0; i < 6; i++) {
        const ang = spin + (i * Math.PI) / 3;
        const rad = (i % 2 ? 0.75 : 1.1) * (T.ROCK_HURT_R + 4);
        pts.push(c.x + Math.cos(ang) * rad, c.y + Math.sin(ang) * rad);
      }
      g.poly(pts).fill({ color: scrap ? SCRAP : ROCK }).stroke({ width: 2, color: scrap ? 0xfb923c : 0xcbd5e1, alpha: 0.9 });
      const tail = at(c, -38, 0);
      const head = at(c, -6, 0);
      g.moveTo(head.x, head.y).lineTo(tail.x, tail.y).stroke({ width: 2, color: WARN, alpha: 0.25 });
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
