import { computePull } from '../physics/slingshot';
import type { Vec2 } from '../physics/types';

export interface SlingshotState {
  isDragging: boolean;
  dragStart: Vec2;
  dragCurrent: Vec2;
  /** Pointer that owns the current drag (multi-touch: other fingers are ignored). */
  pointerId: number;
}

/**
 * Touch-anywhere slingshot input (§5.1). Scenes forward pointer events in screen pixels.
 */
export class InputManager {
  public readonly slingshot: SlingshotState = {
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    dragCurrent: { x: 0, y: 0 },
    pointerId: -1,
  };

  public beginDrag(x: number, y: number, pointerId = 0): void {
    if (this.slingshot.isDragging) return;
    this.slingshot.isDragging = true;
    this.slingshot.pointerId = pointerId;
    this.slingshot.dragStart = { x, y };
    this.slingshot.dragCurrent = { x, y };
  }

  public updateDrag(x: number, y: number, pointerId = 0): void {
    if (!this.slingshot.isDragging || pointerId !== this.slingshot.pointerId) return;
    this.slingshot.dragCurrent = { x, y };
  }

  /** Current pull vector in screen pixels (null when idle). */
  public getPull(): Vec2 | null {
    if (!this.slingshot.isDragging) return null;
    return computePull(this.slingshot.dragStart, this.slingshot.dragCurrent);
  }

  /** Ends the drag and returns the final pull, or null when this pointer was not dragging. */
  public endDrag(pointerId = 0): Vec2 | null {
    if (!this.slingshot.isDragging || pointerId !== this.slingshot.pointerId) return null;
    const pull = this.getPull();
    this.cancelDrag();
    return pull;
  }

  public cancelDrag(): void {
    this.slingshot.isDragging = false;
    this.slingshot.pointerId = -1;
  }
}
