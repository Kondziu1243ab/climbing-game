import { Container, NineSliceSprite, Sprite, Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { HazardArt, HazardKind } from '../../../render/contracts/hazardArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { trenchSurfaceTextures, TRENCH_SLICE, type TrenchSurfaceTextures } from '../art/surfaceTextures';
import { LIGHT_CODE, SURFACE_ART } from '../art/trenchPalette';
import { wreckSurfaceTextures } from '../art/wreckSurfaceTextures';

const BUBBLES = 6;
const STREAM = 14;

interface PlatformItem {
  rail: Sprite;
  body: NineSliceSprite;
  glint: Sprite;
}
interface PipeItem {
  pipe: Sprite;
  cap: Sprite;
  bubbles: Sprite[];
}
interface GlassItem {
  pane: NineSliceSprite;
  cracks: Sprite[];
  bubbles: Sprite[];
}

/**
 * Art look of Level 2's moving tables and breakable bridge windows (plan 10 §3.7, F4): hull-plank
 * tops on a thin rail that tremble before they slide, and armoured glass that cracks with every hit
 * and bursts into a stream of bubbles. Solid world geometry, so it sits under the darkness like the
 * surfaces (`unlit`). The wreck's bursting pipes (plan 11 B) are here too: their bubbles are in
 * `lit`, above the darkness, so the warning is never hidden.
 */
export class TrenchHazardArt implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['platforms', 'glass', 'jets'];
  public readonly unlit = new Container({ label: 'trench-hazards-unlit' });
  public readonly lit = new Container({ label: 'trench-hazards-lit' });
  private readonly tex: TrenchSurfaceTextures;
  private readonly platforms: PlatformItem[] = [];
  private readonly glass: GlassItem[] = [];
  private readonly pipes: PipeItem[] = [];
  private elapsed = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.tex = trenchSurfaceTextures(textures);
    const soft = trenchBackdropTextures(textures).soft;
    for (const p of runtime.platforms) {
      const rail = new Sprite({ texture: Texture.WHITE, tint: SURFACE_ART.hull.light, alpha: 0.35, anchor: { x: 0, y: 0.5 } });
      const body = this.slab('hull', p.def.w, p.def.h);
      const glint = new Sprite({ texture: Texture.WHITE, tint: SURFACE_ART.hull.rivet, alpha: 0.5 });
      glint.setSize(Math.max(1, p.def.w - 6), 2);
      this.unlit.addChild(rail, body, glint);
      this.platforms.push({ rail, body, glint });
    }
    for (const g of runtime.breakables) {
      const pane = this.slab('obsidian', g.shape.w, g.shape.h);
      pane.alpha = 0.75;
      const cracks = Array.from({ length: 4 }, () => new Sprite({ texture: this.tex.crack, anchor: 0.5, tint: LIGHT_CODE.probe, alpha: 0.8, visible: false }));
      const bubbles = Array.from({ length: BUBBLES }, () => new Sprite({ texture: soft, anchor: 0.5, tint: LIGHT_CODE.probe, alpha: 0, visible: false }));
      bubbles.forEach((b) => b.scale.set(0.07));
      this.unlit.addChild(pane, ...cracks, ...bubbles);
      this.glass.push({ pane, cracks, bubbles });
    }
    const pipeTexture = wreckSurfaceTextures(textures).pipe;
    for (const jet of runtime.jets) {
      const { origin, axis } = jet.zone;
      const pipe = new Sprite({ texture: pipeTexture, position: origin, rotation: Math.atan2(axis.y, axis.x) });
      // The plug on a whole pipe.
      const cap = new Sprite({ texture: Texture.WHITE, tint: SURFACE_ART.hull.light, anchor: 0.5, position: origin, rotation: pipe.rotation });
      cap.setSize(6, 22);
      const bubbles = Array.from({ length: STREAM }, () => new Sprite({ texture: soft, anchor: 0.5, visible: false }));
      this.unlit.addChild(pipe, cap);
      this.lit.addChild(...bubbles);
      this.pipes.push({ pipe, cap, bubbles });
    }
  }

  private slab(material: 'hull' | 'obsidian', w: number, h: number): NineSliceSprite {
    return new NineSliceSprite({
      texture: this.tex.body[material],
      leftWidth: TRENCH_SLICE,
      topHeight: TRENCH_SLICE,
      rightWidth: TRENCH_SLICE,
      bottomHeight: TRENCH_SLICE,
      width: Math.max(w, TRENCH_SLICE * 2),
      height: Math.max(h, TRENCH_SLICE * 2),
    });
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.elapsed += dt;
    const r = this.runtime;
    r.platforms.forEach((p, i) => {
      const it = this.platforms[i];
      const { def, shape } = p;
      const visible = inBand(band, Math.min(def.from.y, def.to.y), Math.max(def.from.y, def.to.y) + def.h);
      it.rail.visible = it.body.visible = it.glint.visible = visible;
      if (!visible) return;
      const a = { x: def.from.x + def.w / 2, y: def.from.y + def.h / 2 };
      const b = { x: def.to.x + def.w / 2, y: def.to.y + def.h / 2 };
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      it.rail.position.set(a.x, a.y);
      it.rail.rotation = Math.atan2(b.y - a.y, b.x - a.x);
      it.rail.setSize(len, 1.5);
      const horizontal = Math.abs(def.to.x - def.from.x) >= Math.abs(def.to.y - def.from.y);
      const shake = p.phase === 'telegraph' && !reduced ? Math.sin(this.elapsed * 60) * (1 + 2 * p.telegraphProgress) : 0;
      const x = shape.x + (horizontal ? 0 : shake);
      const y = shape.y + (horizontal ? shake : 0);
      it.body.position.set(x, y);
      it.body.setSize(Math.max(shape.w, TRENCH_SLICE * 2), Math.max(shape.h, TRENCH_SLICE * 2));
      it.glint.position.set(x + 3, y + 2);
    });
    r.jets.forEach((jet, i) => {
      const it = this.pipes[i];
      const { origin, axis, halfWidth, length, enabled } = jet.zone;
      const visible = inBand(band, origin.y - length, origin.y + length);
      it.pipe.visible = visible;
      it.cap.visible = visible && jet.intact;
      const warning = jet.timeline?.phase === 'telegraph';
      const count = !visible || jet.intact ? 0 : enabled ? STREAM : warning ? 5 : 0;
      it.bubbles.forEach((b, k) => {
        b.visible = k < count;
        if (!b.visible) return;
        const t = (this.elapsed * (enabled ? 1.5 : 0.7) + k / count) % 1;
        const along = t * (enabled ? length : 50);
        const side = (((k * 53) % 17) / 17 - 0.5) * 2 * halfWidth * (0.3 + 0.6 * t);
        b.position.set(origin.x + axis.x * along - axis.y * side, origin.y + axis.y * along + axis.x * side);
        b.tint = warning ? LIGHT_CODE.alarm : LIGHT_CODE.probe;
        b.alpha = 0.9 * (1 - t * 0.6);
        b.scale.set((k % 3 === 0 ? 0.17 : 0.1) * (warning ? 1.3 : 1));
      });
    });
    r.breakables.forEach((g, i) => {
      const it = this.glass[i];
      const s = g.shape;
      const visible = inBand(band, s.y - 20, s.y + s.h + 20);
      it.pane.visible = visible && !g.broken;
      const lines = g.broken ? 0 : Math.ceil(g.crack * 4);
      it.cracks.forEach((c, k) => {
        c.visible = visible && k < lines;
        if (c.visible) {
          const along = (k + 0.5) / 4;
          const vertical = s.h >= s.w;
          c.position.set(vertical ? s.x + s.w / 2 : s.x + s.w * along, vertical ? s.y + s.h * along : s.y + s.h / 2);
          c.rotation = vertical ? 1.2 + k : k * 0.7 - 0.3;
        }
      });
      const surge = visible && g.broken && g.surgeLeft > 0;
      it.bubbles.forEach((b, k) => {
        b.visible = surge;
        if (!surge) return;
        const t = (this.elapsed * 1.6 + k / BUBBLES) % 1;
        const along = t * 150 * g.surgeDir;
        b.position.set(g.surgeDir > 0 ? s.x + along : s.x + s.w + along, s.y + s.h * ((k * 37) % 10) / 10);
        b.alpha = 0.7 * (g.surgeLeft / 0.9) * (1 - t);
      });
    });
  }

  public reset(): void {
    this.elapsed = 0;
  }

  public destroy(): void {
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }
}
