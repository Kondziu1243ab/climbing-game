import { Container, Sprite, TilingSprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { SectionDef } from '../../../game/level/LevelDef';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { POST_W, roomTextures, SILL_H } from '../art/roomTextures';
import type { LabBackdropDef } from '../data/level1Backdrop';
import type { ParallaxItem } from '../data/level1Parallax';
import { roomBays, roomProps, type Box } from './roomLayout';

/** Beams run across the whole channel: dimmed, so they are never taken for a shelf. */
const SILL_TINT = 0xa8a8a8;

const around = (p: { x: number; y: number }, w: number, h: number): Box => ({ x: p.x - w / 2, y: p.y - h / 2, w, h });

/**
 * Interiors of the lab (plan 12, G): the back wall of every section, with openings onto the water,
 * and dimmed equipment against it. It stands still in the world (the scientists' windows and the
 * signs are set into it), while the parallax layers move behind the openings.
 */
export class LabRoomsView {
  public readonly container = new Container({ label: 'lab-rooms' });
  private readonly parts: { view: Container; top: number; bottom: number }[] = [];

  constructor(sections: readonly SectionDef[], backdrop: LabBackdropDef, signs: readonly ParallaxItem[], textures: TextureFactory, worldWidth: number) {
    const tex = roomTextures(textures);
    const onWall: Box[] = [
      ...backdrop.windows,
      ...signs.filter((s) => s.layer === 'near' && s.piece !== 'pipe' && s.piece !== 'rail').map((s) => (s.piece === 'sign' ? around(s, 190, 24) : around(s, 64, 64))),
      ...backdrop.panels.map((p) => around(p, 100, 30)),
      ...backdrop.tanks.map((t) => ({ x: t.x - 30, y: t.y - 90, w: 60, h: 94 })),
      ...backdrop.feeders.map((f) => ({ x: f.x - 20, y: f.y - 76, w: 40, h: 80 })),
      ...backdrop.portholes.map((p) => around(p, 60, 60)),
      ...backdrop.lamps.map((l) => around(l, 44, 24)),
    ];
    const bays = roomBays(sections, onWall.filter((b) => b.h > 30));
    for (const bay of bays) {
      const group = new Container();
      const height = bay.bottom - bay.top;
      if (bay.kind === 'wall') {
        const wall = new TilingSprite({ texture: tex[bay.section].wall, width: worldWidth, height });
        wall.position.set(0, bay.top);
        // Anchored to the world, so the pattern does not jump between two stretches of wall.
        wall.tilePosition.y = -bay.top % tex[bay.section].wall.height;
        group.addChild(wall);
      } else {
        for (const x of [0, worldWidth - POST_W]) {
          const post = new Sprite({ texture: tex[bay.section].post, x, y: bay.top });
          post.height = height;
          group.addChild(post);
        }
        for (const y of [bay.top - SILL_H / 2, bay.bottom - SILL_H / 2]) group.addChild(new Sprite({ texture: tex[bay.section].sill, y, tint: SILL_TINT }));
      }
      this.add(group, bay.top - SILL_H, bay.bottom + SILL_H);
    }
    for (const s of sections.slice(0, -1)) {
      // A beam hides the joint where one section's wall meets the next.
      const own = bays.find((b) => b.bottom === s.top);
      if (own) this.add(new Sprite({ texture: tex[own.section].sill, y: s.top - SILL_H / 2, tint: SILL_TINT }), s.top - SILL_H, s.top + SILL_H);
    }
    for (const p of roomProps(bays, onWall)) {
      const sprite = new Sprite({ texture: tex[p.section].props[p.piece], anchor: 0.5, x: p.x + p.w / 2, y: p.y + p.h / 2 });
      if (p.flip) sprite.scale.x *= -1;
      this.add(sprite, p.y, p.y + p.h);
    }
  }

  public update(band: WorldBand): void {
    for (const p of this.parts) p.view.visible = inBand(band, p.top, p.bottom);
  }

  private add(view: Container, top: number, bottom: number): void {
    // Walls first, frames and equipment above them in the order they are added.
    this.container.addChild(view);
    this.parts.push({ view, top, bottom });
  }
}
