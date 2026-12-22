import type { Container, Renderer } from 'pixi.js';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { collectLights } from '../../game/light/collectLights';
import type { LightSource } from '../../game/light/LightField';
import type { WorldBand } from '../../render/looks/worldBand';
import { DarknessView } from '../../render/world/DarknessView';
import { FlashMemoryView } from '../../render/world/FlashMemoryView';

/**
 * The real darkness of a deep-water level (Levels 2 and 3): the mask with a hole for every light and
 * the after-glow of ink flashes. The scene puts `mask` in `worldDark` and `afterglow` over it, and
 * calls `update` once a frame, after the camera moved.
 */
export class DarkWater {
  private readonly darkness: DarknessView;
  private readonly memory: FlashMemoryView;
  private readonly lights: LightSource[] = [];

  constructor(
    renderer: Renderer,
    private readonly runtime: GameplayRuntime,
  ) {
    this.darkness = new DarknessView(renderer);
    this.memory = new FlashMemoryView(runtime);
  }

  public get mask(): Container {
    return this.darkness.container;
  }

  public get afterglow(): Container {
    return this.memory.container;
  }

  /** @param addLights lights only the scene knows about. */
  public update(world: Container, viewWidth: number, viewHeight: number, band: WorldBand, addLights?: (lights: LightSource[]) => void): void {
    this.memory.update(band);
    const { trench, player } = this.runtime;
    if (!trench) return;
    const lights = collectLights(this.runtime, band.top, band.bottom, this.lights);
    addLights?.(lights);
    this.darkness.update(world, viewWidth, viewHeight, lights, trench.darknessOpacity(player.body.position.y));
  }

  /** Debug (key `L`): darkness on or off. */
  public toggle(): void {
    const trench = this.runtime.trench;
    if (trench) trench.darknessOff = !trench.darknessOff;
  }

  /** Call before the scene destroys the world. */
  public destroy(): void {
    this.memory.destroy();
    this.darkness.destroy();
  }
}
