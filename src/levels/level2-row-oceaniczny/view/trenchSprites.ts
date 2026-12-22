import { Container, NineSliceSprite, type Texture } from 'pixi.js';
import { TRENCH_SLICE } from '../art/surfaceTextures';

/** A slab of a trench material at any size (nine-slice; never thinner than its two caps). */
export function trenchSlab(texture: Texture, w: number, h: number): NineSliceSprite {
  return new NineSliceSprite({
    texture,
    leftWidth: TRENCH_SLICE,
    topHeight: TRENCH_SLICE,
    rightWidth: TRENCH_SLICE,
    bottomHeight: TRENCH_SLICE,
    width: Math.max(w, TRENCH_SLICE * 2),
    height: Math.max(h, TRENCH_SLICE * 2),
  });
}

/** The container of world chunk `index`, made on first use. */
export function chunkAt(chunks: Map<number, Container>, index: number): Container {
  let chunk = chunks.get(index);
  if (!chunk) {
    chunk = new Container();
    chunks.set(index, chunk);
  }
  return chunk;
}
