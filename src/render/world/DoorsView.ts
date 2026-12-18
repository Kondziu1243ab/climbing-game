import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import type { DoorDef } from '../../game/level/LevelDef';
import { SURFACE_COLORS } from './GreyboxWorldView';

interface DoorView {
  def: DoorDef;
  /** Parts that shrink toward their hinge when the door opens. */
  parts: Graphics[];
  open: boolean;
  /** Warning lamps of a cyclic bulkhead (blink before it closes). */
  lamps: Graphics | null;
}

const OPEN_S = 0.45;


/**
 * Greybox doors driven by the level script (tank lid, shaft bulkhead, purge valve).
 * The collider is switched by the runtime; this only animates the look:
 * - `lid` flips up around its left hinge,
 * - `slide` retracts into the left wall,
 * - `wings` splits in two halves that retract into the sides.
 */
export class DoorsView extends Container {
  private readonly views = new Map<string, DoorView>();

  /** @param clock world animation clock (doors freeze with the world). */
  constructor(doors: readonly DoorDef[], private readonly clock: AnimClock) {
    super();
    for (const def of doors) {
      const view: DoorView = { def, parts: this.build(def), open: false, lamps: def.cycle ? this.buildLamps(def) : null };
      this.views.set(def.id, view);
      this.setOpen(def.id, Boolean(def.open), true);
    }
  }

  /** Opens or closes a door; `instant` skips the animation (restarts). */
  public setOpen(id: string, open: boolean, instant = false): void {
    const view = this.views.get(id);
    if (!view) return;
    view.open = open;
    const style = view.def.style ?? 'slide';
    gsap.killTweensOf(view.parts);
    gsap.killTweensOf(view.parts.map((p) => p.scale));
    for (const part of view.parts) {
      if (style === 'lid') {
        const to = { rotation: open ? -1.9 : 0, alpha: open ? 0.55 : 1 };
        if (instant) {
          part.rotation = to.rotation;
          part.alpha = to.alpha;
        }
        else this.clock.to(part, { ...to, duration: open ? 0.35 : 0.2, ease: open ? 'back.out(2)' : 'power2.in' });
      } else {
        const scaleX = open ? 0.04 : 1;
        if (instant) part.scale.x = scaleX;
        else this.clock.to(part.scale, { x: scaleX, duration: open ? OPEN_S : 0.22, ease: open ? 'power2.inOut' : 'power3.in' });
      }
    }
  }

  public isOpen(id: string): boolean {
    return this.views.get(id)?.open ?? false;
  }

  /**
   * Warning lamps of a cyclic bulkhead: `progress` 0..1 through the warning (blinking faster toward
   * the end), or null when it is not about to close.
   */
  public setWarning(id: string, progress: number | null): void {
    const lamps = this.views.get(id)?.lamps;
    if (!lamps) return;
    if (progress === null) {
      lamps.alpha = 0.18;
      return;
    }
    const blinks = 3 + progress * 5;
    lamps.alpha = Math.floor(progress * blinks * 2) % 2 === 0 ? 1 : 0.25;
  }

  /** Hides a door's greybox look (its art view draws it). */
  public setHidden(id: string, hidden: boolean): void {
    const view = this.views.get(id);
    if (view) for (const part of view.parts) part.visible = !hidden;
  }

  /** Back to the level's initial state (before a restart replays the script). */
  public reset(): void {
    for (const [id, view] of this.views) this.setOpen(id, Boolean(view.def.open), true);
  }

  public override destroy(): void {
    for (const view of this.views.values()) {
      gsap.killTweensOf(view.parts);
      gsap.killTweensOf(view.parts.map((p) => p.scale));
    }
    super.destroy({ children: true });
  }

  /** Two amber lamps on the walls at the ends of a cyclic bulkhead (they never move). */
  private buildLamps(def: DoorDef): Graphics {
    const { x, y, w, h } = def.shape;
    const g = new Graphics();
    for (const cx of [x + 7, x + w - 7]) g.circle(cx, y - 8, 5).fill({ color: 0xfbbf24 }).circle(cx, y - 8, 9).fill({ color: 0xfbbf24, alpha: 0.25 });
    g.rect(x, y + h, w, 2).fill({ color: 0xfbbf24, alpha: 0.5 });
    g.alpha = 0.18;
    this.addChild(g);
    return g;
  }

  private build(def: DoorDef): Graphics[] {
    const { x, y, w, h } = def.shape;
    const colors = SURFACE_COLORS[def.surface];
    const style = def.style ?? 'slide';
    const halves = style === 'wings' ? [0, 1] : [0];
    const partW = w / halves.length;
    return halves.map((i) => {
      const g = new Graphics();
      // Drawn from its hinge: the left part hinges on the left edge, the right part on the right edge.
      const fromRight = i === 1;
      const left = fromRight ? -partW : 0;
      g.rect(left, 0, partW, h).fill({ color: colors.fill }).stroke({ width: 1.5, color: colors.stroke, alignment: 1 });
      // Hazard stripes make doors read as machinery, not walls.
      for (let sx = left + 6; sx < left + partW - 4; sx += 14) {
        g.moveTo(sx, h - 2).lineTo(Math.min(sx + 7, left + partW - 2), 2);
      }
      g.stroke({ width: 2, color: 0xfbbf24, alpha: 0.6 });
      g.position.set(fromRight ? x + w : x, y);
      this.addChild(g);
      return g;
    });
  }
}
