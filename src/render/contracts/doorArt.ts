import type { Container } from 'pixi.js';

/**
 * Art look of one door (plan 03, L7): it takes the door over from the greybox in art mode.
 * The scene forwards the script's open/close and restarts to it.
 */
export interface DoorArt {
  /** Id of the door it draws. */
  readonly doorId: string;
  /** Everything it draws (shown in art mode only). */
  readonly view: Container;
  setOpen(open: boolean, instant: boolean): void;
  reset(): void;
  destroy(): void;
}
