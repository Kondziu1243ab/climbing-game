import { Container, Graphics, TilingSprite } from 'pixi.js';
import type { Engine } from '../../../engine/Engine';
import type { LevelModule, StudioBackdrop } from '../../../levels/types';
import { checkerTexture, STUDIO_COLORS } from '../studioKit';

/** What sits behind a previewed asset or animation. */
export type BackgroundMode = 'checker' | 'white' | 'light' | 'dark' | 'game';

export const BACKGROUND_NAMES: Record<BackgroundMode, string> = {
  checker: 'Szachownica',
  white: 'Białe',
  light: 'Jasne',
  dark: 'Ciemne',
  game: 'Gra',
};

/**
 * Background of the full-screen preview: a checkerboard (readable for light and dark art), a flat
 * colour, or the game's own background of a section (from the level's studio catalogue).
 */
export class StageBackground {
  public readonly container = new Container();
  private backdrop: StudioBackdrop | null = null;
  private mode: BackgroundMode = 'checker';
  private section = 0;
  private width = 1;
  private height = 1;

  constructor(
    private readonly engine: Engine,
    private readonly level: LevelModule,
  ) {}

  public set(mode: BackgroundMode, section: number): void {
    if (mode === this.mode && section === this.section && this.container.children.length > 0) return;
    this.mode = mode;
    this.section = section;
    this.rebuild();
  }

  public layout(x: number, y: number, width: number, height: number): void {
    this.container.position.set(x, y);
    if (width === this.width && height === this.height && this.container.children.length > 0) return;
    this.width = width;
    this.height = height;
    this.rebuild();
  }

  public update(dt: number): void {
    this.backdrop?.update(dt);
  }

  public destroy(): void {
    this.clear();
    this.container.destroy({ children: true });
  }

  private clear(): void {
    this.backdrop?.destroy();
    this.backdrop = null;
    // Tiling sprites show the studio's checker texture: the factory owns it, so no `destroy(true)`.
    for (const child of this.container.removeChildren()) child.destroy({ children: true });
  }

  private rebuild(): void {
    this.clear();
    const { width, height } = this;
    const studio = this.level.studio;
    if (this.mode === 'game' && studio) {
      this.backdrop = studio.backdrop(this.engine, this.section, width, height);
      this.container.addChild(this.backdrop.container);
      return;
    }
    if (this.mode === 'checker') {
      this.container.addChild(new TilingSprite({ texture: checkerTexture(this.engine.textures), width, height }));
      return;
    }
    const color = this.mode === 'white' ? STUDIO_COLORS.white : this.mode === 'light' ? STUDIO_COLORS.light : STUDIO_COLORS.dark;
    this.container.addChild(new Graphics().rect(0, 0, width, height).fill({ color }));
  }
}
