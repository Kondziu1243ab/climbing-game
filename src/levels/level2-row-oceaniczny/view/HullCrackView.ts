import { Container, Sprite, Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { Vec2 } from '../../../physics/types';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { LIGHT_CODE, WRECK_SURF } from '../art/trenchPalette';

const SEGMENTS = 22;
/** How faint the crack stays once it has run its length, and how fast it dims to that (s). */
const REST_ALPHA = 0.55;
const DIM_S = 2.5;
const SPURTS = 8;

interface Segment {
  gap: Sprite;
  edge: Sprite;
  /** Share of the run at which this piece starts, and how much of it it takes. */
  at: number;
  span: number;
  len: number;
}

/**
 * The hull cracking at the start of the escape (plan 11 B): a jagged tear runs up the wall, water
 * spurts from its tip, then it stays as a faint scar. Sprites only; used in both graphics modes.
 */
export class HullCrackView {
  public readonly container = new Container({ label: 'hull-crack', visible: false });
  private readonly soft: Texture;
  private segments: Segment[] = [];
  private spurts: Sprite[] = [];
  private tips: Vec2[] = [];
  private t = 0;
  private duration = 1;
  private range = { top: 0, bottom: 0 };

  constructor(textures: TextureFactory) {
    this.soft = trenchBackdropTextures(textures).soft;
  }

  /** The crack starts running from `from` to `to`. */
  public play(from: Vec2, to: Vec2, duration: number): void {
    this.build(from, to);
    this.duration = Math.max(0.1, duration);
    this.t = 0;
  }

  /** Already there (a restart past it). */
  public show(from: Vec2, to: Vec2): void {
    this.build(from, to);
    this.duration = 1;
    this.t = 1 + DIM_S;
  }

  public clear(): void {
    this.container.removeChildren().forEach((c) => c.destroy());
    this.container.visible = false;
    this.segments = [];
    this.spurts = [];
    this.tips = [];
  }

  private line(a: Vec2, b: Vec2, width: number, tint: number, alpha: number, offset = 0): Sprite {
    const s = new Sprite({ texture: Texture.WHITE, tint, alpha, anchor: { x: 0, y: 0.5 } });
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    s.position.set(a.x + offset, a.y);
    s.rotation = Math.atan2(b.y - a.y, b.x - a.x);
    s.setSize(len, width);
    s.visible = false;
    this.container.addChild(s);
    return s;
  }

  private add(a: Vec2, b: Vec2, width: number, at: number, span: number): void {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    // A dark gap with cold water behind it, and torn, rusty steel along one lip.
    const gap = this.line(a, b, width * 2, WRECK_SURF.cargoDark, 1);
    const edge = this.line(a, b, Math.max(1.5, width * 0.6), WRECK_SURF.rust, 0.9, -width);
    this.segments.push({ gap, edge, at, span, len });
  }

  private build(from: Vec2, to: Vec2): void {
    this.clear();
    this.container.visible = true;
    const points: Vec2[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const u = i / SEGMENTS;
      const jag = i === 0 ? 0 : (i % 2 ? 1 : -1) * (5 + ((i * 7) % 11));
      points.push({ x: from.x + (to.x - from.x) * u + jag, y: from.y + (to.y - from.y) * u });
    }
    for (let i = 0; i < SEGMENTS; i++) {
      const width = 7 * (1 - i / (SEGMENTS + 4));
      this.add(points[i], points[i + 1], width, i / SEGMENTS, 1 / SEGMENTS);
      // Side cracks reach into the room.
      if (i % 4 === 2) {
        const a = points[i];
        const b = { x: a.x - 26 - ((i * 5) % 17), y: a.y - 14 + ((i * 11) % 24) };
        this.add(a, b, width * 0.5, (i + 1) / SEGMENTS, 2 / SEGMENTS);
      }
    }
    this.tips = points;
    this.spurts = Array.from({ length: SPURTS }, () => {
      const s = new Sprite({ texture: this.soft, anchor: 0.5, tint: LIGHT_CODE.probe, visible: false });
      s.scale.set(0.09);
      this.container.addChild(s);
      return s;
    });
    this.range = { top: Math.min(from.y, to.y) - 40, bottom: Math.max(from.y, to.y) + 40 };
  }

  public update(dt: number, band: WorldBand): void {
    if (!this.segments.length) return;
    this.t += dt;
    const visible = inBand(band, this.range.top, this.range.bottom);
    this.container.visible = visible;
    if (!visible) return;
    const run = Math.min(1, this.t / this.duration);
    this.container.alpha = 1 - (1 - REST_ALPHA) * Math.min(1, Math.max(0, this.t - this.duration) / DIM_S);
    for (const s of this.segments) {
      const k = Math.min(1, Math.max(0, (run - s.at) / s.span));
      s.gap.visible = s.edge.visible = k > 0;
      if (k > 0) s.gap.width = s.edge.width = s.len * k;
    }
    const tip = this.tips[Math.min(SEGMENTS, Math.round(run * SEGMENTS))];
    const spurting = this.t < this.duration + 0.6;
    this.spurts.forEach((s, i) => {
      s.visible = spurting;
      if (!spurting) return;
      const u = (this.t * 2.4 + i / SPURTS) % 1;
      s.position.set(tip.x - u * 70, tip.y + ((i % 3) - 1) * 14 * u - u * 24);
      s.alpha = 0.8 * (1 - u);
    });
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
