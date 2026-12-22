import type { Engine } from '../../engine/Engine';
import { t } from '../../i18n';
import { UI_PALETTE } from '../../art/palette';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { LevelDef } from '../../game/level/LevelDef';
import type { ViewSlots } from '../../render/looks/viewSlots';
import { DEBUG_TOOLS } from '../../devtools/flags';
import type { DebugOverlay } from '../../devtools/DebugOverlay';
import type { GameplayChrome } from './GameplayChrome';

export interface KeyDeps {
  engine: Engine;
  runtime: GameplayRuntime;
  level: LevelDef;
  chrome: GameplayChrome;
  debug: DebugOverlay;
  views: ViewSlots;
  inputEnabled(): boolean;
  teleport(index: number): void;
  /** A level's own keys; true = handled. */
  handleExtraKey(key: string): boolean;
  refreshTexts(): void;
  toggleSlow(): void;
  showMessage(text: string, color: number, seconds: number): void;
  openPause(): void;
  closePause(): void;
}

/** Keyboard shortcuts of the scene: Escape pauses; debug builds add the test keys, section jumps and the graphics switch. */
export class GameplayKeys {
  constructor(private readonly d: KeyDeps) {}

  public handleKeyDown = (e: KeyboardEvent): void => {
    if (this.d.chrome.tip.isOpen) {
      this.d.chrome.tip.dismiss();
      return;
    }
    const key = e.key.toLowerCase();
    if (!this.d.inputEnabled() && key !== 'v') return;
    if (key === 'escape') {
      if (this.d.chrome.pausePanel.isOpen) this.d.closePause();
      else this.d.openPause();
      return;
    }
    // Everything else is for testing: the published game must not hand out god mode.
    if (!DEBUG_TOOLS) return;
    const runtime = this.d.runtime;
    const player = runtime.player;
    if (key.length === 1 && key >= '0' && key <= '9') {
      const index = key === '0' ? 9 : Number(key) - 1;
      if (index < this.d.level.sections.length) {
        this.d.teleport(index);
        return;
      }
    }
    if (this.d.handleExtraKey(key)) {
      this.d.refreshTexts();
      return;
    }
    switch (key) {
      case 'd':
        this.d.debug.setVisible(!this.d.debug.visible);
        break;
      case 'r':
        runtime.respawn();
        break;
      case 'i':
        player.infiniteInk = !player.infiniteInk;
        break;
      case 'g':
        player.godMode = !player.godMode;
        break;
      case 't':
        this.d.toggleSlow();
        break;
      case 'p':
        runtime.paused = !runtime.paused;
        break;
      case '.':
        runtime.stepOnce = true;
        break;
      case 'v':
        this.d.showMessage(t(this.d.views.toggle() === 'art' ? 'view_mode_art' : 'view_mode_greybox'), UI_PALETTE.textSoft, 0.8);
        break;
      default:
        return;
    }
    this.d.refreshTexts();
  };
}
