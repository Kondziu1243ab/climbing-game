import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { UI_FONT } from '../../app/fonts';
import { ghostTexture } from '../../art/ghostTextures';
import { GHOST_PALETTE as C } from '../../art/palette';
import type { TextureFactory } from '../../art/TextureFactory';
import type { GhostTrack } from '../../game/ghost/ghostTrack';
import { PHYSICS_CONSTANTS as P } from '../../physics/constants';

export interface GhostRunner {
  kind: 'own' | 'leader';
  track: GhostTrack;
  skin: string;
  /** Shown over the leader's ghost. */
  nick?: string;
}

/**
 * The recorded runs moving through the level (both looks): a see-through hero, turquoise for the
 * player's own, gold with a name for the leader's. Under the hero and the darkness, no collisions.
 */
export class GhostRunnerView {
  public readonly art = new Container({ label: 'ghosts' });
  public readonly greybox = new Container({ label: 'ghosts-greybox' });
  private items: { runner: GhostRunner; root: Container; mark: Graphics }[] = [];

  constructor(private readonly textures: TextureFactory) {}

  public setRunners(runners: readonly GhostRunner[]): void {
    for (const c of [this.art, this.greybox]) for (const child of c.removeChildren()) child.destroy({ children: true });
    this.items = runners.map((runner) => {
      const root = new Container({ visible: false });
      root.addChild(new Sprite({ texture: ghostTexture(this.textures, runner.skin), anchor: { x: 0.5, y: 0.5 }, tint: C[runner.kind], alpha: 0.4 }));
      if (runner.nick) {
        const name = new Text({ text: runner.nick, style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '800', fill: C.leader } });
        name.anchor.set(0.5);
        name.y = -46;
        name.alpha = 0.75;
        root.addChild(name);
      }
      const mark = new Graphics().circle(0, 0, P.PLAYER_PHYSICS_R).stroke({ width: 2, color: C[runner.kind], alpha: 0.7 });
      mark.visible = false;
      this.art.addChild(root);
      this.greybox.addChild(mark);
      return { runner, root, mark };
    });
  }

  public update(runTime: number): void {
    for (const { runner, root, mark } of this.items) {
      const at = runner.track.at(runTime);
      root.visible = mark.visible = at !== null;
      if (!at) continue;
      root.position.set(at.x, at.y);
      mark.position.set(at.x, at.y);
    }
  }

  public destroy(): void {
    this.art.destroy({ children: true });
    this.greybox.destroy({ children: true });
  }
}
