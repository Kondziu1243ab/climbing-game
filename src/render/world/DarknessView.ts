import { Container, Graphics, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';
import type { LightSource } from '../../game/light/LightField';

/** The mask is drawn at this share of the screen's resolution (it is all soft light anyway). */
const MASK_SCALE = 0.25;
/** Colour of the dark water (never pure black: the wall edges stay faintly readable). */
const DARK_COLOR = 0x03060d;

let lightTexture: Texture | null = null;

/** A soft white disc: opaque in the middle, fading out to the edge. */
function softDisc(): Texture {
  if (lightTexture) return lightTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.7)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  lightTexture = Texture.from(canvas);
  return lightTexture;
}

/**
 * The trench's darkness (plan 07 §3.1). A low-resolution mask: dark water over the whole screen
 * with a soft hole cut by every light (`erase` blending), drawn as one sprite in the world so it
 * sits between the level's geometry and everything that glows on its own. The same view serves the
 * Basic and the target graphics. World-space: it follows the camera by mapping the screen corners
 * back into the world each frame.
 */
export class DarknessView {
  public readonly container = new Container();
  private readonly shade = new Sprite();
  private readonly scratch = new Container();
  private readonly fill = new Graphics();
  private readonly sprites: Sprite[] = [];
  private target: RenderTexture | null = null;
  private width = 0;
  private height = 0;

  constructor(private readonly renderer: Renderer) {
    this.container.addChild(this.shade);
    this.scratch.addChild(this.fill);
    this.container.visible = false;
  }

  /** Lights drawn in the last frame (debug). */
  public drawn = 0;

  /**
   * @param world the world container (its transform maps world → screen)
   * @param viewW/viewH screen size in px
   * @param opacity 0..1 darkness at the hero; ≤ 0.01 hides the view
   */
  public update(world: Container, viewW: number, viewH: number, lights: readonly LightSource[], opacity: number): void {
    if (opacity <= 0.01) {
      this.container.visible = false;
      return;
    }
    this.container.visible = true;
    this.ensureTarget(viewW, viewH);
    const rt = this.target!;
    this.fill.alpha = opacity;

    const k = rt.width / viewW;
    const scale = Math.hypot(world.worldTransform.a, world.worldTransform.b) || 1;
    let used = 0;
    for (const light of lights) {
      if (light.r <= 1 || light.a <= 0.01) continue;
      const p = world.toGlobal({ x: light.x, y: light.y });
      const sprite = this.spriteAt(used++);
      sprite.position.set(p.x * k, p.y * k);
      const d = (light.r * 2 * scale * k) / sprite.texture.width;
      sprite.scale.set(d);
      sprite.alpha = Math.min(1, light.a);
      sprite.visible = true;
    }
    for (let i = used; i < this.sprites.length; i++) this.sprites[i].visible = false;
    this.drawn = used;
    this.renderer.render({ container: this.scratch, target: rt, clear: true });

    // Place the mask over the screen: the screen's corners in world coordinates.
    // (The world may be turned on its side — Level 2's river, plan 10 — so the mask turns back.)
    const tl = world.toLocal({ x: 0, y: 0 });
    this.shade.position.set(tl.x, tl.y);
    this.shade.rotation = -world.rotation;
    this.shade.scale.set(viewW / scale / rt.width, viewH / scale / rt.height);
  }

  private spriteAt(index: number): Sprite {
    let s = this.sprites[index];
    if (!s) {
      s = new Sprite(softDisc());
      s.anchor.set(0.5);
      s.blendMode = 'erase';
      this.sprites.push(s);
      this.scratch.addChild(s);
    }
    return s;
  }

  private ensureTarget(viewW: number, viewH: number): void {
    const w = Math.max(8, Math.ceil(viewW * MASK_SCALE));
    const h = Math.max(8, Math.ceil(viewH * MASK_SCALE));
    if (this.target && this.width === w && this.height === h) return;
    this.width = w;
    this.height = h;
    this.target?.destroy(true);
    this.target = RenderTexture.create({ width: w, height: h });
    this.shade.texture = this.target;
    this.fill.clear().rect(0, 0, w, h).fill({ color: DARK_COLOR });
  }

  public destroy(): void {
    this.container.destroy({ children: true });
    this.scratch.destroy({ children: true });
    this.target?.destroy(true);
    this.target = null;
  }
}
