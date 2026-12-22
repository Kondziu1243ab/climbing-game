/** Where the tail stops for an object above the screen: under the HUD. */
const TOP = 90;
const BOTTOM = 16;

export interface TipPlace {
  /** Top-left corner of the bubble. */
  x: number;
  y: number;
  /** The bubble sits above the point its tail shows. */
  above: boolean;
  /** Where the tail points: the object, or the screen's edge toward it. */
  point: { x: number; y: number };
  /** The object itself is on screen (ring it). */
  onScreen: boolean;
}

/**
 * Where a tip's bubble goes. The object may be far outside the screen (a tip fired by something the
 * hero does): the bubble still stays whole on screen, its tail toward the object.
 */
export function placeTip(view: { w: number; h: number }, target: { x: number; y: number }, bubble: { w: number; h: number }, gap: number): TipPlace {
  const onScreen = target.y >= 0 && target.y <= view.h;
  const x = Math.min(Math.max(target.x, 20), view.w - 20);
  const y = onScreen ? target.y : target.y < 0 ? TOP : view.h - BOTTOM - gap;
  const above = y - gap - bubble.h > 60;
  const by = above ? y - gap - bubble.h : y + gap;
  return {
    x: Math.min(Math.max(x - bubble.w / 2, 16), view.w - bubble.w - 16),
    y: Math.min(by, view.h - bubble.h - BOTTOM),
    above,
    point: { x, y },
    onScreen,
  };
}
