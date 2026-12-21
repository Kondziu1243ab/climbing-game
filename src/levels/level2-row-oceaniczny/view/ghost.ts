import { Container, Sprite } from 'pixi.js';

/** How strongly a thing that gives no light still shows in the dark (plan 12 A). */
export const GHOST_ALPHA = 0.35;

/**
 * A faint copy of the things that give no light (plan 12 A). The originals lie under the darkness,
 * the copy over it: in the light the two add up to exactly the original, in the dark only the faint
 * copy is left — visible, but never glowing. Mirrors containers and sprites; `sync` follows the
 * source every frame.
 */
export class Ghost {
  public readonly container = new Container({ label: 'ghost' });

  constructor(
    private readonly source: Container,
    alpha = GHOST_ALPHA,
  ) {
    this.container.alpha = alpha;
  }

  public sync(): void {
    mirror(this.source, this.container);
  }

  public destroy(): void {
    // The textures belong to the factory: display objects only.
    this.container.destroy({ children: true });
  }
}

function mirror(source: Container, copy: Container): void {
  source.children.forEach((from, i) => {
    const to = copy.children[i] ?? copy.addChild(from instanceof Sprite ? new Sprite() : new Container());
    to.visible = from.visible;
    if (!from.visible) return;
    to.position.copyFrom(from.position);
    to.scale.copyFrom(from.scale);
    to.skew.copyFrom(from.skew);
    to.pivot.copyFrom(from.pivot);
    to.rotation = from.rotation;
    to.alpha = from.alpha;
    to.tint = from.tint;
    if (from instanceof Sprite && to instanceof Sprite) {
      to.texture = from.texture;
      to.anchor.copyFrom(from.anchor);
    }
    mirror(from as Container, to as Container);
  });
}
