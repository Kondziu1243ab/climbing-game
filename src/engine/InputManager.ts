import { computePull, type AimMode } from '../physics/slingshot';
import type { Vec2 } from '../physics/types';

export interface SlingshotState {
  isDragging: boolean;
  dragStart: Vec2;
  dragCurrent: Vec2;
  /** Pointer that owns the current drag (multi-touch: other fingers are ignored). */
  pointerId: number;
}

const AIM_MODE_STORAGE_KEY = 'ucieczka_z_glebin_aim_mode';

function loadAimMode(): AimMode {
  try {
    const raw = window.localStorage.getItem(AIM_MODE_STORAGE_KEY);
    if (raw === 'slingshot' || raw === 'direct') return raw;
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'slingshot';
}

/**
 * Touch-anywhere slingshot input (§5.1). Scenes forward pointer events in screen pixels;
 * the aim mode (slingshot vs direct pointing) is a persisted accessibility setting.
 */
export class InputManager {
  public readonly slingshot: SlingshotState = {
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    dragCurrent: { x: 0, y: 0 },
    pointerId: -1,
  };

  private aimMode: AimMode = loadAimMode();

  public getAimMode(): AimMode {
    return this.aimMode;
  }

  public setAimMode(mode: AimMode): void {
    this.aimMode = mode;
    try {
      window.localStorage.setItem(AIM_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  public toggleAimMode(): AimMode {
    this.setAimMode(this.aimMode === 'slingshot' ? 'direct' : 'slingshot');
    return this.aimMode;
  }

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

  /** Current pull vector in screen pixels according to the aim mode (null when idle). */
  public getPull(): Vec2 | null {
    if (!this.slingshot.isDragging) return null;
    return computePull(this.slingshot.dragStart, this.slingshot.dragCurrent, this.aimMode);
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
