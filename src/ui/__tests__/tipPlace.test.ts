import { describe, expect, it } from 'vitest';
import { placeTip } from '../tipPlace';

const view = { w: 412, h: 780 };
const bubble = { w: 300, h: 130 };

describe('placeTip', () => {
  it('keeps the whole bubble on screen, wherever the object is', () => {
    for (let y = -3000; y <= 3000; y += 37) {
      const p = placeTip(view, { x: 200, y }, bubble, 50);
      expect(p.y, `target ${y}`).toBeGreaterThanOrEqual(40);
      expect(p.y + bubble.h, `target ${y}`).toBeLessThanOrEqual(view.h);
    }
  });

  it('points exactly at what is on screen, HUD included', () => {
    expect(placeTip(view, { x: 200, y: 30 }, bubble, 50).point).toEqual({ x: 200, y: 30 });
  });

  it('rings only what can be seen', () => {
    expect(placeTip(view, { x: 200, y: 400 }, bubble, 50).onScreen).toBe(true);
    expect(placeTip(view, { x: 200, y: 1400 }, bubble, 50).onScreen).toBe(false);
    expect(placeTip(view, { x: 200, y: -600 }, bubble, 50).onScreen).toBe(false);
  });
});
