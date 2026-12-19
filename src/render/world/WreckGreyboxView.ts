import { Container, Graphics } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../game/hazards/trenchConstants';
import type { Isopod } from '../../game/wreck/Isopod';
import type { SwingHook } from '../../game/wreck/SwingHook';
import type { ValveWheel } from '../../game/wreck/ValveWheel';
import { inBand, type WorldBand } from '../looks/worldBand';

// Flat greybox colours (greybox views are exempt from the palette rule).
const CHAIN = 0x8b9bb0;
const HOOK = 0xd6dee8;
const HOOK_GRIP = 0x5eead4;
const VALVE = 0xc2410c;
const VALVE_RIM = 0xfdba74;
const VALVE_DONE = 0x4ade80;
const ISOPOD = 0xb8a9c9;
const ISOPOD_EDGE = 0x5b4b6e;
const ISOPOD_LEGS = 0xff4d8d;
const CURLED = 0x9ca3af;
const BOOK = 0x92400e;
const BOOK_PAGES = 0xfef3c7;
const BOOK_GLOW = 0xfde68a;

/** An arc as its own sub-path (a bare `arc` would join the previous point with a line). */
function arcPath(g: Graphics, x: number, y: number, r: number, from: number, to: number): Graphics {
  return g.moveTo(x + Math.cos(from) * r, y + Math.sin(from) * r).arc(x, y, r, from, to);
}

/**
 * Greybox views of the wreck's moving parts (plan 08, section 1): swinging cargo hooks on chains,
 * hatch valve wheels (they turn while the hero hangs on them), the captain's log (a secret) and giant isopods (crawling = red
 * legs, they hurt; curled = a grey ball, safe but slippery). Drawn above the darkness: the hero
 * must always see what moves and what hurts.
 */
export class WreckGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private elapsed = 0;
  /** The art look draws hooks, valves, isopods and the log. */
  public skipParts = false;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const r = this.runtime;
    if (this.skipParts) return;
    for (const hook of r.hooks) if (inBand(band, hook.def.pivot.y - 20, hook.shape.y + 30)) this.drawHook(g, hook);
    for (const valve of r.valves) if (inBand(band, valve.shape.y - 30, valve.shape.y + 30)) this.drawValve(g, valve);
    for (const iso of r.trench?.isopods ?? []) if (inBand(band, iso.shape.y - 30, iso.shape.y + 30)) this.drawIsopod(g, iso);
    for (const secret of r.level.secrets ?? []) {
      if (!r.secretsFound.has(secret.id) && inBand(band, secret.y - 20, secret.y + 20)) this.drawBook(g, secret.x, secret.y);
    }
  }

  /** A secret (the captain's log): a small open book with a faint golden shimmer. */
  private drawBook(g: Graphics, x: number, y: number): void {
    const glow = 0.25 + 0.2 * Math.sin(this.elapsed * 3);
    g.circle(x, y, 18).fill({ color: BOOK_GLOW, alpha: glow * 0.5 });
    g.poly([x - 13, y - 6, x, y - 3, x + 13, y - 6, x + 13, y + 7, x, y + 10, x - 13, y + 7]).fill({ color: BOOK });
    g.poly([x - 11, y - 4, x - 1, y - 1, x - 1, y + 7, x - 11, y + 5]).fill({ color: BOOK_PAGES });
    g.poly([x + 11, y - 4, x + 1, y - 1, x + 1, y + 7, x + 11, y + 5]).fill({ color: BOOK_PAGES });
  }

  private drawHook(g: Graphics, hook: SwingHook): void {
    const { x: px, y: py } = hook.def.pivot;
    const { x, y } = hook.shape;
    // The chain: links along the rope from the pivot to the hook.
    const len = Math.hypot(x - px, y - py) || 1;
    const ux = (x - px) / len;
    const uy = (y - py) / len;
    for (let d = 0; d < len - 8; d += 12) {
      g.ellipse(px + ux * (d + 6), py + uy * (d + 6), 3, 5).stroke({ width: 2, color: CHAIN, alpha: 0.9 });
    }
    g.rect(px - 10, py - 6, 20, 8).fill({ color: CHAIN });
    // The hook: a grip ring (sticky, glows teal when the hero holds on) and the curl below it.
    const held = this.runtime.attachedTo === hook.collider;
    g.circle(x, y, T.HOOK_R).fill({ color: HOOK, alpha: 0.25 }).stroke({ width: 3, color: held ? HOOK_GRIP : HOOK });
    // The curl hangs on along the chain's direction.
    const hx = x + ux * (T.HOOK_R + 6);
    const hy = y + uy * (T.HOOK_R + 6);
    const base = Math.atan2(uy, ux) - Math.PI / 2;
    arcPath(g, hx, hy, 9, base + Math.PI * 0.1, base + Math.PI * 1.15).stroke({ width: 4, color: HOOK });
  }

  private drawValve(g: Graphics, valve: ValveWheel): void {
    const { x, y } = valve.shape;
    const R = T.VALVE_R;
    const color = valve.opened ? VALVE_DONE : VALVE;
    const spin = valve.progress * Math.PI * 2.5;
    g.circle(x, y, R).stroke({ width: 4, color }).circle(x, y, R + 3).stroke({ width: 1.5, color: VALVE_RIM, alpha: 0.6 });
    for (let i = 0; i < 4; i++) {
      const ang = spin + (i * Math.PI) / 2;
      g.moveTo(x, y).lineTo(x + Math.cos(ang) * R, y + Math.sin(ang) * R).stroke({ width: 3, color });
    }
    g.circle(x, y, 4).fill({ color: VALVE_RIM });
    if (!valve.opened && valve.progress > 0) {
      // Progress arc around the wheel.
      arcPath(g, x, y, R + 7, -Math.PI / 2, -Math.PI / 2 + valve.progress * Math.PI * 2).stroke({ width: 3, color: VALVE_DONE });
    }
  }

  private drawIsopod(g: Graphics, iso: Isopod): void {
    if (iso.state === 'dead') return;
    const { x, y } = iso.shape;
    const up = iso.up;
    // Tangent along the surface, pointing where it crawls.
    const tx = -up.y * iso.heading;
    const ty = up.x * iso.heading;
    if (iso.state === 'crawl') {
      const R = T.ISOPOD_R;
      // Legs: a red fringe on the surface side, scuttling.
      for (let i = -3; i <= 3; i++) {
        const bx = x + tx * i * 4;
        const by = y + ty * i * 4;
        const wig = Math.sin(this.elapsed * 14 + i) * 3;
        g.moveTo(bx - up.x * 6, by - up.y * 6).lineTo(bx - up.x * (R + 2) + tx * wig, by - up.y * (R + 2) + ty * wig);
      }
      g.stroke({ width: 2, color: ISOPOD_LEGS });
      // Body: a long segmented oval.
      const pts: number[] = [];
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2;
        const ex = Math.cos(ang) * (R + 5);
        const ey = Math.sin(ang) * (R - 4);
        pts.push(x + tx * ex + up.x * ey, y + ty * ex + up.y * ey);
      }
      g.poly(pts).fill({ color: ISOPOD }).stroke({ width: 2, color: ISOPOD_EDGE });
      for (let s = -2; s <= 2; s++) {
        const sx = x + tx * s * 6;
        const sy = y + ty * s * 6;
        g.moveTo(sx - up.x * (R - 6), sy - up.y * (R - 6)).lineTo(sx + up.x * (R - 6), sy + up.y * (R - 6));
      }
      g.stroke({ width: 1.5, color: ISOPOD_EDGE });
      g.circle(x + tx * (R + 2) + up.x * 3, y + ty * (R + 2) + up.y * 3, 2.5).fill({ color: 0xff3b30 });
    } else {
      // Curled: a grey armoured ball; it twitches just before it unrolls.
      const R = T.ISOPOD_CURLED_R;
      const twitch = iso.state === 'waking' ? Math.sin(this.elapsed * 40) * 2 * iso.wakeProgress : 0;
      const cx = x + tx * twitch;
      g.circle(cx, y, R).fill({ color: CURLED }).stroke({ width: 2, color: ISOPOD_EDGE });
      for (let s = -1; s <= 1; s++) arcPath(g, cx, y, R - 3 - Math.abs(s) * 3, Math.PI * 1.1, Math.PI * 1.9).stroke({ width: 1.5, color: ISOPOD_EDGE });
      if (iso.state === 'waking') g.circle(cx, y, R + 5).stroke({ width: 2, color: ISOPOD_LEGS, alpha: 0.4 + 0.5 * iso.wakeProgress });
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
