import { Container, Graphics } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { CrumbleFloor } from '../../game/wreck/CrumbleFloor';
import type { FallingMast } from '../../game/wreck/FallingMast';
import type { GiantJelly } from '../../game/abyss/GiantJelly';
import { GIANT_JELLY_TENTACLES } from '../../game/abyss/GiantJelly';
import type { SinkingCrate } from '../../game/abyss/SinkingCrate';
import { LURE_FISH_R, type LureShoal } from '../../game/abyss/LureShoal';
import { SIPHONOPHORE_NODE_R, SIPHONOPHORE_WAVE_S, type Siphonophore } from '../../game/abyss/Siphonophore';
import type { Shape } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';

// Flat greybox colours (greybox views are exempt from the palette rule).
const JELLY = 0xc4b5fd;
const JELLY_RIM = 0xede9fe;
/** The river's slick jellies: teal, so they read as another animal in the greybox too. */
const SLICK = 0x5eead4;
const SLICK_RIM = 0xccfbf1;
const STING = 0xff4d8d;
const CRATE = 0xf59e0b;
const CRATE_EDGE = 0x78350f;
const SIPHON = 0x67e8f9;
const SIPHON_ROPE = 0x0e7490;
const SCHOOL = 0xfef08a;
const PLANK = 0xa8a29e;
const PLANK_CRACK = 0xfb923c;
const MAST = 0xd6d3d1;
const MAST_EDGE = 0x57534e;
const RIGGING = 0x78716c;
const DUST = 0xd6d3d1;
const FISH = 0x1e293b;
const FISH_EDGE = 0x64748b;
const LURE = 0xa7f3d0;
const CURRENT = 0x7dd3fc;

/** Pseudo-random 0..1 from an integer (stable per piece). */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Greybox views of the Level 2 moving parts added in plan 09: the Abyss's living platforms (giant
 * jellyfish, sinking containers, the living ladder, lanternfish schools) and the wreck's collapse
 * (cracking floors, the falling mast, dust shaken off the ceilings while the wreck quakes). Drawn
 * above the darkness: what moves, carries or hurts must always be readable.
 */
export class AbyssGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private elapsed = 0;
  /** The art look draws the Abyss creatures and the shelves: skip them here (mast, current and dust stay). */
  public skipCreatures = false;
  /** The art look draws the river's current itself. */
  public skipCurrent = false;
  /** The art look draws the dust shaken off by the moray. */
  public skipDust = false;
  /** The art look draws the mast. */
  public skipMast = false;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const r = this.runtime;
    if (!this.skipCreatures) {
      for (const j of r.giantJellies) if (inBand(band, j.top.y - 20, j.top.y + GIANT_JELLY_TENTACLES + 40)) this.drawJelly(g, j);
      for (const c of r.crates) if (inBand(band, c.shape.y, c.shape.y + c.shape.h)) this.drawCrate(g, c);
      for (const s of r.siphonophores) if (inBand(band, s.def.top - 20, s.def.bottom + 20)) this.drawSiphonophore(g, s);
      for (const school of r.trench?.schools ?? []) if (inBand(band, school.y - school.r, school.y + school.r)) this.drawSchool(g, school);
      for (const floor of r.crumbles) this.drawCrumble(g, floor, band);
    }
    if (r.mast && !this.skipMast) this.drawMast(g, r.mast, band);
    if (!this.skipCreatures) for (const shoal of r.shoals) if (inBand(band, shoal.def.y - shoal.def.ry - 160, shoal.def.y + shoal.def.ry + 160)) this.drawShoal(g, shoal);
    if (!this.skipCurrent) this.drawCurrent(g, band);
    if (!this.skipDust) this.drawDust(g, band);
  }

  private drawJelly(g: Graphics, j: GiantJelly): void {
    const { x, y } = j.top;
    const w = j.w;
    // Local frame: `a` across the bell, `b` "down" (toward the tentacles). A river jelly lies on
    // its side (down = +X).
    const side = !!j.def.side;
    const P = (a: number, b: number): [number, number] => (side ? [x + b, y - a] : [x + a, y + b]);
    const p = (a: number, b: number) => P(a, b);
    // The bell: a dome over the grippy top line.
    g.moveTo(...p(-w / 2, 16))
      .bezierCurveTo(...p(-w / 2, -26), ...p(w / 2, -26), ...p(w / 2, 16))
      .closePath()
      .fill({ color: side ? SLICK : JELLY, alpha: 0.35 })
      .stroke({ width: 2, color: side ? SLICK_RIM : JELLY_RIM });
    g.moveTo(...p(-w / 2 + 6, 1)).lineTo(...p(w / 2 - 6, 1)).stroke({ width: 3, color: side ? SLICK_RIM : JELLY_RIM, alpha: 0.9 });
    // Stinging tentacles (the hazard box under the bell; a river jelly stings across its whole width).
    const tw = side ? w - 10 : w * 0.6;
    const strands = side ? 9 : 6;
    for (let i = 0; i < strands; i++) {
      const ta = -tw / 2 + (tw * (i + 0.5)) / strands;
      g.moveTo(...p(ta, 16));
      for (let k = 1; k <= 4; k++) g.lineTo(...p(ta + Math.sin(this.elapsed * 2 + i + k) * 4, 16 + (GIANT_JELLY_TENTACLES * k) / 4));
    }
    g.stroke({ width: 2, color: STING, alpha: 0.8 });
  }

  /** Lure fish: a dark little body with teeth and the glowing lure on a stalk ahead of it. */
  private drawShoal(g: Graphics, shoal: LureShoal): void {
    for (const f of shoal.fish) {
      const { x, y } = f.shape;
      const hx = f.heading.x;
      const hy = f.heading.y;
      const lit = f.darkFor <= 0;
      // Body: an oval along the heading, a tail behind.
      const pts: number[] = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const ex = Math.cos(a) * (LURE_FISH_R + 3);
        const ey = Math.sin(a) * (LURE_FISH_R - 2);
        pts.push(x + hx * ex - hy * ey, y + hy * ex + hx * ey);
      }
      g.poly(pts).fill({ color: FISH, alpha: lit ? 0.9 : 0.35 }).stroke({ width: 1.5, color: FISH_EDGE, alpha: lit ? 1 : 0.4 });
      g.poly([x - hx * 10 - hy * 6, y - hy * 10 + hx * 6, x - hx * 10 + hy * 6, y - hy * 10 - hx * 6, x - hx * 4, y - hy * 4]).fill({ color: FISH, alpha: lit ? 0.9 : 0.35 });
      // Teeth (it bites).
      g.moveTo(x + hx * 8 - hy * 3, y + hy * 8 + hx * 3).lineTo(x + hx * 11, y + hy * 11).lineTo(x + hx * 8 + hy * 3, y + hy * 8 - hx * 3).stroke({ width: 1.5, color: STING, alpha: lit ? 1 : 0.4 });
      // The lure on its stalk.
      const lx = x + hx * 10;
      const ly = y + hy * 10 - 6;
      g.moveTo(x + hx * 4, y + hy * 4 - 4).lineTo(lx, ly).stroke({ width: 1, color: FISH_EDGE });
      if (lit) g.circle(lx, ly, 3.5).fill({ color: LURE }).circle(lx, ly, 7).fill({ color: LURE, alpha: 0.25 });
    }
  }

  /** The river (plan 10): streaks of current flowing along gravity across the view. */
  private drawCurrent(g: Graphics, band: WorldBand): void {
    if (!this.runtime.sideways || !Number.isFinite(band.top + band.bottom)) return;
    // Only the river flows; the lying wreck is also sideways, but still water.
    const river = this.runtime.level.abyss?.find((b) => b.side && b.restartAt);
    if (!river || band.bottom < river.top || band.top > river.bottom) return;
    for (let i = 0; i < 26; i++) {
      const t = (this.elapsed * (0.5 + hash(i) * 0.4) + hash(i + 13)) % 1;
      const y = band.top + hash(i + 29) * (band.bottom - band.top);
      const x = -20 + t * 490;
      g.moveTo(x, y).lineTo(x + 24 + 20 * hash(i + 3), y).stroke({ width: 1.5, color: CURRENT, alpha: 0.35 * Math.sin(t * Math.PI) });
    }
  }

  private drawCrate(g: Graphics, c: SinkingCrate): void {
    const s = c.shape;
    g.rect(s.x, s.y, s.w, s.h).fill({ color: CRATE, alpha: 0.75 }).stroke({ width: 2, color: CRATE_EDGE });
    for (let x = s.x + 12; x < s.x + s.w - 4; x += 12) g.moveTo(x, s.y + 3).lineTo(x, s.y + s.h - 3);
    g.stroke({ width: 1, color: CRATE_EDGE, alpha: 0.6 });
    // Bubbles leaking while it sinks.
    if (c.drop > 1) {
      for (let i = 0; i < 3; i++) {
        const t = (this.elapsed * 0.8 + i / 3) % 1;
        g.circle(s.x + s.w * (0.3 + 0.2 * i), s.y - t * 40, 2 + i).stroke({ width: 1, color: DUST, alpha: 1 - t });
      }
    }
  }

  private drawSiphonophore(g: Graphics, s: Siphonophore): void {
    const pts = s.nodes.map((n) => n.shape as { x: number; y: number });
    g.moveTo(pts[0].x, pts[0].y + 30);
    for (const p of pts) g.lineTo(p.x, p.y);
    g.stroke({ width: 3, color: SIPHON_ROPE, alpha: 0.8 });
    const n = pts.length;
    pts.forEach((p, i) => {
      // The light wave runs up the rope from the touched node.
      let glow = 0.35;
      if (s.waveAge >= 0) {
        const front = s.waveFrom + (s.waveAge / SIPHONOPHORE_WAVE_S) * n;
        const d = Math.abs(i - front);
        if (i >= s.waveFrom && d < 1.5) glow = 1 - d / 1.5 * 0.6;
      }
      g.circle(p.x, p.y, SIPHONOPHORE_NODE_R).fill({ color: SIPHON, alpha: glow }).stroke({ width: 2, color: SIPHON });
    });
  }

  private drawSchool(g: Graphics, school: { x: number; y: number; r: number; darkFor: number }): void {
    if (school.darkFor > 0) return;
    for (let i = 0; i < 14; i++) {
      const a = this.elapsed * (0.4 + hash(i) * 0.3) + hash(i + 50) * Math.PI * 2;
      const rr = school.r * (0.3 + 0.6 * hash(i + 9));
      g.circle(school.x + Math.cos(a) * rr, school.y + Math.sin(a * 1.3) * rr * 0.5, 2).fill({ color: SCHOOL, alpha: 0.85 });
    }
  }

  private drawCrumble(g: Graphics, floor: CrumbleFloor, band: WorldBand): void {
    const s = floor.collider.shape;
    if (s.kind === 'rect') {
      if (!inBand(band, s.y - 10, s.y + s.h + 200)) return;
      if (floor.state === 'fallen') {
        // Pieces tumbling down for a moment.
        const t = Math.min(1, floor.fallenFor / 0.9);
        if (t >= 1) return;
        const gx = this.runtime.sideways ? 1 : 0;
        const fall = t * t * 180;
        for (let i = 0; i < 4; i++) {
          const along = (i + 0.5) / 4;
          const px = gx ? s.x + fall + i * 4 : s.x + s.w * along - 8 + 0;
          const py = gx ? s.y + s.h * along - 8 : s.y + fall + i * 4;
          g.rect(px, py, gx ? s.w : 16, gx ? 16 : s.h).fill({ color: PLANK, alpha: 1 - t });
        }
        return;
      }
      const jitter = floor.state === 'cracking' ? Math.sin(this.elapsed * 50) * 1.5 : 0;
      g.rect(s.x + jitter, s.y, s.w, s.h).fill({ color: PLANK }).stroke({ width: 1.5, color: floor.state === 'cracking' ? PLANK_CRACK : MAST_EDGE });
      this.drawCracks(g, s, floor);
    } else if (s.kind === 'capsule') {
      if (!inBand(band, Math.min(s.ay, s.by) - 20, Math.max(s.ay, s.by) + 200)) return;
      if (floor.state === 'fallen') return;
      const jitter = floor.state === 'cracking' ? Math.sin(this.elapsed * 50) * 1.5 : 0;
      // Stairs: steps along the slope.
      g.moveTo(s.ax + jitter, s.ay).lineTo(s.bx + jitter, s.by).stroke({ width: s.r * 2, color: PLANK, cap: 'round' });
      const steps = 9;
      for (let i = 1; i < steps; i++) {
        const u = i / steps;
        const x = s.ax + (s.bx - s.ax) * u + jitter;
        const y = s.ay + (s.by - s.ay) * u;
        g.moveTo(x, y - s.r).lineTo(x, y + s.r);
      }
      g.stroke({ width: 1.5, color: floor.state === 'cracking' ? PLANK_CRACK : MAST_EDGE });
    }
  }

  private drawCracks(g: Graphics, s: Shape & { kind: 'rect' }, floor: CrumbleFloor): void {
    if (floor.state !== 'cracking') return;
    const n = 1 + Math.floor(floor.progress * 4);
    for (let i = 0; i < n; i++) {
      const cx = s.x + s.w * (0.2 + 0.6 * hash(i + s.x));
      g.moveTo(cx, s.y).lineTo(cx + 5, s.y + s.h / 2).lineTo(cx - 3, s.y + s.h);
    }
    g.stroke({ width: 1.5, color: PLANK_CRACK });
  }

  private drawMast(g: Graphics, mast: FallingMast, band: WorldBand): void {
    const base = mast.point(0);
    const tip = mast.tip;
    if (!inBand(band, Math.min(base.y, tip.y) - 40, Math.max(base.y, tip.y) + 40)) return;
    g.moveTo(base.x, base.y).lineTo(tip.x, tip.y).stroke({ width: 18, color: MAST, cap: 'round' });
    g.moveTo(base.x, base.y).lineTo(tip.x, tip.y).stroke({ width: 2, color: MAST_EDGE, alpha: 0.5 });
    for (const yard of mast.def.yards) {
      const a = mast.point(yard.at, -yard.half);
      const b = mast.point(yard.at, yard.half);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 16, color: MAST, cap: 'round' });
      // Rigging from the yard ends down to the deck by the foot.
      g.moveTo(a.x, a.y).lineTo(mast.point(0, -yard.half * 0.6).x, base.y).moveTo(b.x, b.y).lineTo(mast.point(0, yard.half * 0.6).x, base.y);
      g.stroke({ width: 1, color: RIGGING, alpha: 0.7 });
    }
  }

  /** While the moray gathers for a strike, dust and flakes trickle from the ceilings in view. */
  private drawDust(g: Graphics, band: WorldBand): void {
    const rumble = this.runtime.quakes?.rumble ?? 0;
    if (rumble <= 0.01 || !Number.isFinite(band.top + band.bottom)) return;
    const n = Math.round(30 * rumble);
    for (let i = 0; i < n; i++) {
      const fall = (this.elapsed * (0.6 + hash(i) * 0.5) + hash(i + 7)) % 1;
      const x = 40 + hash(i + 3) * 370;
      const y = band.top + fall * (band.bottom - band.top);
      g.rect(x, y, 2, 3).fill({ color: DUST, alpha: 0.6 * rumble * (1 - fall) });
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
