import type { Vec2 } from '../physics/types';

export interface SlingshotState {
  isDragging: boolean;
  dragStart: Vec2;
  dragCurrent: Vec2;
}

/**
 * Handles touch-anywhere slingshot input and pointer state.
 */
export class InputManager {
  public readonly slingshot: SlingshotState = {
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    dragCurrent: { x: 0, y: 0 },
  };

  public beginDrag(x: number, y: number): void {
    this.slingshot.isDragging = true;
    this.slingshot.dragStart = { x, y };
    this.slingshot.dragCurrent = { x, y };
  }

  public updateDrag(x: number, y: number): void {
    if (!this.slingshot.isDragging) return;
    this.slingshot.dragCurrent = { x, y };
  }

  public endDrag(): Vec2 | null {
    if (!this.slingshot.isDragging) return null;
    this.slingshot.isDragging = false;
    return {
      x: this.slingshot.dragStart.x - this.slingshot.dragCurrent.x,
      y: this.slingshot.dragStart.y - this.slingshot.dragCurrent.y,
    };
  }
}
