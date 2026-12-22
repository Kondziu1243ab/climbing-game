import type { Graphics } from 'pixi.js';
import type { StreamForceZone, Vec2 } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';

const RIBBON = 0x38bdf8;
const EDGE = 0xbae6fd;
const DASHES = 0xe0f2fe;

/** Lanes of drifting dashes across the ribbon (share of its half width). */
const LANES = [-0.6, -0.2, 0.2, 0.6];
const DASH_GAP = 90;
const DASH = 26;

/**
 * Greybox look of one stream (plan 13 §5): a see-through ribbon with clear edges and dashes that move
 * at the very speed of the water, so what the eye sees is what the hero will get.
 */
export function drawStream(g: Graphics, s: StreamForceZone, time: number, band: WorldBand): void {
  if (!s.enabled || !s.points.some((p, i) => i > 0 && inBand(band, Math.min(p.y, s.points[i - 1].y) - s.halfWidth, Math.max(p.y, s.points[i - 1].y) + s.halfWidth))) return;
  s.points.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  g.stroke({ width: s.halfWidth * 2, color: RIBBON, alpha: 0.16, cap: 'butt', join: 'round' });
  for (let i = 0; i + 1 < s.points.length; i++) {
    const a = s.points[i];
    const b = s.points[i + 1];
    if (!inBand(band, Math.min(a.y, b.y) - s.halfWidth, Math.max(a.y, b.y) + s.halfWidth)) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    const at = (along: number, across: number): Vec2 => ({ x: a.x + u.x * along - u.y * across, y: a.y + u.y * along + u.x * across });
    for (const side of [-1, 1]) {
      const p = at(0, side * s.halfWidth);
      const q = at(len, side * s.halfWidth);
      g.moveTo(p.x, p.y).lineTo(q.x, q.y);
    }
    g.stroke({ width: 2, color: EDGE, alpha: 0.45 });
    LANES.forEach((lane, k) => {
      const first = (time * s.speed + k * 37) % DASH_GAP;
      for (let d = first; d < len; d += DASH_GAP) {
        const p = at(d, lane * s.halfWidth);
        if (!inBand(band, p.y - DASH, p.y + DASH)) continue;
        const q = at(Math.min(len, d + DASH), lane * s.halfWidth);
        g.moveTo(p.x, p.y).lineTo(q.x, q.y);
      }
    });
    g.stroke({ width: 3, color: DASHES, alpha: 0.55, cap: 'round' });
  }
}
