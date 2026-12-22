import { Container, Sprite, TilingSprite, type BLEND_MODES } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { BANK_VARIANTS, BRINE_TILE, riverTextures } from '../art/riverTextures';
import { RIVER, RIVER_CEILING_X } from '../data/level2Map';
import { rand } from './backdropLooks';

/** How far the brine's surface stands above the bed (world px). */
const BRINE_DEPTH = 30;
/** Its surface drifts along the way (px/s): slow and heavy. */
const DRIFT = 9;
const LENGTH = RIVER.bottom - RIVER.top;

/**
 * The bed of the brine river (plan 12 D), built as the player sees it — x along the way, y down —
 * and turned −90° into the world:
 * - `back` (under everything): far rocks standing on the bed and hanging from the ceiling, dim;
 * - `front` (over the surfaces, under the darkness): the brine and the stones lying in it;
 * - `shine` (over the darkness): the faint line of the brine's surface.
 */
export class RiverView {
  public readonly back = new Container({ label: 'river-back' });
  public readonly front = new Container({ label: 'river-front' });
  public readonly shine = new Container({ label: 'river-shine' });
  private readonly pieces: { view: Sprite; top: number; bottom: number }[] = [];
  private readonly brine: TilingSprite;
  private readonly line: TilingSprite;
  private elapsed = 0;

  constructor(textures: TextureFactory) {
    const tex = riverTextures(textures);
    for (const c of [this.back, this.front, this.shine]) {
      c.position.set(0, RIVER.bottom);
      c.rotation = -Math.PI / 2;
    }
    const place = (parent: Container, texture: Sprite['texture'], x: number, y: number, scale: number, flip: boolean, alpha = 1): void => {
      const s = new Sprite({ texture, x, y, alpha });
      s.scale.set(flip ? -scale : scale, scale);
      parent.addChild(s);
      const half = (texture.width * scale) / 2;
      this.pieces.push({ view: s, top: RIVER.bottom - x - half, bottom: RIVER.bottom - x + half });
    };
    for (let x = 90, i = 0; x < LENGTH - 90; x += 170 + rand(i, 861) * 150, i++) {
      place(this.back, tex.mounds[i % BANK_VARIANTS], x, RIVER.floorX + 4, 0.8 + rand(i, 862) * 0.6, rand(i, 863) > 0.5);
    }
    for (let x = 40, i = 0; x < LENGTH - 60; x += 190 + rand(i, 864) * 170, i++) {
      place(this.back, tex.hanging[(i * 2 + 1) % BANK_VARIANTS], x, RIVER_CEILING_X - 4, 0.65 + rand(i, 865) * 0.45, rand(i, 866) > 0.5);
    }
    for (let x = 60, i = 0; x < LENGTH - 40; x += 90 + rand(i, 867) * 160, i++) {
      place(this.front, tex.pebbles, x, RIVER.floorX + 2, 0.9 + rand(i, 868) * 0.7, rand(i, 869) > 0.5);
    }
    const tiled = (texture: TilingSprite['texture']): TilingSprite => {
      const t = new TilingSprite({ texture, width: LENGTH, height: BRINE_TILE.h });
      t.y = RIVER.floorX - BRINE_DEPTH - BRINE_TILE.line;
      return t;
    };
    this.brine = tiled(tex.brine);
    this.line = tiled(tex.shine);
    this.line.blendMode = 'add' as BLEND_MODES;
    this.front.addChild(this.brine);
    this.shine.addChild(this.line);
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    const on = inBand(band, RIVER.top, RIVER.bottom);
    this.back.visible = this.front.visible = this.line.visible = on;
    if (!on) return;
    this.elapsed += dt * (reduced ? 0.3 : 1);
    for (const p of this.pieces) p.view.visible = inBand(band, p.top, p.bottom);
    this.brine.tilePosition.x = this.line.tilePosition.x = -this.elapsed * DRIFT;
    this.line.alpha = 0.5 + 0.12 * Math.sin(this.elapsed * 0.9);
  }

  public destroy(): void {
    for (const c of [this.back, this.front, this.shine]) c.destroy({ children: true });
  }
}
