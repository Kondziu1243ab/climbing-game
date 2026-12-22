import { Application } from 'pixi.js';
import { AUTO_SCENE_REST_S, AutoQuality, loadSavedQuality, qualitySettings, saveQuality, type QualityId, type QualitySettings } from '../art/quality';
import { TextureFactory } from '../art/TextureFactory';
import { FrameGate } from './FrameGate';
import { AudioManager } from '../audio/AudioManager';
import { PerfMonitor } from '../devtools/PerfMonitor';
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
import { loadSavedViewMode, saveViewMode, type ViewMode } from './viewMode';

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
  public readonly time = new TimeController();

  /** Frame times and object counts (plan 03, H1); created in `init`. */
  public perf!: PerfMonitor;
  /** Baked procedural art shared by every scene (plan 03, H2); created in `init`. */
  public textures!: TextureFactory;

  private quality: QualityId = loadSavedQuality();
  private readonly autoQuality = new AutoQuality();
  private qualityTimer = 0;

  private difficulty: DifficultyId = loadSavedDifficulty();
  private viewMode: ViewMode = loadSavedViewMode();
  private currentScene: Scene | null = null;
  private accumulator = 0;
  /** 60 fps cap on high-refresh screens (the ticker runs only on accepted refreshes). */
  private readonly frameGate = new FrameGate();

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

  /** Graphic mode new gameplay scenes start in (Basic = greybox, Docelowa = art). */
  public getViewMode(): ViewMode {
    return this.viewMode;
  }

  public setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
    saveViewMode(mode);
  }

  public getQuality(): QualityId {
    return this.quality;
  }

  /** Current graphics settings (for `auto`: its current step). */
  public getQualitySettings(): QualitySettings {
    return qualitySettings(this.quality, this.autoQuality);
  }

  public setQuality(quality: QualityId): void {
    this.quality = quality;
    saveQuality(quality);
    this.autoQuality.reset();
    this.applyQuality();
  }

  /** Renderer resolution from the screen's DPR and the quality limit. */
  private applyQuality(): void {
    const resolution = Math.min(window.devicePixelRatio || 1, this.getQualitySettings().maxResolution);
    const renderer = this.app.renderer;
    // `resize` (unlike setting `resolution`) emits the renderer's resize event, so scenes re-layout.
    if (renderer.resolution !== resolution) renderer.resize(this.app.screen.width, this.app.screen.height, resolution);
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
    this.audio.installUnlock();
    // Our own rAF loop drives the ticker through the frame gate (60 fps on 120 Hz screens).
    // Pixi's `maxFPS` would give ~40 fps there (it truncates the elapsed time to whole ms).
    this.app.ticker.stop();
    const loop = (now: number) => {
      requestAnimationFrame(loop);
      if (this.frameGate.accept(now)) this.app.ticker.update(now);
    };
    requestAnimationFrame(loop);
    this.perf = new PerfMonitor(this.app);
    this.perf.info = () => `quality ${this.quality}${this.quality === 'auto' ? ` #${this.autoQuality.level}` : ''}`;
    this.textures = new TextureFactory(this.app.renderer);
    this.applyQuality();

    this.app.renderer.on('resize', (width: number, height: number) => {
      this.currentScene?.onResize(width, height);
    });

    this.app.ticker.add((ticker) => {
      // Auto quality judges the recent frame times once a second. First in the frame: a new
      // resolution re-lays the scene out, and the update below must run before it is drawn.
      this.qualityTimer += ticker.deltaMS / 1000;
      if (this.qualityTimer >= 1) {
        if (this.quality === 'auto' && this.autoQuality.update(this.qualityTimer, this.perf.frameSummary().frameP95)) {
          this.applyQuality();
        }
        this.qualityTimer = 0;
      }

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
      this.audio.stopAll();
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
    this.autoQuality.rest(AUTO_SCENE_REST_S);
    this.perf.reset();
  }

  /** The phone's "back": the scene on screen handles it; false = nothing to go back from. */
  public handleBackButton(): boolean {
    return this.currentScene?.onBackButton() ?? false;
  }
}
