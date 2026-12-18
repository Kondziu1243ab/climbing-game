import { Graphics } from 'pixi.js';
import { UI_PALETTE } from '../../art/palette';
import type { TextureFactory } from '../../art/TextureFactory';
import type { InputManager } from '../../engine/InputManager';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { maxDragPx } from '../../physics/slingshot';
import type { ViewSlots } from '../../render/looks/viewSlots';
import { TrajectoryArt } from '../../render/world/TrajectoryArt';
import { TrajectoryDots } from '../../render/world/TrajectoryDots';

export type AimPreview = ReturnType<GameplayRuntime['aimPreview']>;
/** The preview of a shot that would really launch (not "too weak" or "no ink"). */
export type LaunchPreview = Extract<NonNullable<AimPreview>['outcome'], { kind: 'launch' }>;

/**
 * Slingshot feedback: the world-space trajectory dots (greybox and art look, `aim` slot) and the
 * screen-space pull indicator (plan 03, O2).
 */
export class AimView {
  /** Greybox trajectory dots (world space). */
  public readonly trajectory = new TrajectoryDots();
  /** Art trajectory (world space). */
  public readonly trajectoryArt: TrajectoryArt;
  /** Pull line, power gauge and rings (screen space). */
  public readonly pullIndicator = new Graphics();

  constructor(
    textures: TextureFactory,
    private readonly runtime: GameplayRuntime,
    private readonly input: InputManager,
  ) {
    this.trajectoryArt = new TrajectoryArt(textures, C.TRAJECTORY_DOTS);
  }

  /** Registers the two looks in the `aim` slot. */
  public register(views: ViewSlots): void {
    views.register('aim', 'greybox', this.trajectory);
    views.register('aim', 'art', this.trajectoryArt);
  }

  /** Per frame: shows the dots and the pull indicator; returns the shot being aimed, if any. */
  public update(views: ViewSlots, viewWidth: number, dt: number, reduced: boolean): { preview: AimPreview; launch: LaunchPreview | null } {
    const player = this.runtime.player;
    const preview = this.runtime.aimPreview();
    const launch = preview && preview.outcome.kind === 'launch' ? preview.outcome : null;
    if (launch) {
      const dots = this.runtime.physics.predict(
        player.body.position,
        launch.velocity,
        player.body.radius,
        C.TRAJECTORY_TIME_S,
        C.TRAJECTORY_DOTS,
        player.body.speedMultiplier,
      );
      const color = launch.weakened ? UI_PALETTE.inkLow : UI_PALETTE.accent;
      if (views.shown('aim') === 'art') this.trajectoryArt.show(dots, color, dt, reduced);
      else this.trajectory.show(dots, color);
    } else {
      this.trajectory.hide();
      this.trajectoryArt.hide();
    }
    this.drawPullIndicator(preview, viewWidth);
    return { preview, launch };
  }

  /**
   * Slingshot feedback in screen space (plan 03, O2): the pull line from the touch point, the
   * minimum-pull ring and a power gauge, an arc around the touch point that fills with the pull
   * (cyan, pink near full power, amber when weakened by low ink, red when the shot is not possible).
   */
  private drawPullIndicator(preview: AimPreview, viewWidth: number): void {
    const g = this.pullIndicator.clear();
    const sling = this.input.slingshot;
    if (!sling.isDragging || this.runtime.controlsLocked) return;

    const { dragStart, dragCurrent } = sling;
    const maxDrag = maxDragPx(viewWidth);
    g.circle(dragStart.x, dragStart.y, C.MIN_DRAG_PX).stroke({ width: 1.5, color: UI_PALETTE.text, alpha: 0.35 });
    g.circle(dragStart.x, dragStart.y, maxDrag).stroke({ width: 1, color: UI_PALETTE.text, alpha: 0.08 });

    let color: number = UI_PALETTE.textMuted;
    let power = 0;
    if (preview) {
      if (preview.outcome.kind === 'launch') {
        power = preview.outcome.power;
        color = preview.outcome.weakened ? UI_PALETTE.inkLow : power > 0.85 ? UI_PALETTE.hpGlow : UI_PALETTE.accent;
      } else {
        color = UI_PALETTE.danger;
      }
    }
    g.moveTo(dragStart.x, dragStart.y)
      .lineTo(dragCurrent.x, dragCurrent.y)
      .stroke({ width: 3 + power * 3, color, alpha: 0.75, cap: 'round' });
    g.circle(dragCurrent.x, dragCurrent.y, 7 + power * 6).fill({ color, alpha: 0.8 });

    // Power gauge: a track with quarter ticks and an arc that fills clockwise from the top.
    const r = C.MIN_DRAG_PX + 10;
    const top = -Math.PI / 2;
    g.circle(dragStart.x, dragStart.y, r).stroke({ width: 5, color: UI_PALETTE.panel, alpha: 0.55 });
    for (let q = 0; q < 4; q++) {
      const a = top + (q * Math.PI) / 2;
      g.moveTo(dragStart.x + Math.cos(a) * (r - 4), dragStart.y + Math.sin(a) * (r - 4))
        .lineTo(dragStart.x + Math.cos(a) * (r + 4), dragStart.y + Math.sin(a) * (r + 4))
        .stroke({ width: 1.5, color: UI_PALETTE.text, alpha: 0.3 });
    }
    if (power > 0.01) {
      g.moveTo(dragStart.x + Math.cos(top) * r, dragStart.y + Math.sin(top) * r)
        .arc(dragStart.x, dragStart.y, r, top, top + power * Math.PI * 2)
        .stroke({ width: 4, color, alpha: 0.95, cap: 'round' });
    }
  }
}
