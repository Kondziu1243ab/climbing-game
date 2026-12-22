import { Application, Rectangle, type Texture } from 'pixi.js';
import { SceneCurtain } from './SceneCurtain';
import { loadSavedQuality, QUALITY_PRESETS, saveQuality, type QualityId, type QualitySettings } from '../art/quality';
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

  private difficulty: DifficultyId = loadSavedDifficulty();
  private viewMode: ViewMode = loadSavedViewMode();
  private currentScene: Scene | null = null;
  private accumulator = 0;
  private curtain: SceneCurtain | null = null;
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

  /** Current graphics settings. */
  public getQualitySettings(): QualitySettings {
    return QUALITY_PRESETS[this.quality];
  }

  public setQuality(quality: QualityId): void {
    this.quality = quality;
    saveQuality(quality);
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
    this.perf.info = () => `quality ${this.quality}`;
    this.textures = new TextureFactory(this.app.renderer);
    this.applyQuality();

    // A resize (the phone's address bar, a rotation) clears the canvas: lay out and draw at once,
    // otherwise the screen blinks empty until the next frame.
    this.app.renderer.on('resize', (width: number, height: number) => {
      if (!this.currentScene) return;
      this.dropCurtain();
      this.currentScene.onResize(width, height);
      this.currentScene.onUpdate(0);
      this.app.render();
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
    this.dropCurtain();
    let old: Texture | null = null;
    if (this.currentScene) {
      // The picture the curtain wipes away.
      old = this.app.renderer.generateTexture({
        target: this.currentScene.container,
        frame: new Rectangle(0, 0, this.app.screen.width, this.app.screen.height),
      });
      this.audio.stopAll();
      this.currentScene.onExit();
      this.app.stage.removeChild(this.currentScene.container);
      this.currentScene.destroy();
    }

    this.currentScene = scene;
    this.app.stage.addChild(scene.container);
    if (old) {
      this.curtain = new SceneCurtain(old, this.app.screen.width, this.app.screen.height, () => this.dropCurtain());
      this.app.stage.addChild(this.curtain);
    }
    // The performance overlay stays above every scene.
    this.app.stage.addChild(this.perf.overlay);
    scene.onEnter({
      width: this.app.screen.width,
      height: this.app.screen.height,
    });
  }

  private dropCurtain(): void {
    this.curtain?.finish();
    this.curtain = null;
  }

  /** The phone's "back": the scene on screen handles it; false = nothing to go back from. */
  public handleBackButton(): boolean {
    return this.currentScene?.onBackButton() ?? false;
  }
}
