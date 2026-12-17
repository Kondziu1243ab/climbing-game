import { describe, expect, it } from 'vitest';
import { cableRoute, pointAlong, routeLength } from '../cableRoute';

const GALLERY = { x: 120, w: 210 };

describe('cable route', () => {
  it('leaves the window on the side of the housing and runs along the wall', () => {
    const left = cableRoute(GALLERY, -2690, { x: 13, y: -2900 }, 6);
    expect(left).toEqual([
      { x: 120, y: -2690 },
      { x: 6, y: -2690 },
      { x: 6, y: -2900 },
      { x: 13, y: -2900 },
    ]);
    const right = cableRoute(GALLERY, -2690, { x: 437, y: -3330 }, 444);
    expect(right[0]).toEqual({ x: 330, y: -2690 });
    expect(right[right.length - 1]).toEqual({ x: 437, y: -3330 });
  });

  it('skips zero-length pieces', () => {
    const route = cableRoute(GALLERY, -2690, { x: 6, y: -2900 }, 6);
    expect(route).toHaveLength(3);
  });

  it('walks the route by length', () => {
    const route = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: -100 },
    ];
    expect(routeLength(route)).toBe(200);
    expect(pointAlong(route, 0)).toEqual({ x: 0, y: 0 });
    expect(pointAlong(route, 0.25)).toEqual({ x: 50, y: 0 });
    expect(pointAlong(route, 0.75)).toEqual({ x: 100, y: -50 });
    expect(pointAlong(route, 1)).toEqual({ x: 100, y: -100 });
    expect(pointAlong(route, 2)).toEqual({ x: 100, y: -100 });
  });
});
