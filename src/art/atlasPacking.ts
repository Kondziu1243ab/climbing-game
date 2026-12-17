/**
 * Shelf packing for runtime texture atlases (plan 03, H2). Pure TypeScript.
 *
 * Baked art shares one texture source per atlas, so sprites from it batch together (PixiJS batches
 * at most ~16 texture sources per draw call). Shelves are simple and good enough for a few dozen
 * pieces of similar height; pieces are sorted tallest first.
 */

export interface PackInput {
  key: string;
  width: number;
  height: number;
}

export interface PackedRect extends PackInput {
  x: number;
  y: number;
}

export interface PackResult {
  rects: Map<string, PackedRect>;
  width: number;
  height: number;
}

/**
 * Places rectangles on shelves at most `maxWidth` wide, `padding` px apart and from the edges
 * (against bleeding between neighbours when sampled with linear filtering).
 * Throws when a piece is wider than the atlas or the result is taller than `maxHeight`.
 */
export function packShelves(items: readonly PackInput[], maxWidth: number, maxHeight: number, padding = 2): PackResult {
  const sorted = [...items].sort((a, b) => b.height - a.height || b.width - a.width);
  const rects = new Map<string, PackedRect>();
  let x = padding;
  let y = padding;
  let shelfHeight = 0;
  let usedWidth = 0;
  for (const item of sorted) {
    const w = Math.ceil(item.width);
    const h = Math.ceil(item.height);
    if (w + padding * 2 > maxWidth) throw new Error(`Atlas piece "${item.key}" (${w} px) is wider than the atlas (${maxWidth} px)`);
    if (rects.has(item.key)) throw new Error(`Duplicate atlas key "${item.key}"`);
    if (x + w + padding > maxWidth) {
      x = padding;
      y += shelfHeight + padding;
      shelfHeight = 0;
    }
    rects.set(item.key, { ...item, x, y });
    x += w + padding;
    usedWidth = Math.max(usedWidth, x);
    shelfHeight = Math.max(shelfHeight, h);
  }
  const height = rects.size ? y + shelfHeight + padding : 0;
  if (height > maxHeight) throw new Error(`Atlas is ${height} px tall, over the ${maxHeight} px limit`);
  return { rects, width: usedWidth, height };
}
