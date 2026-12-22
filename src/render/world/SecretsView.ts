import { Container, Graphics, Sprite } from 'pixi.js';
import { SECRET_PALETTE as C } from '../../art/palette';
import { secretTextures } from '../../art/secretTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import type { SecretDef } from '../../game/level/LevelDef';
import { inBand, type WorldBand } from '../looks/worldBand';

/** One the player has found before: still there, but faint and without its glow. */
const KNOWN_ALPHA = 0.35;

/**
 * The secrets of a level (both looks), over the darkness: each gives a little light of its own.
 * `found` are this run's (they disappear), `known` the ones found before.
 */
export class SecretsView {
  public readonly art = new Container({ label: 'secrets' });
  public readonly greybox = new Container({ label: 'secrets-greybox' });
  private readonly items: { def: SecretDef; root: Container; glow: Sprite; mark: Graphics }[];
  private time = 0;

  constructor(
    secrets: readonly SecretDef[],
    textures: TextureFactory,
    private readonly found: ReadonlySet<string>,
    known: ReadonlySet<string>,
  ) {
    const tex = secretTextures(textures);
    this.items = secrets.map((def) => {
      const seen = known.has(def.id);
      const root = new Container({ x: def.x, y: def.y, alpha: seen ? KNOWN_ALPHA : 1 });
      const glow = new Sprite({ texture: tex.glow, anchor: 0.5, tint: C.glow, visible: !seen });
      root.addChild(glow, new Sprite({ texture: tex.items[def.kind], anchor: 0.5 }));
      const mark = new Graphics().poly([0, -11, 11, 0, 0, 11, -11, 0]).fill({ color: C.glow });
      mark.position.set(def.x, def.y);
      mark.alpha = root.alpha;
      this.art.addChild(root);
      this.greybox.addChild(mark);
      return { def, root, glow, mark };
    });
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    if (!reducedMotion) this.time += dt;
    for (const { def, root, glow, mark } of this.items) {
      const show = !this.found.has(def.id) && inBand(band, def.y - 30, def.y + 30);
      root.visible = mark.visible = show;
      if (!show) continue;
      glow.alpha = 0.55 + 0.25 * Math.sin(this.time * 3);
      root.y = def.y + Math.sin(this.time * 2 + def.x) * 1.5;
    }
  }

  public destroy(): void {
    this.art.destroy({ children: true });
    this.greybox.destroy({ children: true });
  }
}
