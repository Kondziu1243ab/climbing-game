import { Container, Graphics } from 'pixi.js';
import type { BulkheadChase } from '../../game/hazards/BulkheadChase';
import { HAZARD_PALETTE, SHAFT_PALETTE } from '../../art/palette';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';

/** Spacing of the closed bulkhead doors below the cut-off line. */
const DOOR_SPACING = 220;
const DEPTH_SHOWN = 1800;
/** Height of the crimson glow above the cut-off line: visible on screen before the doors are. */
const GLOW_H = 300;
const GLOW_BANDS = 12;
/** Gap (px) at which the screen-edge glow starts (wider than the gameplay "near" gap). */
const EDGE_FAR_GAP = 900;
/** The giant moray's flat greybox colours. */
const MORAY_GLOW = 0x38ffb3;
const MORAY_BODY = 0x06241a;
const MORAY_JAW = 0x0e3d2c;
const MORAY_TEETH = 0xa7f3d0;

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
    this.indicator.position.set(width / 2, height - 52);
    this.width = width;
    this.height = height;
  }

  public update(dt: number, playerY: number): void {
    this.elapsed += dt;
    const g = this.g.clear();
    const chase = this.chase;
    const visible = chase.state !== 'idle';
    const moray = chase.def.look === 'moray';
    // The slot (`ViewSlots`) owns `world.visible`; the drawing only shows while the chase runs.
    this.g.visible = visible;
    if (visible && moray) {
      this.drawMoray(g);
    } else if (visible) {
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
      const accent = moray ? MORAY_GLOW : HAZARD_PALETTE.chase;
      const near = Math.max(0, Math.min(1, 1 - chase.gap(playerY) / EDGE_FAR_GAP));
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (5 + near * 8));
      const h = 50 + 110 * near;
      for (let i = 0; i < 8; i++) {
        const k = 1 - i / 8;
        edge.rect(0, this.height - (i + 1) * (h / 8), this.width, h / 8).fill({ color: accent, alpha: (0.12 + 0.22 * near) * (0.7 + 0.3 * pulse) * k * k });
      }
      if (moray) {
        this.drawMorayIndicator(ind, proximity, near);
        ind.alpha = 0.5 + 0.5 * Math.max(near, proximity);
        return;
      }
      // Bulkhead icon (plan 03, O2): a striped door closing from below, an arrow up ("climb!")
      // and a bar of how close it is. Blinks faster as it closes in.
      const blink = 0.6 + 0.4 * Math.sin(this.elapsed * (6 + proximity * 14));
      const s = 1 + proximity * 0.35;
      const w = 30 * s;
      const ih = 14 * s;
      ind.roundRect(-w - 6, -34 * s, (w + 6) * 2, 52 * s + 10, 10).fill({ color: SHAFT_PALETTE.plateDark, alpha: 0.85 }).stroke({ width: 2, color: HAZARD_PALETTE.chase, alpha: blink });
      // Two wings meeting in the middle, hazard stripes along their top edge.
      ind.rect(-w, 0, w - 1, ih).fill({ color: SHAFT_PALETTE.plate }).rect(1, 0, w - 1, ih).fill({ color: SHAFT_PALETTE.plate });
      for (let x = -w; x < w; x += 8 * s) ind.poly([x, 0, x + 4 * s, 0, x + 1 * s, 4 * s, x - 3 * s, 4 * s]).fill({ color: HAZARD_PALETTE.stripeA });
      // Arrow up.
      ind.poly([0, -28 * s, 10 * s, -16 * s, 4 * s, -16 * s, 4 * s, -6 * s, -4 * s, -6 * s, -4 * s, -16 * s, -10 * s, -16 * s]).fill({ color: HAZARD_PALETTE.ledDanger, alpha: blink });
      // Proximity bar.
      ind.roundRect(-w, ih + 5, w * 2, 4, 2).fill({ color: HAZARD_PALETTE.stripeB, alpha: 0.9 });
      ind.roundRect(-w, ih + 5, w * 2 * Math.max(0.05, Math.max(near, proximity)), 4, 2).fill({ color: HAZARD_PALETTE.chase });
      ind.alpha = 0.5 + 0.5 * Math.max(near, proximity);
    }
  }

  /**
   * The giant moray, seen as its head and glowing teeth cutting the water at `killY` (the line
   * that kills, lifted by a lunge), its body below, eyes lit. Greybox: shapes and flat colours.
   */
  private drawMoray(g: Graphics): void {
    const chase = this.chase;
    const W = C.WORLD_WIDTH;
    const line = chase.killY;
    const lunge = chase.def.lunge;
    const flare = chase.lungePhase === 'telegraph' ? chase.lungeProgress : chase.lungePhase === 'lunge' ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5);
    // Green glow above the jaws (it lights the shaft from below).
    const bandH = GLOW_H / GLOW_BANDS;
    for (let i = 0; i < GLOW_BANDS; i++) {
      const k = 1 - i / GLOW_BANDS;
      g.rect(-40, line - (i + 1) * bandH, W + 80, bandH).fill({ color: MORAY_GLOW, alpha: (0.1 + 0.1 * pulse + 0.2 * flare) * k * k });
    }
    // The body below the jaws, with a travelling wave of light along it.
    g.rect(-40, line, W + 80, DEPTH_SHOWN).fill({ color: MORAY_BODY });
    for (let y = line + 40; y < line + DEPTH_SHOWN; y += 70) {
      const wave = 0.5 + 0.5 * Math.sin(this.elapsed * 3 - y * 0.02);
      g.rect(W / 2 - 60, y, 120, 8).fill({ color: MORAY_GLOW, alpha: 0.15 + 0.35 * wave });
    }
    // Jaws: a row of teeth hanging into the water along the line, bigger while it flares.
    const tooth = 16 + 18 * flare;
    for (let x = -10; x < W + 10; x += 28) {
      g.poly([x, line, x + 14, line, x + 7, line - tooth]).fill({ color: flare > 0.5 ? 0xffffff : MORAY_TEETH });
    }
    g.rect(-40, line, W + 80, 10).fill({ color: MORAY_JAW });
    // Eyes.
    for (const x of [W * 0.32, W * 0.68]) {
      g.circle(x, line + 34, 11).fill({ color: MORAY_GLOW });
      g.circle(x, line + 34, 4).fill({ color: 0x021008 });
    }
    // Warning bar across the jaws while it telegraphs a bite (drawn flat, always readable).
    if (lunge && chase.lungePhase === 'telegraph') {
      g.rect(-40, line - 5, W + 80, 5).fill({ color: 0xff3864, alpha: 0.5 + 0.5 * pulse });
    }
  }

  /** A toothed jaw instead of the bulkhead icon, with the closeness bar. */
  private drawMorayIndicator(ind: Graphics, proximity: number, near: number): void {
    const blink = 0.6 + 0.4 * Math.sin(this.elapsed * (6 + proximity * 14));
    const s = 1 + proximity * 0.35;
    const w = 30 * s;
    ind.roundRect(-w - 6, -34 * s, (w + 6) * 2, 52 * s + 10, 10).fill({ color: 0x04120d, alpha: 0.85 }).stroke({ width: 2, color: MORAY_GLOW, alpha: blink });
    for (let x = -w; x < w; x += 10 * s) ind.poly([x, 0, x + 5 * s, 0, x + 2.5 * s, -12 * s]).fill({ color: MORAY_TEETH });
    ind.rect(-w, 0, w * 2, 5 * s).fill({ color: MORAY_JAW });
    ind.poly([0, -28 * s, 10 * s, -16 * s, 4 * s, -16 * s, 4 * s, -6 * s, -4 * s, -6 * s, -4 * s, -16 * s, -10 * s, -16 * s]).fill({ color: MORAY_GLOW, alpha: blink });
    ind.roundRect(-w, 12 * s, w * 2, 4, 2).fill({ color: 0x0c2a20, alpha: 0.9 });
    ind.roundRect(-w, 12 * s, w * 2 * Math.max(0.05, Math.max(near, proximity)), 4, 2).fill({ color: MORAY_GLOW });
  }

  public destroy(): void {
    this.world.destroy({ children: true });
    this.screen.destroy({ children: true });
  }
}
