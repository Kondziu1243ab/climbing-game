import { Container, Graphics } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { SCREEN_LIGHT } from '../../../art/palette';
import type { Engine } from '../../../engine/Engine';
import { vibrate } from '../../../engine/haptics';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { LightSource } from '../../../game/light/LightField';
import type { ReefEventKind } from '../../../game/reef/ReefSystems';
import type { Vec2 } from '../../../physics/types';
import type { ViewSlots } from '../../../render/looks/viewSlots';
import type { WorldBand } from '../../../render/looks/worldBand';
import { prefersReducedMotion } from '../../../anim/motion';
import { Ghost } from '../../../render/world/ghost';
import { AbyssGreyboxView } from '../../../render/world/AbyssGreyboxView';
import { MorayGreyboxView } from '../../../render/world/MorayGreyboxView';
import { ReefGreyboxView } from '../../../render/world/ReefGreyboxView';
import { TrenchGreyboxView } from '../../../render/world/TrenchGreyboxView';
import { creatureTextures } from '../art/creatureTextures';
import { lifeTextures } from '../art/lifeTextures';
import { reefSurfaceTextures } from '../art/surfaceTextures';
import { ReefDebrisView } from './ReefDebrisView';
import { ReefDoorArt } from './ReefDoorArt';
import { ReefHazardArt } from './ReefHazardArt';
import { ReefHelpersView } from './ReefHelpersView';
import { ReefWaterView } from './ReefWaterView';
import { MorayArtView } from './MorayArtView';
import { ReefBackdropView } from './ReefBackdropView';
import { ReefCreaturesView } from './ReefCreaturesView';
import { ReefCutscenes } from './ReefCutscenes';
import type { ScriptAction } from '../../../game/script/LevelScript';
import { ReefHome } from './ReefHome';
import { ReefPlacesView } from './ReefPlacesView';
import { reefBackdropTextures } from '../art/backdropTextures';
import { ReefSurfacesView } from './ReefSurfacesView';
import { DarkWater } from '../../../scenes/gameplay/DarkWater';
import type { GameplayCamera } from '../../../scenes/gameplay/GameplayCamera';
import type { WreckEventKind } from '../../../scenes/gameplay/GameplayScene';
import { ScreenFx } from '../../../scenes/gameplay/ScreenFx';

/** What the scenery needs from the scene that shows it. */
export interface ReefHost {
  engine: Engine;
  runtime: GameplayRuntime;
  clock: AnimClock;
  camera: GameplayCamera;
  shake(amount: number): void;
}

const TILT = (5 * Math.PI) / 180;
/** Radius of the probe's lamp before the moray crushes it. */
const PROBE_LIGHT_R = 170;

/**
 * Everything Level 3 shows and sounds on top of the shared greybox, for the level and its mechanics
 * polygon alike: the dark water, the moray, the reef's creatures and waters, cracking ledges, crabs,
 * the wrecked probe and the screen's flashes.
 */
export class ReefScenery {
  public readonly dark: DarkWater;
  public readonly fx: ScreenFx;
  private readonly moray: MorayGreyboxView;
  private readonly reef: ReefGreyboxView;
  private readonly rocks: TrenchGreyboxView;
  private readonly floors: AbyssGreyboxView;
  private readonly greybox = new Container();
  private readonly probe = new Graphics();
  private probeLit = false;
  private readonly chasePhase: string[] = [];
  /** The art look (plan 14): surfaces go to the scene, the rest is mounted here. */
  public readonly surfaces: ReefSurfacesView;
  private readonly backdrop: ReefBackdropView;
  private readonly creatures: ReefCreaturesView;
  private readonly morayArt: MorayArtView;
  private readonly places: ReefPlacesView;
  private readonly water: ReefWaterView;
  private readonly helpers: ReefHelpersView;
  private readonly debris: ReefDebrisView;
  private readonly scenes: ReefCutscenes;
  /** The end of the game: the crown of the reef. */
  private readonly home: ReefHome;
  /** Shrimp and lionfish: the scene shows them in the hazards' art slot. */
  public readonly hazards: ReefHazardArt;
  /** The doors' art looks, for the scene too. */
  public readonly doors: ReefDoorArt[];
  /** Art bodies that give no light: under the darkness, with a faint copy over it. */
  private readonly bodies = new Container({ label: 'reef-bodies' });
  private readonly ghost = new Ghost(this.bodies);
  private views: ViewSlots | null = null;

  constructor(
    private readonly host: ReefHost,
    private readonly probeAt: Vec2 | null = null,
  ) {
    const { engine, runtime, clock } = host;
    this.dark = new DarkWater(engine.app.renderer, runtime);
    this.fx = new ScreenFx(clock, SCREEN_LIGHT);
    this.moray = new MorayGreyboxView(runtime);
    this.reef = new ReefGreyboxView(runtime);
    this.rocks = new TrenchGreyboxView(runtime);
    this.floors = new AbyssGreyboxView(runtime);
    this.greybox.addChild(this.reef.container, this.floors.container, this.rocks.container, this.moray.container);
    if (probeAt) this.drawProbe(probeAt);
    const tex = creatureTextures(engine.textures);
    this.surfaces = new ReefSurfacesView(runtime.level, engine.textures);
    this.backdrop = new ReefBackdropView(engine.textures);
    this.creatures = new ReefCreaturesView(runtime, tex);
    this.morayArt = new MorayArtView(runtime, tex);
    this.places = new ReefPlacesView(runtime, tex, reefBackdropTextures(engine.textures));
    const life = lifeTextures(engine.textures);
    const rock = reefSurfaceTextures(engine.textures);
    this.water = new ReefWaterView(runtime, tex, life);
    this.helpers = new ReefHelpersView(runtime, tex, life, rock);
    this.debris = new ReefDebrisView(runtime, tex, life, rock);
    this.hazards = new ReefHazardArt(runtime, life);
    this.scenes = new ReefCutscenes(runtime, tex, life, probeAt);
    this.home = new ReefHome(runtime, engine.textures);
    this.doors = (runtime.level.doors ?? []).map((def) => new ReefDoorArt(def, rock, clock));
    this.bodies.addChild(this.creatures.container);
    this.surfaces.onPad = (collider) => this.creatures.bounce(collider);
  }

  /** Puts the layers into the scene. The greybox draws whatever has no art look yet. */
  public mount(layers: { back: Container; decor: Container; dark: Container; overDark: Container; screen: Container }, views: ViewSlots): void {
    this.views = views;
    // The water lies under the rock and the urchins: it must not wash them out.
    layers.back.addChild(this.backdrop.container, this.water.container, this.home.back);
    layers.decor.addChild(this.bodies);
    layers.dark.addChild(this.dark.mask);
    layers.overDark.addChild(this.dark.afterglow, this.surfaces.glints, this.ghost.container, this.places.container, this.debris.container, this.helpers.container, this.morayArt.container, this.scenes.container, this.greybox, this.home.front, this.home.greybox);
    layers.screen.addChild(this.fx.container);
    views.register('backdrop', 'art', this.backdrop.container, this.water.container);
    views.register('surfaces', 'art', this.surfaces.glints);
    views.register('creatures', 'art', this.bodies, this.ghost.container, this.places.container, this.debris.container, this.helpers.container, this.morayArt.container, this.scenes.container);
  }

  public update(dt: number, world: Container, viewWidth: number, viewHeight: number, band: WorldBand): void {
    const art = this.views?.mode === 'art';
    // With the art look on, the greybox keeps only the probe.
    for (const view of [this.moray, this.reef, this.rocks, this.floors]) view.container.visible = !art;
    this.probe.visible = !art;
    if (art) {
      const reduced = prefersReducedMotion();
      this.backdrop.update(dt, band, this.host.engine.getQualitySettings().parallaxLayers, reduced);
      this.creatures.update(dt, band, reduced);
      this.water.update(dt, band, reduced);
      this.places.update(dt, band, reduced);
      this.debris.update(dt, band);
      this.helpers.update(dt, band);
      this.scenes.update(dt);
      this.morayArt.update(dt, band);
      this.ghost.sync();
    }
    if (!art) for (const view of [this.reef, this.floors, this.rocks, this.moray]) view.update(dt, band);
    this.home.update(dt, band, art);
    this.watchCollar();
    this.fx.update(viewWidth, viewHeight);
    this.dark.update(world, viewWidth, viewHeight, band, (lights) => this.addLights(lights));
  }

  /** The probe still shines: the start cutscene is on. */
  public lightProbe(on: boolean): void {
    this.probeLit = on;
    if (on) this.scenes.dropProbe();
  }

  /** The moray's jaws close on the probe and its lamp dies. */
  public crushProbe(): void {
    this.probeLit = false;
    this.scenes.crushProbe();
    this.fx.collarPulse();
    this.host.engine.audio.playSfx('glass_break');
    this.host.engine.audio.playSfx('power_down');
    vibrate([80, 40, 80]);
  }

  public onScriptAction(action: ScriptAction, instant: boolean): void {
    this.scenes.onScriptAction(action, instant);
    if (action.type === 'homecoming' && !instant) this.home.start();
  }

  /** A restart puts the screen right. */
  public reset(): void {
    this.fx.reset();
    this.scenes.reset();
    this.home.reset();
    this.probeLit = false;
    this.chasePhase.length = 0;
  }

  public onReefEvent(kind: ReefEventKind, at: Vec2): void {
    const { engine, camera } = this.host;
    const audio = engine.audio;
    switch (kind) {
      case 'burrowEyes':
      case 'morayAim':
        audio.playSfx('clamp_warning');
        break;
      case 'burrowStrike':
      case 'morayLunge':
        audio.playSfx('clamp_close');
        break;
      case 'chaseStarted':
        audio.playSfx('siren');
        this.host.shake(6);
        break;
      case 'crackBroken':
        audio.playSfx('glass_break');
        this.fx.sunFlash(0.45, 0.35);
        camera.jolt(at.x < 225 ? TILT : -TILT, 1.5);
        this.host.shake(9);
        vibrate(70);
        break;
      case 'roofBroken':
        audio.playSfx('glass_break');
        audio.playSfx('bulkhead_slam');
        this.fx.sunFlash(0.8, 0.8);
        this.host.shake(14);
        vibrate([80, 60, 160]);
        break;
      case 'roarWarn':
        audio.playSfx('jet_telegraph');
        break;
      case 'roar':
        audio.playSfx('hall_down');
        this.host.shake(7);
        vibrate(60);
        break;
      case 'bubblesComing':
        audio.playSfx('jet_telegraph');
        this.host.shake(5);
        break;
      case 'bubblesOn':
        audio.playSfx('jet_burst');
        break;
      case 'glowing':
        audio.playSfx('glass_tap');
        break;
      case 'glowFull':
        vibrate(30);
        break;
      case 'puffed':
        audio.playSfx('lid_pop');
        break;
      case 'clamFired':
        audio.playSfx('lid_pop');
        audio.playSfx('membrane_boing');
        this.host.shake(3);
        break;
      case 'rideBoarded':
        audio.playSfx('platform_start');
        break;
    }
  }

  /** Ledges cracking and falling, a fall into the abyss. */
  public onWreckEvent(kind: WreckEventKind): void {
    const audio = this.host.engine.audio;
    if (kind === 'crumbleCracked') audio.playSfx('glass_tap');
    else if (kind === 'crumbleFell') {
      audio.playSfx('glass_bump');
      this.host.shake(2);
    } else if (kind === 'abyssFall') {
      audio.playSfx('hurt');
      this.host.shake(6);
    }
  }

  /** Call before the scene destroys the world. */
  public destroy(): void {
    this.dark.destroy();
    this.fx.destroy();
    this.probe.destroy();
    for (const view of [this.moray, this.reef, this.rocks, this.floors]) view.destroy();
    this.greybox.destroy({ children: true });
    // The surfaces view belongs to the scene's art host, which destroys it.
    this.backdrop.destroy();
    this.creatures.destroy();
    this.morayArt.destroy();
    this.places.destroy();
    this.water.destroy();
    this.helpers.destroy();
    this.debris.destroy();
    this.scenes.destroy();
    this.home.destroy();
    this.ghost.destroy();
  }

  /** The collar flashes red each time the moray draws back into its tunnel (never while it aims). */
  private watchCollar(): void {
    (this.host.runtime.reef?.chases ?? []).forEach((c, i) => {
      const { phase } = c.brain;
      if (phase === 'retreat' && this.chasePhase[i] === 'hold') this.fx.collarPulse();
      this.chasePhase[i] = phase;
    });
  }

  private addLights(lights: LightSource[]): void {
    if (this.probeLit && this.probeAt) lights.push({ x: this.probeAt.x, y: this.probeAt.y - 20, r: PROBE_LIGHT_R, a: 1 });
    const reef = this.host.runtime.reef;
    // Bright by themselves: the bubbles of the arena.
    for (const b of reef?.bubbles ?? []) {
      if (b.def.off && b.on) lights.push({ x: b.def.rect.x + b.def.rect.w / 2, y: b.def.rect.y + 120, r: 220, a: 0.45 });
    }
  }

  /** The probe of the depths, wrecked: it brought the hero here (Level 2's end). */
  private drawProbe(p: Vec2): void {
    this.probe
      .ellipse(p.x, p.y, 34, 20)
      .fill({ color: 0x475569 })
      .stroke({ width: 2, color: 0xfb923c })
      .circle(p.x - 16, p.y - 3, 8)
      .fill({ color: 0x1e293b })
      .stroke({ width: 2, color: 0x94a3b8 })
      .moveTo(p.x + 4, p.y - 16)
      .lineTo(p.x + 12, p.y - 2)
      .lineTo(p.x + 5, p.y + 6)
      .lineTo(p.x + 14, p.y + 16)
      .stroke({ width: 2, color: 0x0f172a });
    this.greybox.addChildAt(this.probe, 0);
  }
}
