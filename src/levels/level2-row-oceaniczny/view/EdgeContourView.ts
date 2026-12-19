import { Container, Graphics } from 'pixi.js';
import type { LevelDef } from '../../../game/level/LevelDef';
import type { Shape } from '../../../physics/types';
import { SURFACE_RIM, ZONE_LOOKS, zoneAt } from '../art/trenchPalette';

/** The outline of a shape as a closed path on `g` (a stroke is applied by the caller). */
export function traceShape(g: Graphics, s: Shape): void {
  if (s.kind === 'rect') {
    g.rect(s.x, s.y, s.w, s.h);
  } else if (s.kind === 'circle') {
    g.circle(s.x, s.y, s.r);
  } else {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1;
    const px = (-(s.by - s.ay) / len) * s.r;
    const py = ((s.bx - s.ax) / len) * s.r;
    g.poly([s.ax + px, s.ay + py, s.bx + px, s.by + py, s.bx - px, s.by - py, s.ax - px, s.ay - py]);
  }
}

/** Centre Y of a shape, to pick the zone whose rim colour it takes. */
function centreY(s: Shape): number {
  if (s.kind === 'rect') return s.y + s.h / 2;
  if (s.kind === 'circle') return s.y;
  return (s.ay + s.by) / 2;
}

/**
 * Plan 10 §1, "never a black screen": a very faint cold outline along every solid, drawn once
 * (static geometry, not redrawn per frame) and kept over the darkness. The corridor is always
 * sensed, while detail, colour and enemies stay for the light to reveal. Slick surfaces glint
 * colder than sticky ones, so the difference can be read even in the gloom (§4.2).
 */
export class EdgeContourView {
  public readonly container = new Container({ label: 'edge-contour' });

  constructor(level: LevelDef) {
    const slick = new Graphics();
    const hazard = new Graphics();
    // One path per rim colour (zones differ a little in warmth), so strokes batch.
    const byColor = new Map<number, Graphics>();
    const stickyFor = (color: number) => {
      let g = byColor.get(color);
      if (!g) {
        g = new Graphics();
        byColor.set(color, g);
      }
      return g;
    };
    for (const solid of level.solids) {
      const s = solid.shape;
      if (solid.surface === 'NON_STICKY') traceShape(slick, s);
      else if (solid.surface === 'HAZARD') traceShape(hazard, s);
      else traceShape(stickyFor(ZONE_LOOKS[zoneAt(centreY(s)).id].rim), s);
    }
    slick.stroke({ width: SURFACE_RIM.width, color: SURFACE_RIM.slick.color, alpha: SURFACE_RIM.slick.alpha });
    hazard.stroke({ width: SURFACE_RIM.width, color: SURFACE_RIM.hazard.color, alpha: SURFACE_RIM.hazard.alpha });
    for (const [color, g] of byColor) {
      g.stroke({ width: SURFACE_RIM.width, color, alpha: SURFACE_RIM.stickyAlpha });
      this.container.addChild(g);
    }
    this.container.addChild(slick, hazard);
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
