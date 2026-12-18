import { describe, expect, it } from 'vitest';
import { anchorFor } from '../TextureFactory';

describe('anchorFor', () => {
  it('puts the drawing origin at the sprite position for a frame around the origin', () => {
    expect(anchorFor({ x: -10, y: -10, width: 20, height: 20 })).toEqual({ x: 0.5, y: 0.5 });
  });

  it('anchors a frame that starts at the origin at the top-left corner', () => {
    expect(anchorFor({ x: 0, y: 0, width: 40, height: 12 })).toEqual({ x: 0, y: 0 });
  });

  it('keeps the origin where it was drawn for an off-centre frame (nozzle: 50 × 37 below the origin)', () => {
    const a = anchorFor({ x: -25, y: -6, width: 50, height: 37 });
    expect(a.x).toBeCloseTo(0.5);
    expect(a.y).toBeCloseTo(6 / 37);
  });

  it('survives an empty frame', () => {
    expect(anchorFor({ x: 0, y: 0, width: 0, height: 0 })).toEqual({ x: 0, y: 0 });
  });
});
