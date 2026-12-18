import { Container, TilingSprite } from 'pixi.js';
import { FRAME_PANEL, FRAME_PIPE, frameTextures } from '../art/frameTextures';
import { sectionPaletteAt } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { SectionDef } from '../../../game/level/LevelDef';
import type { WorldBand } from '../../../render/looks/worldBand';

interface Side {
  panel: TilingSprite;
  pipe: TilingSprite;
}

/**
 * Side frames of the shaft (plan 03, J3, §3.1): riveted steel with a pipe on each side of the
 * channel, filling the dark margins of a wide screen or of the hall's zoom-out. Only the margin
 * really on screen is drawn: two `TilingSprite`s a side, sized to the band; the tiles stay fixed in
 * the world (tile offset = −band top). Tinted with the section's `structure` colour and kept dim,
 * so the channel's own walls remain the edge the eye reads. Part of the `backdrop` slot (art).
 */
export class ShaftFramesView {
  public readonly container = new Container({ label: 'shaft-frames' });
  private readonly left: Side;
  private readonly right: Side;

  constructor(
    textures: TextureFactory,
    private readonly sections: readonly SectionDef[],
    private readonly worldWidth: number,
  ) {
    const tex = frameTextures(textures);
    const side = (): Side => {
      const panel = new TilingSprite({ texture: tex.panel, width: FRAME_PANEL.w, height: 1 });
      const pipe = new TilingSprite({ texture: tex.pipe, width: FRAME_PIPE.w, height: 1 });
      this.container.addChild(panel, pipe);
      return { panel, pipe };
    };
    this.left = side();
    this.right = side();
    this.container.alpha = 0.7;
  }

  /** @param margin width of the visible margin beside the channel (world px). */
  public update(band: WorldBand, margin: number): void {
    const show = margin > 2 && Number.isFinite(band.top) && Number.isFinite(band.bottom);
    this.container.visible = show;
    if (!show) return;
    const h = band.bottom - band.top;
    const tint = sectionPaletteAt(this.sections, (band.top + band.bottom) / 2).structure;
    const w = Math.ceil(margin) + 2;
    for (const [s, x0, dir] of [
      [this.left, -w, 1],
      [this.right, this.worldWidth, -1],
    ] as const) {
      s.panel.position.set(x0, band.top);
      s.panel.setSize(w, h);
      s.panel.tilePosition.set(dir > 0 ? w : 0, -band.top);
      s.panel.tint = tint;
      // The pipe runs close to the channel; it shows only when the margin is wide enough.
      s.pipe.visible = w > FRAME_PIPE.w + 12;
      const pipeX = dir > 0 ? -FRAME_PIPE.w - 10 : this.worldWidth + 10;
      s.pipe.position.set(pipeX, band.top);
      s.pipe.setSize(FRAME_PIPE.w, h);
      s.pipe.tilePosition.set(0, -band.top + (dir > 0 ? 0 : 47));
      s.pipe.tint = tint;
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
