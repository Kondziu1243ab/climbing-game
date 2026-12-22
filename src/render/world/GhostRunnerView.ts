import { Container, Graphics, Sprite } from 'pixi.js';
import { ghostTexture } from '../../art/ghostTextures';
import { GHOST_COLOR } from '../../art/palette';
import type { TextureFactory } from '../../art/TextureFactory';
import type { GhostTrack } from '../../game/ghost/ghostTrack';
import { PHYSICS_CONSTANTS as P } from '../../physics/constants';

/**
 * The player's own fastest recorded run moving through the level (both looks): a see-through
 * turquoise hero in the skin of that run. Under the hero, over the darkness, no collisions.
 */
export class GhostRunnerView {
  public readonly art = new Container({ label: 'ghost' });
  public readonly greybox = new Container({ label: 'ghost-greybox' });
  private readonly sprite = new Sprite({ anchor: 0.5, tint: GHOST_COLOR, alpha: 0.7, visible: false });
  private readonly mark = new Graphics({ visible: false });
  private track: GhostTrack | null = null;

  constructor(private readonly textures: TextureFactory) {
    this.mark.circle(0, 0, P.PLAYER_PHYSICS_R).stroke({ width: 2, color: GHOST_COLOR, alpha: 0.7 });
    this.art.addChild(this.sprite);
    this.greybox.addChild(this.mark);
  }

  /** The run to replay, in the skin it was swum in. */
  public setRun(track: GhostTrack, skin: string): void {
    this.track = track;
    this.sprite.texture = ghostTexture(this.textures, skin);
  }

  public update(runTime: number, shown: boolean): void {
    const at = shown ? (this.track?.at(runTime) ?? null) : null;
    this.sprite.visible = this.mark.visible = at !== null;
    if (!at) return;
    this.sprite.position.set(at.x, at.y);
    this.mark.position.set(at.x, at.y);
  }

  public destroy(): void {
    this.art.destroy({ children: true });
    this.greybox.destroy({ children: true });
  }
}
