import gsap from 'gsap';
import { killTweens } from '../../anim/killTweens';
import type { Container } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';
import type { Engine } from '../../engine/Engine';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { LevelDef } from '../../game/level/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Vec2 } from '../../physics/types';
import { ALL_WORLD, visibleBand, type WorldBand } from '../../render/looks/worldBand';
import type { LaunchPreview } from './AimView';

/** Extra world pixels shown on each side so the side walls are visible. */
const SIDE_MARGIN = 16;
/** World height that always fits on screen (smaller screens zoom out). */
const MIN_VISIBLE_WORLD_H = 760;
/** During the chase the screen bottom never shows more than this below the cut-off line. */
const CHASE_CAMERA_MARGIN = 80;
/** Turned view: the camera starts rising once the hero is this close (world px) to the top of the water. */
const RIVER_TOP_MARGIN = 150;
/**
 * During the chase the player sits higher on screen (playtest: "I never saw the bulkheads"):
 * more of the shaft below is shown, so the closing doors and their glow stay in view.
 */
const CHASE_PLAYER_SCREEN_Y = 0.48;
/** How fast the framing moves to / from the chase layout (1/s). */
const CHASE_FRAME_RATE = 1.6;

/** Start menu close-up (O8), in screen px. */
export interface MenuFrame {
  x: number;
  /** Where the top of the start floor (world Y 0) sits on screen. */
  floorY: number;
  scale: number;
}

/** Scale that fits the 450 px channel (plus side margins) into a frame of this size. */
function fitScale(width: number, height: number): number {
  return Math.min(width / (C.WORLD_WIDTH + SIDE_MARGIN * 2), height / MIN_VISIBLE_WORLD_H);
}

/**
 * The gameplay camera: fits the 450 px channel to the screen, follows the hero (look-ahead while
 * aiming, chase framing, shake) and layers the scripted zoom, a beat's lean and the start-menu
 * close-up on top. It places the scene's `world` container and tells the views which world band
 * is on screen.
 */
export class GameplayCamera {
  /** Camera zoom on top of the fit-to-screen scale (finale zoom-out). */
  public readonly zoomState = { zoom: 1 };
  /** Frame lean of a beat toward the scene's window (world px) and its push-in (L9). */
  public readonly beatCam = { x: 0, y: 0, zoom: 1 };
  /**
   * Start-menu framing (plan 03, O8): at 1 the camera frames the level floor close up under the
   * start menu; tweening it to 0 glides into the normal gameplay camera.
   */
  public readonly menuCam = { on: 0 };
  /** Where the menu wants the scene: screen point of the floor under the hero and the world scale. */
  public menuFrame: MenuFrame = { x: 0, floorY: 0, scale: 1 };
  /** World Y range on screen (plus a margin) in the current frame: views skip work outside it. */
  public band: WorldBand = ALL_WORLD;
  public viewWidth = 1;
  public viewHeight = 1;
  public worldScale = 1;
  /** 0 = normal framing, 1 = chase framing (player higher on screen). */
  public chaseFrame = 0;
  /**
   * Level 2's river (plan 10): 0 = upright, 1 = the world turned +90° on a landscape screen, so a
   * stretch where gravity pulls toward +X plays as a side view (progress to the right, gravity
   * down). The camera then frames a virtual portrait screen laid on its side.
   */
  public readonly turn = { u: 0 };
  /** A slant of the picture (radians, Level 3): only the picture; the aim undoes it like the turn. */
  public readonly tilt = { a: 0 };
  private turnTarget = 0;
  /** Turned view: how far the camera has risen (world −X) above the normal framing, ≤ 0. */
  private followX = 0;
  /** The virtual (portrait) screen the world is framed in, while turned. */
  private frameW = 1;

  constructor(
    private readonly engine: Engine,
    private readonly level: LevelDef,
    private readonly runtime: GameplayRuntime,
    private readonly world: Container,
    private readonly clock: AnimClock,
  ) {}

  public layout(width: number, height: number): void {
    this.viewWidth = width;
    this.viewHeight = height;
    this.frameW = width;
    this.worldScale = fitScale(width, height);
    this.world.scale.set(this.worldScale * this.zoomState.zoom);
  }

  /** Turns the world on its side (`on`) or back; `instant` on restarts. */
  public setTurn(on: boolean, instant: boolean, duration = 1.2): void {
    const target = on ? 1 : 0;
    if (target === this.turnTarget && !instant) return;
    this.turnTarget = target;
    gsap.killTweensOf(this.turn);
    if (instant || prefersReducedMotion()) this.turn.u = target;
    else this.clock.to(this.turn, { u: target, duration, ease: 'power2.inOut' });
  }

  /** Screen vector → world direction (undoes the turn): the slingshot pull while turned. */
  public screenToWorldDir(v: Vec2): Vec2 {
    const a = -this.world.rotation;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    return { x: v.x * c - v.y * sn, y: v.x * sn + v.y * c };
  }

  /** World scale on screen now: fit, script zoom, beat zoom and the start-menu close-up. */
  public viewScale(): number {
    const play = this.worldScale * this.zoomState.zoom * this.beatCam.zoom;
    return play + (this.menuFrame.scale - play) * this.menuCam.on;
  }

  /** Width of the screen margin beside the 450 px channel, in world px (side frames, J3). */
  public get sideMarginWorld(): number {
    const scale = this.viewScale();
    // A beat's lean shifts the channel sideways: the wider side decides.
    return Math.max(0, (this.frameW / scale - C.WORLD_WIDTH) / 2 + Math.abs(this.beatCam.x) + Math.abs(this.menuShift()) / scale);
  }

  /** How far the menu moves the shaft off the middle of the screen (px). */
  private menuShift(): number {
    return this.menuCam.on > 0 ? (this.menuFrame.x - this.viewWidth / 2) * this.menuCam.on : 0;
  }

  /** After a respawn: the chase framing matches whether the chase is running. */
  public syncChaseFrame(): void {
    this.chaseFrame = this.runtime.chase?.running ? 1 : 0;
    this.tilt.a = 0;
  }

  /** A restart replays the script: zoom and lean go back to normal. */
  public resetScripted(): void {
    killTweens([this.zoomState, this.beatCam, this.tilt]);
    this.tilt.a = 0;
    Object.assign(this.beatCam, { x: 0, y: 0, zoom: 1 });
    this.zoomState.zoom = 1;
  }

  /** The picture jolts to a slant and slowly rights itself; not with reduced motion. */
  public jolt(angle: number, duration: number): void {
    if (prefersReducedMotion()) return;
    gsap.killTweensOf(this.tilt);
    this.clock.sequence().to(this.tilt, { a: angle, duration: 0.09, ease: 'power2.out' }).to(this.tilt, { a: 0, duration, ease: 'elastic.out(1, 0.6)' });
  }

  /** Scripted zoom (finale zoom-out, hall); instant on restarts. */
  public zoomTo(to: number, duration: number, instant: boolean): void {
    gsap.killTweensOf(this.zoomState);
    if (instant) this.zoomState.zoom = to;
    else this.clock.to(this.zoomState, { zoom: to, duration, ease: 'sine.inOut' });
  }

  /**
   * L9 (§7, question 3, mixed form): every beat leans the frame a little toward the scene's window;
   * scenes with scientists (`push`) also push the camera in. Nothing with reduced motion.
   */
  public leanBeat(duration: number, target: Vec2 | null, push: boolean): void {
    gsap.killTweensOf(this.beatCam);
    if (prefersReducedMotion() || (!target && !push)) return;
    const player = this.runtime.player.body.position;
    const lean = push ? 0.4 : 0.25;
    const max = push ? 70 : 40;
    const clamp = (v: number) => Math.max(-max, Math.min(max, v));
    const to = {
      x: target ? clamp((target.x - player.x) * lean) : 0,
      y: target ? clamp((target.y - player.y) * lean) : 0,
      zoom: push ? 1.14 : 1,
    };
    const tl = this.clock.sequence();
    tl.to(this.beatCam, { ...to, duration: Math.min(0.45, duration * 0.4), ease: 'power2.out' }).to(
      this.beatCam,
      { x: 0, y: 0, zoom: 1, duration: 0.6, ease: 'sine.inOut' },
      Math.max(duration, 0.5),
    );
  }

  /**
   * A cutscene look (Level 2, plan 09): the frame glides toward `target`, holds there for `hold`
   * seconds and glides back to the hero. With reduced motion it only goes half way.
   */
  public pan(target: Vec2, duration: number, hold: number): void {
    gsap.killTweensOf(this.beatCam);
    const player = this.runtime.player.body.position;
    const k = prefersReducedMotion() ? 0.5 : 1;
    const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v * k));
    const to = { x: clamp(target.x - player.x, 180), y: clamp(target.y - player.y, 360), zoom: 1 };
    const tl = this.clock.sequence();
    tl.to(this.beatCam, { ...to, duration, ease: 'power2.inOut' }).to(this.beatCam, { x: 0, y: 0, zoom: 1, duration: duration * 0.8, ease: 'sine.inOut' }, duration + hold);
  }

  /** Per frame: follows the hero and places the world container; updates `band`. */
  public update(dt: number, launch: LaunchPreview | null): void {
    const player = this.runtime.player;
    const camera = this.engine.camera;
    // The frame: the real screen, or (turned) the same screen laid on its side.
    const u = this.turn.u;
    const W = this.viewWidth;
    const H = this.viewHeight;
    const fw = W + (H - W) * u;
    const fh = H + (W - H) * u;
    this.frameW = fw;
    this.worldScale = fitScale(fw, fh);
    // Camera: player at ~70% of the screen, look-ahead while aiming upward.
    let lookAhead = 0;
    if (launch && launch.direction.y < 0) {
      lookAhead = -C.AIM_LOOK_AHEAD_PX * launch.power * -launch.direction.y;
    }
    const scale = this.viewScale();
    this.world.scale.set(scale);
    const chase = this.runtime.chase;
    const chaseOn = !!chase && chase.state === 'running';
    // The moray hunting from below asks for the same framing, without a cut-off line.
    const hunted = chaseOn || !!this.runtime.reef?.chases.some((c) => c.running);
    this.chaseFrame += ((hunted ? 1 : 0) - this.chaseFrame) * Math.min(1, CHASE_FRAME_RATE * dt * (hunted ? 1 : 0.6));
    const anchorY = C.CAMERA_PLAYER_SCREEN_Y + (CHASE_PLAYER_SCREEN_Y - C.CAMERA_PLAYER_SCREEN_Y) * this.chaseFrame;
    const belowPlayer = ((1 - anchorY) * fh) / this.worldScale;
    camera.maxY = this.level.floorY - belowPlayer;
    if (chase && chaseOn) {
      // The camera never shows the area below the cut-off line: the closing doors push it up.
      camera.maxY = Math.min(camera.maxY, chase.lineY + CHASE_CAMERA_MARGIN - belowPlayer);
    }
    camera.follow(player.body.position.y, dt, lookAhead);
    // The river has no ceiling: turned, the camera also rises (world −X, up the screen) once the
    // hero gets near the top, with a look-ahead while aiming up.
    let targetX = 0;
    if (u > 0.01) {
      const lookX = launch && launch.direction.x < 0 ? C.AIM_LOOK_AHEAD_PX * launch.power * launch.direction.x : 0;
      targetX = Math.min(0, player.body.position.x - RIVER_TOP_MARGIN + lookX);
    }
    this.followX += (targetX - this.followX) * Math.min(1, 6 * dt);
    const shake = camera.updateShake(dt);
    // A beat leans the frame toward the window: the view centre moves by `beatCam` (world px).
    let viewY = camera.y + this.beatCam.y;
    const menu = this.menuCam.on;
    if (menu > 0) {
      // Under the start menu the floor sits where the menu leaves room for it.
      const menuY = -(this.menuFrame.floorY - anchorY * fh) / scale;
      viewY += (menuY - viewY) * menu;
    }
    const px = (fw - C.WORLD_WIDTH * scale) / 2 - this.beatCam.x * scale - this.followX * u * scale + shake.offsetX + this.menuShift();
    const py = fh * anchorY - viewY * scale + shake.offsetY;
    // Turned: the frame's middle sits on the screen's middle, rotated by up to +90°.
    const angle = (u * Math.PI) / 2 + this.tilt.a;
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    const dx = px - fw / 2;
    const dy = py - fh / 2;
    this.world.rotation = angle;
    this.world.position.set(W / 2 + dx * c - dy * sn, H / 2 + dx * sn + dy * c);
    this.band = visibleBand(viewY, fh, scale, anchorY);
  }
}
