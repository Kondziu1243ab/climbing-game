import { Application } from 'pixi.js';
import { AudioManager } from '../audio/AudioManager';
import { PerfMonitor } from '../debug/PerfMonitor';
import { LevelManager } from '../levels/LevelManager';
import { PHYSICS_CONSTANTS } from '../physics/constants';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { Camera } from './Camera';
import {
  DIFFICULTY_PRESETS,
  loadSavedDifficulty,
  saveDifficulty,
  type DifficultyConfig,
  type DifficultyId,
} from './difficulty';
import { InputManager } from './InputManager';
import type { Scene } from './Scene';
import { TimeController } from './TimeController';

/**
 * Core game engine wrapping PixiJS v8 Application, fixed-timestep loop,
 * scene lifecycle, physics world, camera, input, and audio.
 */
export class Engine {
  public readonly app = new Application();
  public readonly physics = new PhysicsWorld();
  public readonly audio = new AudioManager();
  public readonly camera = new Camera();
  public readonly input = new InputManager();
  public readonly levels = new LevelManager();
  public readonly time = new TimeController();

  /** Frame times and object counts (plan 03, H1); created in `init`. */
  public perf!: PerfMonitor;

  private difficulty: DifficultyId = loadSavedDifficulty();
  private currentScene: Scene | null = null;
  private accumulator = 0;

  public getDifficulty(): DifficultyId {
    return this.difficulty;
  }

  public getDifficultyConfig(): DifficultyConfig {
    return DIFFICULTY_PRESETS[this.difficulty];
  }

  public setDifficulty(difficulty: DifficultyId): void {
    this.difficulty = difficulty;
    saveDifficulty(difficulty);
  }

  public async init(mountElement: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: mountElement,
      background: '#030a14',
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    });

    mountElement.appendChild(this.app.canvas);
    this.perf = new PerfMonitor(this.app);

    this.app.renderer.on('resize', (width: number, height: number) => {
      this.currentScene?.onResize(width, height);
    });

    this.app.ticker.add((ticker) => {
      const frameDt = Math.min(ticker.deltaMS / 1000, PHYSICS_CONSTANTS.MAX_FRAME_DT);
      this.accumulator += frameDt;

      while (this.accumulator >= PHYSICS_CONSTANTS.FIXED_DT) {
        this.currentScene?.onFixedUpdate(PHYSICS_CONSTANTS.FIXED_DT);
        this.accumulator -= PHYSICS_CONSTANTS.FIXED_DT;
      }

      this.currentScene?.onUpdate(frameDt);
    });
  }

  public setScene(scene: Scene): void {
    if (this.currentScene) {
      this.currentScene.onExit();
      this.app.stage.removeChild(this.currentScene.container);
      this.currentScene.destroy();
    }

    this.currentScene = scene;
    this.app.stage.addChild(scene.container);
    // The performance overlay stays above every scene.
    this.app.stage.addChild(this.perf.overlay);
    scene.onEnter({
      width: this.app.screen.width,
      height: this.app.screen.height,
    });
  }
}
