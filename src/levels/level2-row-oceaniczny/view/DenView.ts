import { type BLEND_MODES, Container, Graphics, Sprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { DenDef } from '../../../game/level/LevelDef';
import { abyssTextures } from '../art/abyssTextures';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { LIGHT_CODE } from '../art/trenchPalette';
import { denEyes, denStrike } from './denLooks';

const ADD = 'add' as BLEND_MODES;
// Flat greybox colours (greybox views are exempt from the palette rule).
const BOX_EYE = 0x34d399;
const BOX_JAW = 0xf43f5e;

/**
 * The den in the side of the canyon (an easter egg): two green eyes watch from the edge of the
 * screen, wider the nearer the hero comes; whoever jumps in is snapped up. Over the darkness.
 */
export class DenView {
  public readonly art = new Container({ label: 'den-art' });
  public readonly greybox = new Container({ label: 'den-greybox' });
  private readonly eyes: { glow: Sprite; core: Sprite }[];
  private readonly beast = new Container({ visible: false });
  private readonly head: Sprite;
  private readonly jaw: Sprite;
  private readonly box = new Graphics();
  private readonly den: DenDef;
  private elapsed = 0;
  private open = 0;
  /** Seconds since the bite; null = nobody was bitten. */
  private strikeS: number | null = null;
  private biteAt = { x: 0, y: 0 };

  constructor(
    private readonly runtime: GameplayRuntime,
    textures: TextureFactory,
  ) {
    this.den = runtime.level.den!;
    const tex = abyssTextures(textures);
    const soft = trenchBackdropTextures(textures).soft;
    const light = () => new Sprite({ texture: soft, anchor: 0.5, tint: LIGHT_CODE.moray, blendMode: ADD });
    this.eyes = [0, 1].map(() => ({ glow: light(), core: light() }));
    this.head = new Sprite({ texture: tex.denHead });
    this.jaw = new Sprite({ texture: tex.denJaw });
    this.beast.scale.set(1.5);
    this.beast.addChild(this.jaw, this.head);
    this.art.addChild(...this.eyes.flatMap((e) => [e.glow, e.core]), this.beast);
    this.greybox.addChild(this.box);
  }

  public strike(): void {
    this.strikeS = 0;
    this.biteAt = { ...this.runtime.player.body.position };
  }

  public reset(): void {
    this.strikeS = null;
  }

  public update(dt: number, reducedMotion: boolean): void {
    this.elapsed += dt;
    const p = this.runtime.player.body.position;
    const { mouth } = this.den;
    const at = { x: mouth.x + mouth.w + 12, y: mouth.y + mouth.h * 0.45 };
    const target = this.runtime.denOpen && this.strikeS === null ? denEyes(Math.hypot(p.x - at.x, p.y - at.y)) : 0;
    this.open += (target - this.open) * Math.min(1, dt * 3);
    // A slow double blink now and then.
    const beat = this.elapsed % 4.2;
    const blink = !reducedMotion && (beat < 0.12 || (beat > 0.26 && beat < 0.36)) ? 0.1 : 1;
    const lid = this.open * blink;
    this.eyes.forEach(({ glow, core }, i) => {
      const x = at.x - 6 + i * 15;
      const y = at.y + (i ? 2 : -2);
      glow.visible = core.visible = this.open > 0.02;
      glow.position.set(x, y);
      glow.scale.set(0.55);
      glow.alpha = 0.4 * lid;
      core.position.set(x + (p.x > at.x ? 1 : 0), y);
      core.scale.set(0.16, 0.13 * lid);
      core.alpha = Math.min(1, this.open * 1.5);
    });
    this.box.clear();
    if (this.open > 0.02) for (const i of [0, 1]) this.box.ellipse(at.x - 6 + i * 15, at.y, 4, 4 * lid).fill({ color: BOX_EYE, alpha: this.open });

    const pose = this.strikeS === null ? null : denStrike((this.strikeS += dt));
    this.beast.visible = pose !== null;
    if (!pose) return;
    const x = this.biteAt.x - 6 + pose.back;
    const y = this.biteAt.y + 8;
    this.beast.position.set(x, y);
    this.head.rotation = -pose.gape * 0.5;
    this.jaw.rotation = pose.gape * 0.6;
    this.box
      .poly([x, y, x + 90, y - 50 * pose.gape - 14, x - 120, y - 40])
      .poly([x, y, x + 80, y + 50 * pose.gape + 10, x - 120, y + 30])
      .fill({ color: BOX_JAW });
  }

  public destroy(): void {
    this.art.destroy({ children: true });
    this.greybox.destroy({ children: true });
  }
}
