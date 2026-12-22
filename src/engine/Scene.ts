import { Container } from 'pixi.js';

export interface SceneContext {
  width: number;
  height: number;
}

/**
 * Base class for all screens and playable levels.
 */
export abstract class Scene {
  public readonly container = new Container();

  public abstract onEnter(ctx: SceneContext): void;
  public onResize(_width: number, _height: number): void {}
  public onFixedUpdate(_dt: number): void {}
  public onUpdate(_dt: number): void {}
  public onExit(): void {}
  /** The phone's "back" button; true = handled (see `app/backButton`). */
  public onBackButton(): boolean {
    return false;
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
