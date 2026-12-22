import type { Vec2 } from '../../physics/types';

/** A track walked by its length (px), with the corners rounded off. */
export class Polyline {
  public readonly points: Vec2[];
  private readonly at: number[] = [0];

  constructor(points: readonly Vec2[], rounds = 3) {
    let pts = points.map((p) => ({ ...p }));
    for (let r = 0; r < rounds; r++) pts = cutCorners(pts);
    this.points = pts;
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }

  public get length(): number {
    return this.at[this.at.length - 1];
  }

  public point(s: number): Vec2 {
    const i = this.segment(s);
    const a = this.points[i];
    const b = this.points[i + 1];
    const len = this.at[i + 1] - this.at[i] || 1;
    const u = Math.min(1, Math.max(0, (s - this.at[i]) / len));
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }

  /** The place on the track nearest to `p`. */
  public nearest(p: Vec2): number {
    let best = 0;
    let far = Infinity;
    for (let i = 0; i + 1 < this.points.length; i++) {
      const a = this.points[i];
      const b = this.points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy || 1;
      const u = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
      const d = Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u);
      if (d >= far) continue;
      far = d;
      best = this.at[i] + Math.sqrt(len2) * u;
    }
    return best;
  }

  private segment(s: number): number {
    let i = 0;
    while (i < this.at.length - 2 && this.at[i + 1] < s) i++;
    return i;
  }
}

/** One round of Chaikin's corner cutting; the ends stay. */
function cutCorners(pts: Vec2[]): Vec2[] {
  if (pts.length < 3) return pts;
  const out: Vec2[] = [pts[0]];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const mix = (u: number): Vec2 => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
    if (i > 0) out.push(mix(0.25));
    if (i + 2 < pts.length) out.push(mix(0.75));
  }
  out.push(pts[pts.length - 1]);
  return out;
}
