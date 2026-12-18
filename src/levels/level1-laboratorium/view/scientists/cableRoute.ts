/** A point of a cable route (world px). */
export interface RoutePoint {
  x: number;
  y: number;
}

/**
 * Route of a control cable from an observation window to a net housing (plan 03, L3): out of the
 * window's side at `fromY`, along to the shaft wall (`wallX`), up or down the wall, then into the
 * housing at `to`. Pure and axis-aligned, so it draws as a few straight cable pieces.
 */
export function cableRoute(window: { x: number; w: number }, fromY: number, to: RoutePoint, wallX: number): RoutePoint[] {
  const startX = to.x < window.x + window.w / 2 ? window.x : window.x + window.w;
  const points: RoutePoint[] = [
    { x: startX, y: fromY },
    { x: wallX, y: fromY },
    { x: wallX, y: to.y },
    { x: to.x, y: to.y },
  ];
  // Drop zero-length pieces (a housing right at the wall, a window at the cable's height).
  return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

export function routeLength(route: readonly RoutePoint[]): number {
  let length = 0;
  for (let i = 1; i < route.length; i++) length += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
  return length;
}

/** The point at fraction `t` (0–1) of the route's length. */
export function pointAlong(route: readonly RoutePoint[], t: number, out: RoutePoint = { x: 0, y: 0 }): RoutePoint {
  let left = Math.min(1, Math.max(0, t)) * routeLength(route);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    const piece = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= piece || i === route.length - 1) {
      const f = piece > 0 ? Math.min(1, left / piece) : 1;
      out.x = a.x + (b.x - a.x) * f;
      out.y = a.y + (b.y - a.y) * f;
      return out;
    }
    left -= piece;
  }
  out.x = route[0].x;
  out.y = route[0].y;
  return out;
}
