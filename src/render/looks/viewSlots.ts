/**
 * View sets (plan 03, H3): every part of the world picture (surfaces, hazards, doors, backdrop…)
 * is a slot with a greybox view and, once the art stage adds it, an art view. Key `V` switches
 * between the two looks, which keeps the greybox as a debug check of hitboxes and readability.
 *
 * A slot without an art view shows its greybox in both modes, so art can arrive slot by slot.
 * Pure logic over anything with a `visible` flag (Pixi containers in the game, plain objects in tests).
 */

import type { ViewMode } from '../../engine/viewMode';

export type { ViewMode };

export type ViewSlot = 'backdrop' | 'surfaces' | 'hazards' | 'doors' | 'chase' | 'hero' | 'lighting' | 'aim' | 'creatures' | 'secrets' | 'ghosts';

export interface Toggleable {
  visible: boolean;
}

export class ViewSlots {
  private readonly parts = new Map<ViewSlot, { greybox: Toggleable[]; art: Toggleable[] }>();
  private current: ViewMode;

  constructor(mode: ViewMode = 'art') {
    this.current = mode;
  }

  public get mode(): ViewMode {
    return this.current;
  }

  /** Adds views to a slot for one look and applies the current mode to them. */
  public register(slot: ViewSlot, mode: ViewMode, ...views: Toggleable[]): void {
    let entry = this.parts.get(slot);
    if (!entry) {
      entry = { greybox: [], art: [] };
      this.parts.set(slot, entry);
    }
    entry[mode].push(...views);
    this.apply();
  }

  public setMode(mode: ViewMode): void {
    this.current = mode;
    this.apply();
  }

  public toggle(): ViewMode {
    this.setMode(this.current === 'art' ? 'greybox' : 'art');
    return this.current;
  }

  /** Which look a slot shows now (`greybox` when it has no art yet). */
  public shown(slot: ViewSlot): ViewMode {
    const entry = this.parts.get(slot);
    return this.current === 'art' && entry && entry.art.length > 0 ? 'art' : 'greybox';
  }

  /** Whether a slot has an art view. */
  public hasArt(slot: ViewSlot): boolean {
    return (this.parts.get(slot)?.art.length ?? 0) > 0;
  }

  private apply(): void {
    for (const [slot, entry] of this.parts) {
      const look = this.shown(slot);
      for (const view of entry.greybox) view.visible = look === 'greybox';
      for (const view of entry.art) view.visible = look === 'art';
    }
  }
}
