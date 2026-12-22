import type { Graphics } from 'pixi.js';

/** Adds a dashed line to the path (stroke it afterwards). */
export function dashed(g: Graphics, ax: number, ay: number, bx: number, by: number, dash = 10, gap = 8): void {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1) return;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  for (let d = 0; d < len; d += dash + gap) {
    const e = Math.min(len, d + dash);
    g.moveTo(ax + ux * d, ay + uy * d).lineTo(ax + ux * e, ay + uy * e);
  }
}

/** Adds a dashed circle to the path (stroke it afterwards). */
export function dashedCircle(g: Graphics, x: number, y: number, r: number, dashes = 24): void {
  const step = (Math.PI * 2) / dashes;
  for (let i = 0; i < dashes; i++) {
    const a = i * step;
    g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r).lineTo(x + Math.cos(a + step * 0.55) * r, y + Math.sin(a + step * 0.55) * r);
  }
}
