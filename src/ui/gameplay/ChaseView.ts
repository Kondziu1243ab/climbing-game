import { Container, Graphics } from 'pixi.js';
import type { BulkheadChase } from '../../entities/hazards/BulkheadChase';
import { HAZARD_PALETTE } from '../../art/palette';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';

/** Spacing of the closed bulkhead doors below the cut-off line. */
const DOOR_SPACING = 220;
const DEPTH_SHOWN = 1800;
/** Height of the crimson glow above the cut-off line: visible on screen before the doors are. */
const GLOW_H = 300;
const GLOW_BANDS = 12;
/** Gap (px) at which the screen-edge glow starts (wider than the gameplay "near" gap). */
const EDGE_FAR_GAP = 900;

/**
 * Greybox of the bulkhead chase (§3.8): a crimson glow at the cut-off line and closed steel
 * doors below it (world space), plus the proximity indicator at the bottom of the screen.
 */
export class ChaseView {
  public readonly world = new Container();
  public readonly screen = new Container();
  private readonly g = new Graphics();
  private readonly indicator = new Graphics();
  private readonly edge = new Graphics();
  private elapsed = 0;
  private width = 0;
  private height = 0;

  constructor(private readonly chase: BulkheadChase) {
    this.world.addChild(this.g);
    this.screen.addChild(this.edge, this.indicator);
  }

  /** Lays out the screen indicator at the bottom centre. */
  public layout(width: number, height: number): void {
    this.indicator.position.set(width / 2, height - 46);
    this.width = width;
    this.height = height;
  }

  public update(dt: number, playerY: number): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const chase = this.chase;
    const visible = chase.state !== 'idle';
    // The slot (`ViewSlots`) owns `world.visible`; the drawing only shows while the chase runs.
    this.g.visible = visible;
    if (visible) {
      const line = chase.lineY;
      const W = C.WORLD_WIDTH;
      // Glow above the line (pulsing): tall and bright enough to read from far up the shaft.
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 6);
      const bandH = GLOW_H / GLOW_BANDS;
      for (let i = 0; i < GLOW_BANDS; i++) {
        const k = 1 - i / GLOW_BANDS;
        g.rect(-40, line - (i + 1) * bandH, W + 80, bandH).fill({ color: HAZARD_PALETTE.chase, alpha: (0.1 + 0.12 * pulse) * k * k });
      }
      // Closed zone
      g.rect(-40, line, W + 80, DEPTH_SHOWN).fill({ color: 0x1c0a0a });
      // Leading door: two wings meeting in the middle, with sparks at the seam
      g.rect(-40, line, W / 2 + 40, 26).fill({ color: 0x475569 }).stroke({ width: 2, color: 0xef4444, alignment: 1 });
      g.rect(W / 2, line, W / 2 + 40, 26).fill({ color: 0x475569 }).stroke({ width: 2, color: 0xef4444, alignment: 1 });
      for (let x = 0; x < W; x += 30) g.rect(x, line + 8, 15, 10).fill({ color: 0xfacc15, alpha: 0.85 });
      // Doors further down
      const firstDoor = Math.ceil((line + 60) / DOOR_SPACING) * DOOR_SPACING;
      for (let y = firstDoor; y < line + DEPTH_SHOWN; y += DOOR_SPACING) {
        g.rect(-40, y, W + 80, 20).fill({ color: 0x334155 });
        g.moveTo(W / 2, y).lineTo(W / 2, y + 20).stroke({ width: 2, color: 0x0f172a });
      }
    }

    // Screen-edge glow and indicator: shown for the whole chase, stronger when closer.
    const proximity = chase.proximity(playerY);
    const ind = this.indicator.clear();
    const edge = this.edge.clear();
    this.screen.visible = chase.running;
    if (chase.running) {
      const near = Math.max(0, Math.min(1, 1 - chase.gap(playerY) / EDGE_FAR_GAP));
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (5 + near * 8));
      const h = 50 + 110 * near;
      for (let i = 0; i < 8; i++) {
        const k = 1 - i / 8;
        edge.rect(0, this.height - (i + 1) * (h / 8), this.width, h / 8).fill({ color: HAZARD_PALETTE.chase, alpha: (0.12 + 0.22 * near) * (0.7 + 0.3 * pulse) * k * k });
      }
      const blink = 0.6 + 0.4 * Math.sin(this.elapsed * (6 + proximity * 14));
      const s = 1 + proximity * 0.35;
      ind.poly([0, -22 * s, 24 * s, 16 * s, -24 * s, 16 * s]).fill({ color: 0x7f1d1d, alpha: 0.85 }).stroke({ width: 2.5, color: 0xef4444, alpha: blink });
      ind.rect(-12 * s, 2 * s, 24 * s, 5 * s).fill({ color: 0xfecaca });
      ind.rect(-12 * s, 9 * s, 24 * s, 3 * s).fill({ color: 0xfecaca, alpha: 0.7 });
      ind.alpha = 0.5 + 0.5 * Math.max(near, proximity);
    }
  }

  public destroy(): void {
    this.world.destroy({ children: true });
    this.screen.destroy({ children: true });
  }
}
