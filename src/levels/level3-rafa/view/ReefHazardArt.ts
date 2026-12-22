import { Container, Sprite } from 'pixi.js';
import { prefersReducedMotion } from '../../../anim/motion';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { PatrolEnemy } from '../../../game/enemies/PatrolEnemy';
import type { Shrimp } from '../../../game/entities/Shrimp';
import type { HazardArt, HazardKind } from '../../../render/contracts/hazardArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { LifeTextures } from '../art/lifeTextures';

/** Shrimp to eat and lionfish to keep clear of (plan 14 §3.2). */
export class ReefHazardArt implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['shrimps', 'enemies'];
  public readonly unlit = new Container({ label: 'reef-hazards' });
  public readonly lit = new Container({ label: 'reef-hazards-lit' });
  private readonly shrimps: { shrimp: Shrimp; view: Sprite }[];
  private readonly fish: { enemy: PatrolEnemy; root: Container; fan: Sprite; body: Sprite }[];
  private time = 0;

  constructor(runtime: GameplayRuntime, life: LifeTextures) {
    this.shrimps = runtime.shrimps.map((shrimp) => {
      const view = new Sprite({ texture: life.shrimp, x: shrimp.position.x, y: shrimp.position.y });
      this.lit.addChild(view);
      return { shrimp, view };
    });
    this.fish = runtime.enemies.map((enemy) => {
      const r = Math.round(enemy.shape.r);
      const root = new Container();
      const fan = new Sprite({ texture: life.lionFan(r) });
      const body = new Sprite({ texture: life.lionBody(r) });
      root.addChild(fan, body);
      this.lit.addChild(root);
      return { enemy, root, fan, body };
    });
  }

  public update(dt: number, band: WorldBand): void {
    const still = prefersReducedMotion();
    this.time += dt;
    for (const { shrimp, view } of this.shrimps) {
      const { x, y } = shrimp.position;
      view.visible = !shrimp.collected && inBand(band, y - 20, y + 20);
      if (!view.visible || still) continue;
      view.y = y + Math.sin(this.time * 3 + x) * 3;
      view.rotation = Math.sin(this.time * 5 + y) * 0.15;
    }
    for (const f of this.fish) {
      const { x, y, r } = f.enemy.shape;
      f.root.visible = inBand(band, y - r - 10, y + r + 10);
      if (!f.root.visible) continue;
      f.root.position.set(x, y);
      f.body.scale.x = f.enemy.facing;
      // The fan of spines ripples.
      if (!still) {
        f.fan.rotation = Math.sin(this.time * 2.2 + y) * 0.12;
        f.fan.scale.set(1 - 0.05 * (0.5 + 0.5 * Math.sin(this.time * 5 + y)));
      }
    }
  }

  public reset(): void {}

  public destroy(): void {
    // The scene owns the layers' parents; the textures belong to the factory.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }
}
