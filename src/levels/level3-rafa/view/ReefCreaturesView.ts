import { Container, Sprite } from 'pixi.js';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { Pufferfish } from '../../../game/reef/Pufferfish';
import { REEF as R } from '../../../game/reef/reefConstants';
import type { Collider } from '../../../physics/types';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { CreatureTextures } from '../art/creatureTextures';
import { REEF_ART } from '../art/reefPalette';

/** How long a puffer stays squashed after throwing the hero off (s). */
const SQUASH_S = 0.3;

interface Puffer {
  root: Container;
  calm: Sprite;
  big: Sprite;
  ring: Sprite;
  squash: number;
}

/**
 * Art look of the reef's helpful creatures (plan 14 §3.2), pufferfish for now: a small fish that
 * starts, blows up past its size, trembles before it lets the air out and gives way under the hero.
 */
export class ReefCreaturesView {
  public readonly container = new Container({ label: 'reef-creatures' });
  private readonly puffers = new Map<Pufferfish, Puffer>();
  private time = 0;

  constructor(
    private readonly runtime: GameplayRuntime,
    private readonly tex: CreatureTextures,
  ) {}

  /** The hero bounced off a pad: give the puffer that was it a squeeze. */
  public bounce(collider: Collider): void {
    for (const [p, view] of this.puffers) if (p.collider === collider) view.squash = 1;
  }

  public update(dt: number, band: WorldBand, reducedMotion: boolean): void {
    this.time += dt;
    for (const p of this.runtime.reef?.puffers ?? []) this.show(p, this.puffers.get(p) ?? this.build(p), dt, band, reducedMotion);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private build(p: Pufferfish): Puffer {
    const root = new Container();
    const calm = new Sprite({ texture: this.tex.puffer });
    const big = new Sprite({ texture: this.tex.pufferBig });
    const ring = new Sprite({ texture: this.tex.ring, anchor: 0.5, tint: REEF_ART.puffer, alpha: 0.18 });
    ring.scale.set(R.PUFF_HERO_R / 50);
    root.addChild(ring, calm, big);
    this.container.addChild(root);
    const view = { root, calm, big, ring, squash: 0 };
    this.puffers.set(p, view);
    return view;
  }

  private show(p: Pufferfish, v: Puffer, dt: number, band: WorldBand, still: boolean): void {
    const { x, y, r } = p.shape;
    v.root.visible = inBand(band, y - 100, y + 100);
    if (!v.root.visible) return;
    v.squash = Math.max(0, v.squash - dt / SQUASH_S);
    const jitter = p.state === 'warning' && !still ? Math.sin(this.time * 60) * 2 : 0;
    const bob = p.state === 'calm' && !still ? Math.sin(this.time * 2.4 + x) * 3 : 0;
    v.root.position.set(x + jitter, y + bob);
    const calm = p.state === 'calm';
    v.calm.visible = calm;
    v.ring.visible = calm && !p.def.cork;
    v.big.visible = !calm;
    if (calm) {
      // It looks toward the hero.
      v.calm.scale.x = this.runtime.player.body.position.x < x ? -1 : 1;
      return;
    }
    const over = p.state === 'inflating' && !still ? 1 + 0.18 * Math.sin(p.progress * Math.PI) : 1;
    const kick = Math.sin(v.squash * Math.PI);
    const scale = (r / R.PUFF_R) * over;
    v.big.scale.set(scale * (1 + 0.2 * kick), scale * (1 - 0.25 * kick));
    v.big.tint = p.state === 'warning' && Math.sin(this.time * 24) > 0 ? 0xffd9d9 : 0xffffff;
  }
}
