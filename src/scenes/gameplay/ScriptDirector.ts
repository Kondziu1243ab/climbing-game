import type { Engine } from '../../engine/Engine';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { Vec2 } from '../../physics/types';
import type { PlayerView } from '../../render/hero/PlayerView';
import type { DoorsView } from '../../render/world/DoorsView';
import type { ArtHost } from './ArtHost';
import type { GameplayCamera } from './GameplayCamera';
import type { GameplayChrome } from './GameplayChrome';
import type { ScriptEffects } from './ScriptEffects';

/** What the director needs from the scene. */
export interface ScriptDirectorDeps {
  engine: Engine;
  runtime: GameplayRuntime;
  playerView: PlayerView;
  doorsView: DoorsView;
  art: ArtHost;
  chrome: GameplayChrome;
  camera: GameplayCamera;
  effects: ScriptEffects;
  setBlackout(active: boolean, instant: boolean): void;
  beatLookTarget(): Vec2 | null;
  shake(amount: number): void;
  /** Starts the level's own outro; false = it has none (the shared fade is used). */
  playOutro(duration: number): boolean;
  /** The level's own reaction to a script action / a script reset. */
  onScriptAction(action: ScriptAction, instant: boolean): void;
  onScriptReset(): void;
}

/** Applies the script actions every level shares (doors, blackout, beat, camera, fade...). */
export class ScriptDirector {
  constructor(private readonly d: ScriptDirectorDeps) {}

  /** Effects every level shares; the rest goes to `onScriptAction`. */
  public handleAction(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'door':
        this.d.doorsView.setOpen(action.id, action.open, instant);
        this.d.art.setDoorOpen(action.id, action.open, instant);
        break;
      case 'blackout':
        this.d.setBlackout(action.on, instant);
        break;
      case 'beat':
        // Time is already slowed by `TimeController.beat`; the hero calms its tentacles and
        // glances toward the scientists' window (design §3.4).
        if (!instant) {
          const target = this.d.beatLookTarget();
          this.d.playerView.playBeat(action.duration, target, this.d.runtime.player.body.position);
          this.d.effects.bulletTime(action.duration);
          this.d.camera.leanBeat(action.duration, target, action.push ?? false);
        }
        break;
      case 'launchPlayer':
        if (!instant) this.d.playerView.playFinale();
        break;
      case 'whiteOut':
        if (!instant) this.d.playerView.playDazzle();
        break;
      case 'shake':
        this.d.shake(action.amount);
        break;
      case 'flicker':
        this.d.effects.flickerLights();
        break;
      case 'bubbles':
        this.d.effects.burstBubbles(action.pos.x, action.pos.y);
        break;
      case 'cameraPan':
        if (!instant) this.d.camera.pan(action.target, action.duration, action.hold);
        break;
      case 'zoom':
        this.d.camera.zoomTo(action.to, action.duration, instant);
        break;
      case 'fade':
        this.d.effects.fadeOut(action.duration, action.color);
        break;
      case 'outro':
        if (!instant && !this.d.playOutro(action.duration)) this.d.effects.fadeOutroFallback(action.duration);
        break;
      case 'controls':
        if (action.locked) this.d.engine.input.cancelDrag();
        break;
      case 'sfx':
        this.d.engine.audio.playSfx(action.sound);
        break;
      default:
        break;
    }
    this.d.onScriptAction(action, instant);
  }

  public handleReset(): void {
    this.d.doorsView.reset();
    this.d.art.resetDoors();
    this.d.chrome.dismissTipForRestart();
    this.d.setBlackout(false, true);
    this.d.camera.resetScripted();
    this.d.effects.reset();
    this.d.onScriptReset();
  }
}
