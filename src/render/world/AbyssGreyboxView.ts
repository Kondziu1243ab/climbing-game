import { Container, Graphics } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { CrumbleFloor } from '../../game/wreck/CrumbleFloor';
import type { FallingMast } from '../../game/wreck/FallingMast';
import type { GiantJelly } from '../../game/abyss/GiantJelly';
import { GIANT_JELLY_TENTACLES } from '../../game/abyss/GiantJelly';
import type { SinkingCrate } from '../../game/abyss/SinkingCrate';
import { SIPHONOPHORE_NODE_R, SIPHONOPHORE_WAVE_S, type Siphonophore } from '../../game/abyss/Siphonophore';
import type { Shape } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';

// Flat greybox colours (greybox views are exempt from the palette rule).
const JELLY = 0xc4b5fd;
const JELLY_RIM = 0xede9fe;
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

/** Pseudo-random 0..1 from an integer (stable per piece). */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Greybox views of the Level 2 moving parts added in plan 09: the Abyss's living platforms (giant
 * jellyfish, sinking containers, the living ladder, lanternfish schools) and the wreck's collapse
 * (cracking floors, the falling mast, dust shaken off the ceilings while the moray strikes). Drawn
 * above the darkness: what moves, carries or hurts must always be readable.
 */
export class AbyssGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private elapsed = 0;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const r = this.runtime;
    for (const j of r.giantJellies) if (inBand(band, j.top.y - 20, j.top.y + GIANT_JELLY_TENTACLES + 40)) this.drawJelly(g, j);
    for (const c of r.crates) if (inBand(band, c.shape.y, c.shape.y + c.shape.h)) this.drawCrate(g, c);
    for (const s of r.siphonophores) if (inBand(band, s.def.top - 20, s.def.bottom + 20)) this.drawSiphonophore(g, s);
    for (const school of r.trench?.schools ?? []) if (inBand(band, school.y - school.r, school.y + school.r)) this.drawSchool(g, school);
    for (const floor of r.crumbles) this.drawCrumble(g, floor, band);
    if (r.mast) this.drawMast(g, r.mast, band);
    this.drawDust(g, band);
  }

  private drawJelly(g: Graphics, j: GiantJelly): void {
    const { x, y } = j.top;
    const w = j.w;
    // The bell: a dome over the grippy top line.
    g.moveTo(x - w / 2, y + 16)
      .bezierCurveTo(x - w / 2, y - 26, x + w / 2, y - 26, x + w / 2, y + 16)
      .closePath()
      .fill({ color: JELLY, alpha: 0.35 })
      .stroke({ width: 2, color: JELLY_RIM });
    g.moveTo(x - w / 2 + 6, y + 1).lineTo(x + w / 2 - 6, y + 1).stroke({ width: 3, color: JELLY_RIM, alpha: 0.9 });
    // Stinging tentacles (the hazard box under the bell).
    const tw = w * 0.6;
    for (let i = 0; i < 6; i++) {
      const tx = x - tw / 2 + (tw * (i + 0.5)) / 6;
      g.moveTo(tx, y + 16);
      for (let k = 1; k <= 4; k++) {
        const wy = y + 16 + (GIANT_JELLY_TENTACLES * k) / 4;
        g.lineTo(tx + Math.sin(this.elapsed * 2 + i + k) * 4, wy);
      }
    }
    g.stroke({ width: 2, color: STING, alpha: 0.8 });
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
        for (let i = 0; i < 4; i++) {
          const px = s.x + (s.w * (i + 0.5)) / 4;
          g.rect(px - 8, s.y + t * t * 180 + i * 4, 16, s.h).fill({ color: PLANK, alpha: 1 - t });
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
    if (mast.state === 'gone') return;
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
