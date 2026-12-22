import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { BubbleZone } from '../../../game/reef/BubbleZone';
import type { StreamForceZone, Vec2 } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import type { LifeTextures } from '../art/lifeTextures';
import { REEF_ART as C } from '../art/reefPalette';

/** Lanes of streaks across a current (share of its half width) and the way between two of them. */
const LANES = [-0.62, -0.2, 0.22, 0.62];
const GAP = 110;
/** Bubbles of the foam that boils under an urchin plugging a current. */
const CHURN = 12;
/** Bubbles of the whirl that puts the hero back on a ledge. */
const WHIRL = 16;
const WHIRL_S = 0.7;

const hash = (n: number): number => {
  const s = Math.sin(n * 91.7 + 47.3) * 43758.5453;
  return s - Math.floor(s);
};

interface Path {
  points: readonly Vec2[];
  lengths: number[];
  total: number;
}

interface Stream {
  zone: StreamForceZone;
  root: Container;
  path: Path;
  streaks: Sprite[];
  top: number;
  bottom: number;
}

interface Bubbles {
  zone: BubbleZone;
  root: Container;
  bubbles: Sprite[];
}

interface Churn {
  root: Container;
  bubbles: Sprite[];
  x: number;
  y: number;
}

/**
 * The water of the reef in its art look (plan 14 §3.4). Currents are ribbons with bright edges whose
 * streaks move at the very speed of the water; water full of bubbles is pearly and rises; foam boils
 * before an urchin that plugs a current, and a whirl of bubbles carries the stung hero back.
 */
export class ReefWaterView {
  public readonly container = new Container({ label: 'reef-water' });
  private readonly streams: Stream[] = [];
  private readonly zones: Bubbles[] = [];
  private readonly churns: Churn[] = [];
  private readonly whirl: Sprite[] = [];
  private readonly last: Vec2 = { x: NaN, y: NaN };
  private whirlLeft = 0;
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
    private readonly life: LifeTextures,
  ) {
    for (const zone of runtime.reef?.streams ?? []) this.streams.push(this.buildStream(zone));
    for (const zone of runtime.reef?.bubbles ?? []) this.zones.push(this.buildBubbles(zone));
    for (const solid of runtime.level.solids) {
      const s = solid.shape;
      if (solid.surface !== 'HAZARD' || s.kind !== 'circle') continue;
      if (this.streams.some((st) => s.y > st.top && s.y < st.bottom && Math.abs(st.zone.points[0].x - s.x) < st.zone.halfWidth)) this.churns.push(this.buildChurn(s.x, s.y + s.r));
    }
    for (let i = 0; i < WHIRL; i++) {
      const b = new Sprite({ texture: life.bubble, anchor: 0.5, visible: false });
      this.whirl.push(b);
    }
    this.container.addChild(...this.whirl);
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    this.time += dt;
    for (const s of this.streams) this.showStream(s, band);
    for (const z of this.zones) this.showBubbles(z, band);
    for (const c of this.churns) this.showChurn(c, band);
    this.showWhirl(dt, reducedMotion);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private buildStream(zone: StreamForceZone): Stream {
    const root = new Container();
    const pts = zone.points;
    const lengths = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
    const total = lengths.reduce((a, b) => a + b, 0);
    // The ribbon itself never moves: drawn once.
    const ribbon = new Graphics();
    pts.forEach((p, i) => (i === 0 ? ribbon.moveTo(p.x, p.y) : ribbon.lineTo(p.x, p.y)));
    ribbon.stroke({ width: zone.halfWidth * 2, color: C.stream, alpha: 0.2, cap: 'butt', join: 'round' });
    for (const side of [-1, 1]) {
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const x = p.x - ((b.y - a.y) / d) * side * zone.halfWidth;
        const y = p.y + ((b.x - a.x) / d) * side * zone.halfWidth;
        if (i === 0) ribbon.moveTo(x, y);
        else ribbon.lineTo(x, y);
      });
      ribbon.stroke({ width: 2.5, color: C.streamEdge, alpha: 0.6 });
    }
    root.addChild(ribbon);
    // The great current out of the arena is a column of white foam.
    const great = zone.halfWidth > 150;
    const count = Math.max(1, Math.floor(total / (great ? GAP * 0.45 : GAP)));
    const streaks: Sprite[] = [];
    for (let i = 0; i < count * LANES.length; i++) {
      const streak = new Sprite({ texture: this.tex.dash, anchor: 0.5, tint: C.foam, alpha: 0.35 + 0.35 * hash(i) });
      streak.scale.set(1.6 + hash(i + 5), 0.7);
      streaks.push(streak);
      root.addChild(streak);
    }
    if (great) {
      for (let i = 0; i < 90; i++) {
        const foam = new Sprite({ texture: this.life.bubble, anchor: 0.5 });
        foam.scale.set(0.5 + hash(i + 71));
        streaks.push(foam);
        root.addChild(foam);
      }
    }
    this.container.addChild(root);
    const ys = pts.map((p) => p.y);
    return { zone, root, path: { points: pts, lengths, total }, streaks, top: Math.min(...ys) - zone.halfWidth, bottom: Math.max(...ys) + zone.halfWidth };
  }

  private showStream(s: Stream, band: WorldBand): void {
    s.root.visible = s.zone.enabled && inBand(band, s.top, s.bottom);
    if (!s.root.visible) return;
    const foam = s.zone.halfWidth > 150 ? 90 : 0;
    const count = (s.streaks.length - foam) / LANES.length;
    s.streaks.forEach((streak, i) => {
      if (i >= s.streaks.length - foam) {
        const a = s.path.points[0];
        const b = s.path.points[s.path.points.length - 1];
        const k = (hash(i) + (this.time * s.zone.speed * (0.7 + 0.5 * hash(i + 2))) / s.path.total) % 1;
        streak.position.set(a.x + (b.x - a.x) * k + (hash(i + 4) - 0.5) * s.zone.halfWidth * 1.4 + Math.sin(this.time * 7 + i) * 6, a.y + (b.y - a.y) * k);
        return;
      }
      const lane = i % LANES.length;
      let along = (this.time * s.zone.speed + lane * 37 + Math.floor(i / LANES.length) * (s.path.total / count)) % s.path.total;
      let k = 0;
      while (k < s.path.lengths.length - 1 && along > s.path.lengths[k]) along -= s.path.lengths[k++];
      const a = s.path.points[k];
      const b = s.path.points[k + 1];
      const len = s.path.lengths[k] || 1;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const across = LANES[lane] * s.zone.halfWidth;
      streak.position.set(a.x + ux * along - uy * across, a.y + uy * along + ux * across);
      streak.rotation = Math.atan2(uy, ux);
    });
  }

  private buildBubbles(zone: BubbleZone): Bubbles {
    const r = zone.def.rect;
    const root = new Container();
    const water = new Sprite({ texture: Texture.WHITE, x: r.x, y: r.y, tint: C.bubbleWater, alpha: 0.13 });
    water.setSize(r.w, r.h);
    root.addChild(water);
    for (const [x, y, w, h] of [[r.x, r.y, r.w, 2], [r.x, r.y + r.h - 2, r.w, 2], [r.x, r.y, 2, r.h], [r.x + r.w - 2, r.y, 2, r.h]]) {
      const edge = new Sprite({ texture: Texture.WHITE, x, y, tint: C.bubbleWater, alpha: 0.6 });
      edge.setSize(w, h);
      root.addChild(edge);
    }
    const n = Math.min(90, Math.round((r.w * r.h) / 3600));
    const bubbles = Array.from({ length: n }, (_, i) => {
      const b = new Sprite({ texture: this.life.bubble, anchor: 0.5 });
      b.scale.set(0.3 + 0.55 * hash(i + 43));
      root.addChild(b);
      return b;
    });
    this.container.addChild(root);
    return { zone, root, bubbles };
  }

  private showBubbles(z: Bubbles, band: WorldBand): void {
    const r = z.zone.def.rect;
    const strength = z.zone.on ? 1 : z.zone.warning * 0.5;
    z.root.visible = strength > 0 && inBand(band, r.y, r.y + r.h);
    if (!z.root.visible) return;
    z.root.alpha = strength;
    z.bubbles.forEach((b, i) => {
      const y = r.y + r.h - ((hash(i) * r.h + this.time * (110 + 70 * hash(i + 11))) % r.h);
      b.position.set(r.x + 8 + hash(i + 29) * (r.w - 16) + Math.sin(this.time * 2 + i) * 5, y);
    });
  }

  private buildChurn(x: number, y: number): Churn {
    const root = new Container();
    const bubbles = Array.from({ length: CHURN }, () => new Sprite({ texture: this.life.bubble, anchor: 0.5 }));
    root.addChild(...bubbles);
    this.container.addChild(root);
    return { root, bubbles, x, y };
  }

  private showChurn(c: Churn, band: WorldBand): void {
    c.root.visible = inBand(band, c.y - 20, c.y + 80);
    if (!c.root.visible) return;
    c.bubbles.forEach((b, i) => {
      const t = (this.time * (1.4 + hash(i)) + hash(i + 3)) % 1;
      // Water piles up against the urchin and spills to both sides.
      const side = i % 2 ? 1 : -1;
      b.position.set(c.x + side * t * (20 + 45 * hash(i + 7)), c.y + 42 * (1 - t) - 6);
      b.scale.set(0.35 + 0.5 * t);
      b.alpha = 0.85 * (1 - t * t);
    });
  }

  /** The hero was put back on a ledge of the river: the whirl that brought them. */
  private showWhirl(dt: number, reducedMotion: boolean): void {
    const at = this.runtime.player.body.position;
    const jumped = Math.hypot(at.x - this.last.x, at.y - this.last.y) > 220;
    this.last.x = at.x;
    this.last.y = at.y;
    if (jumped && !reducedMotion && this.streams.some((s) => at.y > s.top - 100 && at.y < s.bottom + 100)) this.whirlLeft = WHIRL_S;
    this.whirlLeft = Math.max(0, this.whirlLeft - dt);
    const k = this.whirlLeft / WHIRL_S;
    this.whirl.forEach((b, i) => {
      b.visible = k > 0;
      const a = (i / WHIRL) * Math.PI * 2 + k * 9;
      const d = 12 + 46 * k * (0.5 + 0.5 * hash(i));
      b.position.set(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d * 0.8);
      b.scale.set(0.3 + 0.5 * hash(i + 9));
      b.alpha = Math.min(1, k * 2);
    });
  }
}
