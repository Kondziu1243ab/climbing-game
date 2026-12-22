import { Container, Graphics } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { BubbleZone } from '../../game/reef/BubbleZone';
import type { ClamCatapult } from '../../game/reef/ClamCatapult';
import type { Pufferfish } from '../../game/reef/Pufferfish';
import { REEF as R } from '../../game/reef/reefConstants';
import type { RideAnimal } from '../../game/reef/RideAnimal';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { inBand, type WorldBand } from '../looks/worldBand';
import { drawStream } from './StreamView';

// Flat greybox colours (greybox views are exempt from the palette rule).
const BUBBLES = 0x67e8f9;
const BUBBLE = 0xecfeff;
const PUFFER_CALM = 0xfde047;
const PUFFER = 0xbef264;
const PUFFER_EDGE = 0x3f6212;
const CLAM = 0x2dd4bf;
const CLAM_EDGE = 0xccfbf1;
const TURTLE = 0x65a30d;
const MANTA = 0x3b82f6;
const BACK = 0xf0fdf4;
const TRACK = 0xffffff;
const PEARL = 0xfdf4ff;
const GLOW = 0xffd166;
const GLOW_FULL = 0xff5a36;
const DARK = 0x0f172a;

/** Stable pseudo-random 0..1. */
const hash = (n: number): number => {
  const s = Math.sin(n * 91.7 + 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Greybox look of the reef's waters and helpful creatures, the pearls (secrets) and the hero's glow
 * from standing still (plan 13 §5). Above the darkness: edges and warnings belong to the mechanics.
 */
export class ReefGreyboxView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private time = 0;
  /** An art view draws the pufferfish: leave them out. */
  public artPuffers = false;

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    const g = this.g.clear();
    const { reef, level, secretsFound } = this.runtime;
    if (!reef) return;
    for (const s of reef.streams) drawStream(g, s, this.time, band);
    for (const b of reef.bubbles) this.drawBubbles(g, b, band);
    for (const r of reef.rides) this.drawRide(g, r, band);
    for (const c of reef.clams) this.drawClam(g, c, band);
    if (!this.artPuffers) for (const p of reef.puffers) this.drawPuffer(g, p, band);
    for (const s of level.secrets ?? []) {
      if (secretsFound.has(s.id) || !inBand(band, s.y - 20, s.y + 20)) continue;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);
      g.circle(s.x, s.y, 15 + pulse * 4).fill({ color: PEARL, alpha: 0.18 });
      g.circle(s.x, s.y, 9).fill({ color: PEARL }).stroke({ width: 2, color: 0xe879f9 });
      g.circle(s.x - 3, s.y - 3, 2.5).fill({ color: 0xffffff });
    }
    this.drawGlow(g, reef.glow.level);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  /** The ring closes in on the hero and turns red: at the end of it the moray attacks. */
  private drawGlow(g: Graphics, level: number): void {
    if (level <= 0 || this.runtime.isFailing) return;
    const { x, y } = this.runtime.player.body.position;
    const full = level >= 1;
    const color = full ? GLOW_FULL : GLOW;
    const blink = full ? 0.6 + 0.4 * Math.sin(this.time * 30) : 0.45 + 0.55 * level;
    g.circle(x, y, C.PLAYER_PHYSICS_R + 6 + 12 * level).fill({ color, alpha: 0.1 + 0.22 * level });
    g.circle(x, y, C.PLAYER_PHYSICS_R + 6 + 58 * (1 - level)).stroke({ width: 2 + 2 * level, color, alpha: blink });
  }

  private drawBubbles(g: Graphics, b: BubbleZone, band: WorldBand): void {
    const strength = b.on ? 1 : b.warning * 0.5;
    const r = b.def.rect;
    if (strength <= 0 || !inBand(band, r.y, r.y + r.h)) return;
    g.rect(r.x, r.y, r.w, r.h).fill({ color: BUBBLES, alpha: 0.1 * strength });
    if (b.on) g.rect(r.x, r.y, r.w, r.h).stroke({ width: 2, color: BUBBLES, alpha: 0.7, alignment: 1 });
    const n = Math.min(90, Math.round((r.w * r.h) / 4500));
    for (let i = 0; i < n; i++) {
      const y = r.y + r.h - ((hash(i) * r.h + this.time * (110 + 70 * hash(i + 11))) % r.h);
      if (!inBand(band, y - 6, y + 6)) continue;
      const x = r.x + 8 + hash(i + 29) * (r.w - 16) + Math.sin(this.time * 2 + i) * 5;
      g.circle(x, y, 2 + 3 * hash(i + 43)).stroke({ width: 1.5, color: BUBBLE, alpha: 0.6 * strength });
    }
  }

  private drawPuffer(g: Graphics, p: Pufferfish, band: WorldBand): void {
    const { x, y, r } = p.shape;
    if (!inBand(band, y - 60, y + 60)) return;
    const big = p.state !== 'calm';
    const jitter = p.state === 'warning' ? Math.sin(this.time * 60) * 2.5 : 0;
    const blink = p.state === 'warning' && Math.sin(this.time * 24) > 0;
    if (big) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.moveTo(x + jitter + Math.cos(a) * r, y + Math.sin(a) * r).lineTo(x + jitter + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
      }
      g.stroke({ width: 2, color: PUFFER_EDGE });
    } else if (!p.def.cork) {
      // How near it lets the hero come.
      g.circle(x, y, R.PUFF_HERO_R).stroke({ width: 1, color: PUFFER_CALM, alpha: 0.22 });
    }
    g.circle(x + jitter, y, r).fill({ color: blink ? 0xffffff : big ? PUFFER : PUFFER_CALM }).stroke({ width: 2.5, color: PUFFER_EDGE });
    g.circle(x + jitter - r * 0.35, y - r * 0.2, r * 0.14 + 1).circle(x + jitter + r * 0.35, y - r * 0.2, r * 0.14 + 1).fill({ color: DARK });
  }

  private drawClam(g: Graphics, c: ClamCatapult, band: WorldBand): void {
    const { x, y, w, h } = c.shape;
    if (!inBand(band, y - 400, y + 40)) return;
    const shake = c.state === 'charging' ? Math.sin(this.time * 55) * 3 * c.progress : 0;
    const mid = x + w / 2 + shake;
    const shut = c.state === 'shut';
    g.poly([mid - w / 2, y, mid + w / 2, y, mid + w * 0.36, y + h + 8, mid - w * 0.36, y + h + 8]).fill({ color: CLAM }).stroke({ width: 2, color: CLAM_EDGE });
    // The lid: folded back, or closed over the floor.
    if (shut) g.ellipse(mid, y - 3, w / 2, 15).fill({ color: CLAM }).stroke({ width: 2, color: CLAM_EDGE });
    else {
      const back = c.dir.x > 0 ? -1 : 1;
      g.moveTo(mid + (back * w) / 2, y).lineTo(mid + back * (w / 2 + 12), y - 34).stroke({ width: 7, color: CLAM, cap: 'round' });
    }
    if (shut) return;
    // Where it throws: an arrow, and dots of the real flight.
    const from = { x: c.def.x, y: c.def.y - C.PLAYER_PHYSICS_R };
    const tip = { x: from.x + c.dir.x * 56, y: from.y + c.dir.y * 56 };
    g.moveTo(from.x, from.y).lineTo(tip.x, tip.y).stroke({ width: 4, color: CLAM_EDGE, alpha: 0.35 + 0.65 * c.progress, cap: 'round' });
    const a = Math.atan2(c.dir.y, c.dir.x);
    g.poly([tip.x + Math.cos(a) * 12, tip.y + Math.sin(a) * 12, tip.x + Math.cos(a + 2.3) * 11, tip.y + Math.sin(a + 2.3) * 11, tip.x + Math.cos(a - 2.3) * 11, tip.y + Math.sin(a - 2.3) * 11]).fill({
      color: CLAM_EDGE,
      alpha: 0.35 + 0.65 * c.progress,
    });
    for (const p of this.runtime.physics.predict(from, c.launch, C.PLAYER_PHYSICS_R, 0.9, 12)) g.circle(p.x, p.y, 3);
    g.fill({ color: CLAM_EDGE, alpha: 0.3 + 0.6 * c.progress });
  }

  private drawRide(g: Graphics, r: RideAnimal, band: WorldBand): void {
    const pts = r.track.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      if (inBand(band, Math.min(pts[i].y, pts[i + 1].y), Math.max(pts[i].y, pts[i + 1].y))) g.moveTo(pts[i].x, pts[i].y).lineTo(pts[i + 1].x, pts[i + 1].y);
    }
    g.stroke({ width: 1.5, color: TRACK, alpha: 0.18 });
    const { x, y } = r.back;
    if (!inBand(band, y - 40, y + 60)) return;
    const { w, h } = r.shape;
    const f = r.facing;
    const flap = Math.sin(this.time * 4) * 8;
    if (r.def.kind === 'turtle') {
      g.ellipse(x, y + h * 0.9, w / 2, h).fill({ color: TURTLE });
      g.circle(x + f * (w / 2 + 9), y + h * 0.7, 9).fill({ color: TURTLE });
      g.circle(x + f * (w / 2 + 12), y + h * 0.5, 2).fill({ color: DARK });
      g.ellipse(x + f * 22, y + h * 1.7, 9, 13 + flap * 0.6).ellipse(x - f * 24, y + h * 1.6, 8, 10 - flap * 0.6).fill({ color: TURTLE });
      if (r.state === 'waiting' && r.along > 1) g.circle(x, y - 40, 4 + Math.sin(this.time * 6) * 2).fill({ color: BACK, alpha: 0.8 });
    } else {
      g.poly([x - w / 2 - 16, y + 6 + flap, x, y - 2, x + w / 2 + 16, y + 6 + flap, x, y + h + 14]).fill({ color: MANTA });
    }
    // The back holds the hero: a bright edge like on every hold.
    g.moveTo(x - w / 2, y + 1).lineTo(x + w / 2, y + 1).stroke({ width: 4, color: BACK });
  }
}
