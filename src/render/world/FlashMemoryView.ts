import { Container, Graphics } from 'pixi.js';
import { HERO_FX } from '../../art/palette';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../game/hazards/trenchConstants';
import type { Shape } from '../../physics/types';
import { inBand, type WorldBand } from '../looks/worldBand';

/** Bounding box of a shape: [left, top, right, bottom]. */
function bounds(s: Shape): [number, number, number, number] {
  if (s.kind === 'rect') return [s.x, s.y, s.x + s.w, s.y + s.h];
  if (s.kind === 'circle') return [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r];
  return [Math.min(s.ax, s.bx) - s.r, Math.min(s.ay, s.by) - s.r, Math.max(s.ax, s.bx) + s.r, Math.max(s.ay, s.by) + s.r];
}

/**
 * The after-glow of ink flashes (plan 09 §1): in the real darkness of Level 2 the edges of the
 * solids a flash lit keep a faint outline for `FLASH_MEMORY_S`, so the hero can plan the next jump
 * after the light is gone. Drawn above the darkness, in both graphics modes (it is light, not art).
 */
export class FlashMemoryView {
  public readonly container = new Container();
  private readonly g = new Graphics();

  constructor(private readonly runtime: GameplayRuntime) {
    this.container.addChild(this.g);
  }

  public update(band: WorldBand): void {
    const g = this.g.clear();
    const trench = this.runtime.trench;
    if (!trench || trench.darknessOff || trench.memories.length === 0) return;
    const R = T.INK_FLASH_RADIUS;
    for (const m of trench.memories) {
      if (!inBand(band, m.y - R, m.y + R)) continue;
      // Fades in while the flash itself dims, then out over the rest of the memory.
      const life = m.age / T.FLASH_MEMORY_S;
      const fade = Math.min(1, m.age / (T.INK_FLASH_S * 0.6)) * (1 - life);
      if (fade <= 0.01) continue;
      for (const c of this.runtime.physics.colliders) {
        if (!c.enabled || c.surface === 'HAZARD') continue;
        const [l, t, r, b] = bounds(c.shape);
        // Nearest point of the box to the flash: only edges within its reach glow.
        const nx = Math.max(l, Math.min(m.x, r));
        const ny = Math.max(t, Math.min(m.y, b));
        const d = Math.hypot(nx - m.x, ny - m.y);
        if (d > R) continue;
        const alpha = 0.55 * fade * (1 - (d / R) ** 2);
        const s = c.shape;
        if (s.kind === 'rect') g.rect(s.x, s.y, s.w, s.h);
        else if (s.kind === 'circle') g.circle(s.x, s.y, s.r);
        else {
          const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1;
          const px = (-(s.by - s.ay) / len) * s.r;
          const py = ((s.bx - s.ax) / len) * s.r;
          g.poly([s.ax + px, s.ay + py, s.bx + px, s.by + py, s.bx - px, s.by - py, s.ax - px, s.ay - py]);
        }
        g.stroke({ width: 1.5, color: HERO_FX.flashMemory, alpha });
      }
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
