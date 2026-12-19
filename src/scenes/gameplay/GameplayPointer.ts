import type { Container, FederatedPointerEvent } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { Vec2 } from '../../physics/types';

/** The eyes follow the last touch / pointer this long after it moved (idle, not aiming). */
const POINTER_LOOK_S = 1.6;

export interface PointerDeps {
  engine: Engine;
  runtime: GameplayRuntime;
  /** Whether the player's taps reach the game (false under the start menu). */
  inputEnabled(): boolean;
  /** A press on empty screen space, before the slingshot drag starts. */
  onScreenPointerDown(): void;
  /** Turns a screen-space pull into the world's frame (the camera may turn the world). */
  toWorldPull(pull: Vec2): Vec2;
}

/**
 * Pointer input of a gameplay scene: the slingshot drag on empty screen space (buttons bubble
 * their presses up and are ignored) and the last pointer position the idle hero glances at.
 */
export class GameplayPointer {
  private readonly look = { x: 0, y: 0 };
  private lookAge = Infinity;
  private target: Container | null = null;

  constructor(private readonly d: PointerDeps) {}

  public attach(target: Container): void {
    this.target = target;
    target.on('pointerdown', this.down, this);
    target.on('globalpointermove', this.move, this);
    target.on('pointerup', this.up, this);
    target.on('pointerupoutside', this.up, this);
    target.on('pointercancel', this.cancel, this);
  }

  public detach(): void {
    const target = this.target;
    if (!target) return;
    target.off('pointerdown', this.down, this);
    target.off('globalpointermove', this.move, this);
    target.off('pointerup', this.up, this);
    target.off('pointerupoutside', this.up, this);
    target.off('pointercancel', this.cancel, this);
    this.target = null;
  }

  /** Ages the last pointer position; returns it (global) while it is fresh, else null. */
  public lookTarget(dt: number): Vec2 | null {
    this.lookAge += dt;
    return this.lookAge < POINTER_LOOK_S ? this.look : null;
  }

  private down(e: FederatedPointerEvent): void {
    if (e.target !== this.target || !this.d.inputEnabled()) return;
    this.d.onScreenPointerDown();
    this.d.engine.input.beginDrag(e.global.x, e.global.y, e.pointerId);
    this.d.engine.audio.playSfx('slingshot_pull');
  }

  private move(e: FederatedPointerEvent): void {
    this.d.engine.input.updateDrag(e.global.x, e.global.y, e.pointerId);
    this.look.x = e.global.x;
    this.look.y = e.global.y;
    this.lookAge = 0;
  }

  private up(e: FederatedPointerEvent): void {
    const pull = this.d.engine.input.endDrag(e.pointerId);
    if (pull) this.d.runtime.queueRelease(this.d.toWorldPull(pull));
  }

  private cancel(): void {
    this.d.engine.input.cancelDrag();
  }
}
