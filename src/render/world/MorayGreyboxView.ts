import { Container, Graphics } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { Crack } from '../../game/moray/CrackedRoof';
import type { MorayBurrows } from '../../game/moray/MorayBurrows';
import type { MorayChase } from '../../game/moray/MorayChase';
import type { MorayHunter } from '../../game/moray/MorayHunter';
import { MORAY as M } from '../../game/moray/morayConstants';
import { inHide, type HideZone } from '../../game/reef/HideZone';
import type { Vec2 } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';
import { dashed, dashedCircle } from './dashed';

// Flat greybox colours (greybox views are exempt from the palette rule).
const SKIN = 0x4f8f3a;
const SKIN_DARK = 0x35662a;
const SKIN_EDGE = 0xa4d77f;
const EYE = 0xffe14d;
const EYE_CALM = 0x8c9a4a;
const JAWS = 0xff3b30;
const MOUTH = 0x12200f;
const LINE = 0xffb020;
const HOLE = 0x05080c;
const HOLE_EDGE = 0x5b6a78;
const CRACK = 0xfff3c4;
const SUN = 0xffe9a0;
const NICHE = 0x7dd3fc;
const SMOKE = 0x9aa4ae;
const STARS = 0xffe14d;
const COLLAR = 0xff3b30;
const ROAR = 0xffd9a0;

/** Body: this many links, this far apart (px). */
const LINKS = 15;
const LINK_GAP = 15;

/**
 * Greybox look of the moray, its arena and the hides (plan 13 §5). Until Level 3 has its art, both
 * graphic modes show it. It lies above the darkness: warnings and the edges of safe places are part
 * of the mechanics and must never hide in the dark. The jaws are red only while they hurt.
 */
export class MorayGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  /** Where each free moray's body lies (points behind the head, nearest first). */
  private readonly trails = new Map<MorayHunter, Vec2[]>();
  private time = 0;
  /** An art view draws the burrows and niches: leave them out. */
  public artBurrows = false;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    const g = this.g.clear();
    const reef = this.runtime.reef;
    if (!reef) return;
    for (const hide of this.runtime.level.hides ?? []) if (!this.artBurrows || hide.kind !== 'niche') this.drawHide(g, hide, band);
    for (const crack of reef.roof?.cracks ?? []) this.drawCrack(g, crack, band);
    if (!this.artBurrows) for (const b of reef.burrows) this.drawBurrows(g, b, band);
    for (const c of reef.chases) this.drawChase(g, c, band);
    for (const h of reef.hunters) this.drawHunter(g, h);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private drawHide(g: Graphics, hide: HideZone, band: WorldBand): void {
    const s = hide.shape;
    const top = s.kind === 'rect' ? s.y : s.y - s.r;
    const bottom = s.kind === 'rect' ? s.y + s.h : s.y + s.r;
    if (!inBand(band, top, bottom)) return;
    const used = inHide(hide, this.runtime.player.body.position);
    const color = hide.kind === 'niche' ? NICHE : SMOKE;
    if (s.kind === 'rect') g.rect(s.x, s.y, s.w, s.h);
    else g.circle(s.x, s.y, s.r);
    g.fill({ color, alpha: hide.kind === 'smoke' ? 0.28 : used ? 0.2 : 0.07 }).stroke({ width: used ? 4 : 2, color, alpha: used ? 1 : 0.7 });
  }

  private drawCrack(g: Graphics, crack: Crack, band: WorldBand): void {
    const { x, y, sun } = crack.def;
    if (!inBand(band, Math.min(y - 60, sun.y), Math.max(y + 60, sun.y + sun.h))) return;
    if (crack.broken) {
      const flash = Math.max(0, 1 - crack.age / 0.5);
      g.rect(sun.x, sun.y, sun.w, sun.h).fill({ color: SUN, alpha: 0.24 + 0.5 * flash }).stroke({ width: 2.5, color: SUN, alpha: 0.9 });
      return;
    }
    // Its turn comes later: only a faint web.
    if (this.runtime.reef?.roof?.active !== crack) {
      this.web(g, x, y);
      g.stroke({ width: 1.5, color: CRACK, alpha: 0.28 });
      return;
    }
    // Bait lies close enough: the web pulses.
    const baited = (this.runtime.trench?.flashes ?? []).some((f) => Math.hypot(f.x - x, f.y - y) <= M.CRACK_R);
    const pulse = baited ? 0.5 + 0.5 * Math.sin(this.time * 16) : 0;
    this.web(g, x, y);
    g.stroke({ width: 2.5 + pulse * 2, color: CRACK, alpha: 0.85 + 0.15 * pulse });
    g.circle(x, y, 14 + pulse * 5).stroke({ width: 2, color: CRACK, alpha: 0.6 + 0.4 * pulse });
    // How near a shot must be.
    dashedCircle(g, x, y, M.CRACK_R);
    g.stroke({ width: 2, color: CRACK, alpha: 0.35 + 0.4 * pulse });
  }

  private web(g: Graphics, x: number, y: number): void {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3;
      const r = 24 + ((i * 7) % 5) * 5;
      g.moveTo(x, y)
        .lineTo(x + Math.cos(a + 0.25) * r * 0.5, y + Math.sin(a + 0.25) * r * 0.5)
        .lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  }

  /** The moray climbing its tunnel behind the rock: a shadow with the red lamp of its collar. */
  private drawChase(g: Graphics, c: MorayChase, band: WorldBand): void {
    this.drawBurrows(g, c.brain, band, c.running);
    if (!c.running || c.brain.phase === 'strike' || c.brain.phase === 'hold' || !inBand(band, c.trail - 40, c.trail + 260)) return;
    const next = c.brain.from.x;
    const x = next < (c.def.left + c.def.right) / 2 ? c.def.left - 12 : c.def.right + 12;
    for (let i = 12; i >= 0; i--) g.circle(x + Math.sin(this.time * 6 - i * 0.6) * 9, c.trail + i * 17, 17 - i).fill({ color: SKIN_DARK, alpha: 0.75 - i * 0.04 });
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 9);
    g.circle(x, c.trail + 24, 26).fill({ color: COLLAR, alpha: 0.12 + 0.2 * pulse });
    g.circle(x, c.trail + 24, 6).fill({ color: COLLAR });
  }

  private drawBurrows(g: Graphics, b: MorayBurrows, band: WorldBand, active = true): void {
    const middle = (b.def.left + b.def.right) / 2;
    // A break-out has no hole of its own: one shows up where the rock is about to burst.
    const holes = active && b.active < 0 && b.phase !== 'prowl' ? [...b.def.burrows, b.from] : b.def.burrows;
    holes.forEach((hole, i) => {
      if (!inBand(band, hole.y - 60, hole.y + 60)) return;
      g.circle(hole.x, hole.y, 30).fill({ color: HOLE }).stroke({ width: 3, color: HOLE_EDGE });
      if (!active || b.phase !== 'telegraph' || i !== (b.active < 0 ? b.def.burrows.length : b.active)) return;
      const blink = 0.6 + 0.4 * Math.sin(this.time * 22);
      const side = hole.x < middle ? 1 : -1;
      g.circle(hole.x + side * 6, hole.y - 8, 6).circle(hole.x + side * 6, hole.y + 8, 6).fill({ color: EYE, alpha: blink });
      dashed(g, hole.x, hole.y, b.target.x, b.target.y);
      g.stroke({ width: 3, color: LINE, alpha: 0.3 + 0.7 * b.progress });
      g.circle(b.target.x, b.target.y, M.HEAD_R).stroke({ width: 2, color: LINE, alpha: 0.3 + 0.7 * b.progress });
    });
    if (b.phase === 'prowl' || b.phase === 'telegraph') return;
    const from = b.from;
    g.moveTo(from.x, from.y).lineTo(b.head.x, b.head.y).stroke({ width: M.HEAD_R * 1.7, color: SKIN, cap: 'round' });
    // Aim along the strike even when the head is back in its hole.
    this.drawHead(g, b.head, Math.atan2(b.target.y - from.y, b.target.x - from.x), { hurts: b.collider.enabled, alert: true, open: b.phase === 'strike' });
  }

  private drawHunter(g: Graphics, h: MorayHunter): void {
    if (h.ring) {
      const fade = 1 - h.ring.radius / M.ROAR_REACH;
      g.circle(h.ring.at.x, h.ring.at.y, h.ring.radius).stroke({ width: M.ROAR_WIDTH, color: ROAR, alpha: 0.12 + 0.4 * fade });
      g.circle(h.ring.at.x, h.ring.at.y, h.ring.radius + M.ROAR_WIDTH / 2).stroke({ width: 3, color: ROAR, alpha: 0.3 + 0.6 * fade });
    }
    if (!h.present) {
      this.trails.delete(h);
      return;
    }
    const trail = this.follow(h);
    if (h.state === 'aim') {
      dashed(g, h.head.x, h.head.y, h.strikeAt.x, h.strikeAt.y, 14, 9);
      g.stroke({ width: 3 + 2 * h.progress, color: LINE, alpha: 0.3 + 0.7 * h.progress });
      g.circle(h.strikeAt.x, h.strikeAt.y, M.HEAD_R).stroke({ width: 3, color: LINE, alpha: 0.3 + 0.7 * h.progress });
    }
    if (h.state === 'roar') {
      // The water trembles around it before the ring runs out.
      for (let i = 0; i < 3; i++) g.circle(h.head.x, h.head.y, 34 + i * 14 + Math.sin(this.time * 40 + i * 2) * 5).stroke({ width: 2.5, color: ROAR, alpha: 0.25 + 0.6 * h.progress });
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      const r = M.HEAD_R * (1 - (i / LINKS) * 0.72);
      g.circle(trail[i].x, trail[i].y, r).fill({ color: i % 2 ? SKIN_DARK : SKIN });
    }
    this.drawHead(g, h.head, Math.atan2(h.facing.y, h.facing.x), {
      hurts: h.collider.enabled,
      alert: h.state === 'aim' || h.state === 'lunge' || h.state === 'roar',
      open: h.state === 'aim' || h.state === 'lunge' || h.state === 'roar',
    });
    if (h.state === 'stunned') {
      for (let i = 0; i < 4; i++) {
        const a = this.time * 5 + (i * Math.PI) / 2;
        g.star(h.head.x + Math.cos(a) * 30, h.head.y - 26 + Math.sin(a) * 9, 5, 6, 3).fill({ color: STARS });
      }
    }
  }

  private drawHead(g: Graphics, p: Vec2, angle: number, look: { hurts: boolean; alert: boolean; open: boolean }): void {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const at = (along: number, side: number): [number, number] => [p.x + c * along - s * side, p.y + s * along + c * side];
    const R = M.HEAD_R;
    g.moveTo(...at(-R * 0.7, 0)).lineTo(...at(R * 0.4, 0)).stroke({ width: R * 2 + 4, color: SKIN_EDGE, cap: 'round' });
    g.moveTo(...at(-R * 0.7, 0)).lineTo(...at(R * 0.4, 0)).stroke({ width: R * 2, color: SKIN, cap: 'round' });
    const gape = look.open ? 13 : 4;
    g.poly([...at(R * 0.1, 0), ...at(R * 1.4, -gape), ...at(R * 1.4, gape)]).fill({ color: look.hurts ? JAWS : MOUTH });
    const eye = look.alert ? 5 : 3.5;
    g.circle(...at(-2, -R * 0.6), eye).circle(...at(-2, R * 0.6), eye).fill({ color: look.alert ? EYE : EYE_CALM });
  }

  /** The body follows the path of the head, one link every `LINK_GAP` px. */
  private follow(h: MorayHunter): Vec2[] {
    let trail = this.trails.get(h);
    if (!trail || trail.length === 0 || Math.hypot(trail[0].x - h.head.x, trail[0].y - h.head.y) > 200) {
      trail = Array.from({ length: LINKS }, (_, i) => ({ x: h.head.x, y: h.head.y + (i + 1) * LINK_GAP }));
      this.trails.set(h, trail);
    }
    let lead: Vec2 = h.head;
    for (const link of trail) {
      const dx = link.x - lead.x;
      const dy = link.y - lead.y;
      const d = Math.hypot(dx, dy);
      if (d > LINK_GAP) {
        link.x = lead.x + (dx / d) * LINK_GAP;
        link.y = lead.y + (dy / d) * LINK_GAP;
      }
      lead = link;
    }
    return trail;
  }
}
