import { Container, MeshRope, Point, Sprite } from 'pixi.js';
import { MORAY as M } from '../../../game/moray/morayConstants';
import type { Vec2 } from '../../../physics/types';
import type { CreatureTextures } from '../art/creatureTextures';

/** Links of the body. */
export const SPINE_POINTS = 16;

/**
 * The moray's picture (plan 14 §3.1), used by every meeting with it: a body on a rope that follows a
 * spine of points, a head with a working jaw and an eye that shines. `body` shows the animal, `glow`
 * what shines of its own (the eye). The caller owns where it is; the rig only poses it.
 */
export class MorayRig {
  public readonly body = new Container();
  public readonly glow = new Container();
  private readonly mirror = new Container();
  private readonly points: Point[] = Array.from({ length: SPINE_POINTS }, () => new Point());
  private readonly rope: MeshRope;
  private readonly head = new Container();
  private readonly jaw: Sprite;
  private readonly eye: Sprite;

  constructor(tex: CreatureTextures) {
    this.rope = new MeshRope({ texture: tex.morayBody, points: this.points, textureScale: 0 });
    this.mirror.addChild(this.rope);
    this.jaw = new Sprite({ texture: tex.morayJaw, x: -M.HEAD_R * 0.1, y: M.HEAD_R * 0.1 });
    this.head.addChild(this.jaw, new Sprite({ texture: tex.morayHead }));
    this.eye = new Sprite({ texture: tex.morayEye });
    this.glow.addChild(this.eye);
    this.body.addChild(this.mirror, this.head);
  }

  /**
   * `spine`: head first, evenly spaced. `angle`: where it looks. `gape` 0..1: how wide the jaws are.
   * `calm` dims the eye.
   */
  public pose(spine: readonly Vec2[], angle: number, gape: number, calm = false): void {
    // Looking left the animal is mirrored, so its fin stays on top.
    const flip = Math.cos(angle) < 0 ? -1 : 1;
    this.mirror.scale.y = flip;
    const last = spine.length - 1;
    this.points.forEach((p, i) => {
      const at = (i / (SPINE_POINTS - 1)) * last;
      const a = spine[Math.floor(at)];
      const b = spine[Math.min(last, Math.ceil(at))];
      const k = at - Math.floor(at);
      p.set(a.x + (b.x - a.x) * k, (a.y + (b.y - a.y) * k) * flip);
    });
    const head = spine[0];
    this.head.position.set(head.x, head.y);
    this.head.rotation = angle;
    this.head.scale.y = flip;
    this.jaw.rotation = 0.08 + 0.55 * gape;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const along = M.HEAD_R * 0.25;
    const up = -M.HEAD_R * 0.55 * flip;
    this.eye.position.set(head.x + c * along - s * up, head.y + s * along + c * up);
    this.eye.scale.set(calm ? 0.8 : 1.15);
    this.eye.alpha = calm ? 0.7 : 1;
  }

  public set visible(on: boolean) {
    this.body.visible = on;
    this.glow.visible = on;
  }
}
