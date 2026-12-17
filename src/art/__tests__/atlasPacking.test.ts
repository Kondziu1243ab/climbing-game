import { describe, expect, it } from 'vitest';
import { packShelves, type PackedRect } from '../atlasPacking';
import { anchorFor } from '../TextureFactory';

const overlaps = (a: PackedRect, b: PackedRect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('packShelves', () => {
  it('places every piece inside the atlas without overlaps, with padding', () => {
    const items = Array.from({ length: 40 }, (_, i) => ({ key: `p${i}`, width: 20 + ((i * 37) % 90), height: 10 + ((i * 53) % 70) }));
    const { rects, width, height } = packShelves(items, 512, 2048, 2);
    expect(rects.size).toBe(items.length);
    const all = [...rects.values()];
    for (const r of all) {
      expect(r.x).toBeGreaterThanOrEqual(2);
      expect(r.y).toBeGreaterThanOrEqual(2);
      expect(r.x + r.width).toBeLessThanOrEqual(width);
      expect(r.y + r.height).toBeLessThanOrEqual(height);
      expect(width).toBeLessThanOrEqual(512);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlaps(all[i], all[j])).toBe(false);
  });

  it('starts a new shelf when a row is full', () => {
    const { rects } = packShelves([{ key: 'a', width: 60, height: 10 }, { key: 'b', width: 60, height: 10 }], 100, 100, 2);
    expect(rects.get('a')!.y).toBe(2);
    expect(rects.get('b')!.y).toBe(14);
  });

  it('rejects pieces that cannot fit and duplicate keys', () => {
    expect(() => packShelves([{ key: 'wide', width: 300, height: 10 }], 256, 256)).toThrow(/wider/);
    expect(() => packShelves(Array.from({ length: 20 }, (_, i) => ({ key: `t${i}`, width: 200, height: 100 })), 256, 512)).toThrow(/tall/);
    expect(() => packShelves([{ key: 'a', width: 1, height: 1 }, { key: 'a', width: 1, height: 1 }], 64, 64)).toThrow(/Duplicate/);
  });

  it('is empty for no pieces', () => {
    expect(packShelves([], 64, 64)).toMatchObject({ width: 0, height: 0 });
  });
});

describe('anchorFor', () => {
  it('puts the drawing origin under the sprite position', () => {
    expect(anchorFor({ x: -10, y: -20, width: 20, height: 40 })).toEqual({ x: 0.5, y: 0.5 });
    expect(anchorFor({ x: 0, y: 0, width: 16, height: 16 })).toEqual({ x: 0, y: 0 });
  });
});
