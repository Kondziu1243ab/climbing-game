import { vibrate } from '../../engine/haptics';
import { Container } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { SceneContext } from '../../engine/Scene';
import type { FailReason } from '../../game/GameplayRuntime';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { LightSource } from '../../game/light/LightField';
import { collectLights } from '../../game/light/collectLights';
import { t, type TranslationKey } from '../../i18n';
import { prefersReducedMotion } from '../../anim/motion';
import { StageScene } from '../../scenes/gameplay/StageScene';
import { DarknessView } from '../../render/world/DarknessView';
import { TrenchGreyboxView } from '../../render/world/TrenchGreyboxView';
import { WreckGreyboxView } from '../../render/world/WreckGreyboxView';
import { AbyssGreyboxView } from '../../render/world/AbyssGreyboxView';
import { DecalsView } from '../../render/world/DecalsView';
import { FlashMemoryView } from '../../render/world/FlashMemoryView';
import { MorayCutsceneView } from '../../render/world/MorayCutsceneView';
import { HullCrackView } from './view/HullCrackView';
import { LYING_TOP, LyingWreckView } from './view/LyingWreckView';
import { TumbleView } from './view/TumbleView';
import { RiverView } from './view/RiverView';
import { UprightWreckView } from './view/UprightWreckView';
import { RotatePhonePrompt } from '../../ui/RotatePhonePrompt';
import { TrenchDoorArt } from './view/TrenchDoorArt';
import { TrenchSurfacesView } from './view/TrenchSurfacesView';
import { DECAL_ART } from './art/trenchPalette';
import { TrenchHazardArt } from './view/TrenchHazardArt';
import { CreaturesArtView } from './view/CreaturesArtView';
import { WreckArtView } from './view/WreckArtView';
import { RescueView } from './view/RescueView';
import { ZoneFxView } from './view/ZoneFxView';
import { AbyssArtView } from './view/AbyssArtView';
import { Ghost } from './view/ghost';
import { TrenchBackdropView } from './view/TrenchBackdropView';
import type { TrenchSystems } from '../../game/trench/TrenchSystems';
import type { WreckEventKind } from '../../scenes/gameplay/GameplayScene';
import type { CrumbleFloor } from '../../game/wreck/CrumbleFloor';
import type { Isopod } from '../../game/wreck/Isopod';
import type { ValveWheel } from '../../game/wreck/ValveWheel';
import type { LevelLaunch, LevelMetadata } from '../types';
import { LEVEL2 } from './data/level2Script';

/** Freeze-frame tips the script asks for, by id. */
const TIPS: Partial<Record<string, TranslationKey>> = {
  inkFlash: 'level_tip_inkFlash',
  angler: 'level_tip_angler',
  valve: 'level_tip_valve',
  isopod: 'level_tip_isopod',
  hook: 'level_tip_hook',
  skylight: 'level_tip_skylight',
  shrimp: 'level_tip_shrimp',
  sting: 'level_tip_sting',
  jelly: 'level_tip_jelly',
  shoal: 'level_tip_shoal',
  river: 'level_tip_river',
  chimney: 'level_tip_chimney',
};

/**
 * Act I — Stage 2: Ocean Trench (2000 m → 1000 m). Theme: Fear vs. Curiosity.
 *
 * Rebuilt after plans 08 and 09 (`implementation-plans/09-poziom2-otchlan-wrak-murena.md`): section 1
 * the Abyss (open black water, living platforms: giant jellyfish, sinking containers, the living
 * ladder) and section 2 the wreck of the ABYSS convoy, deck by deck — the three-way junction (the
 * lower hold's wheel opens the bulkhead door, the captain's cabin hides a secret), then the hull
 * tears and the quakes run through the crew decks up to the main deck, where the mast leans and the wreck topples
 * while the probe of the depths carries the hero away to the reef. Section 3 (the
 * moray) comes later. Darkness works in both graphics modes (key `L` toggles it).
 */
export class Level2Trench extends StageScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level2-row-oceaniczny',
    name: 'Rów Oceaniczny',
    startDepthMeters: 2000,
    endDepthMeters: 1000,
    musicTrack: 'level2_trench',
  };

  private readonly darkness: DarknessView;
  private readonly creatures: TrenchGreyboxView;
  private readonly wreck: WreckGreyboxView;
  private readonly abyss: AbyssGreyboxView;
  private readonly decals: DecalsView;
  private readonly decalsArt: DecalsView;
  private readonly flashMemory: FlashMemoryView;
  private readonly moray = new MorayCutsceneView();
  private readonly unlitThings = new Container({ label: 'unlit-things' });
  private readonly ghost = new Ghost(this.unlitThings);
  /** The hull tearing open at the start of the escape (plan 11 B). */
  private readonly crack: HullCrackView;
  /** The inside of the lying wreck and the things that fly as it rolls (plan 11 D). */
  private readonly lying: LyingWreckView;
  private readonly upright: UprightWreckView;
  /** Bed, ceiling rocks and brine of the river (plan 12 D). */
  private readonly river: RiverView;
  private readonly tumble: TumbleView;
  /** Seconds to the next groan of the lying hull. */
  private creakIn = 3;
  private readonly rotatePrompt = new RotatePhonePrompt();
  /** The art look of the backdrop (plan 10): water, silhouettes, snow and the far lights. */
  private readonly backdrop: TrenchBackdropView;
  /** The art look of the Abyss's living platforms (plan 10, Etap D). */
  private readonly abyssArt: AbyssArtView;
  /** Chimney veins, river brine and current, the far moray (plan 10, Etap E). */
  private readonly zoneFx: ZoneFxView;
  /** Lamps, hooks, valves, isopods and the log of the wreck (plan 10, Etap F). */
  private readonly wreckArt: WreckArtView;
  /** Small jellyfish, anglerfish and falling rocks (plan 10, Etap D/F). */
  private readonly creaturesArt: CreaturesArtView;
  /** The finale: the probe of the depths carries the hero up toward the reef. */
  private readonly rescue: RescueView;
  private readonly lightBuf: LightSource[] = [];
  /** Previous creature states, to play each warning sound once. */
  private rockWarn: boolean[] = [];
  private rockFall: boolean[] = [];
  private anglerState: string[] = [];

  constructor(engine: Engine, launch: LevelLaunch) {
    super(engine, launch, {
      metadata: Level2Trench.metadata,
      level: LEVEL2,
      background: [0x04121f, 0x01060d],
      next: 'level3-rafa',
      textPrefix: 'level2',
      replay: (again) => new Level2Trench(engine, again),
    });
    this.darkness = new DarknessView(engine.app.renderer);
    this.creatures = new TrenchGreyboxView(this.runtime);
    this.wreck = new WreckGreyboxView(this.runtime);
    this.abyss = new AbyssGreyboxView(this.runtime);
    this.decals = new DecalsView(LEVEL2.decals ?? []);
    this.decalsArt = new DecalsView(LEVEL2.decals ?? [], DECAL_ART);
    this.backdrop = new TrenchBackdropView(engine.textures);
    this.abyssArt = new AbyssArtView(this.runtime, engine.textures);
    this.zoneFx = new ZoneFxView(this.runtime, engine.textures);
    this.wreckArt = new WreckArtView(this.runtime, engine.textures);
    this.crack = new HullCrackView(engine.textures);
    this.lying = new LyingWreckView(engine.textures);
    this.upright = new UprightWreckView(engine.textures);
    this.river = new RiverView(engine.textures);
    this.tumble = new TumbleView(engine.textures);
    this.creaturesArt = new CreaturesArtView(this.runtime, engine.textures);
    this.rescue = new RescueView(this.runtime, engine.textures, this.worldClock, this.vfx);
    this.useHazardArt(new TrenchHazardArt(this.runtime, engine.textures));
    this.useSurfacesArt(new TrenchSurfacesView(LEVEL2, engine.textures));
    for (const door of LEVEL2.doors ?? []) this.useDoorArt(new TrenchDoorArt(door, engine.textures, this.worldClock));
    this.flashMemory = new FlashMemoryView(this.runtime);
  }

  public override onEnter(ctx: SceneContext): void {
    this.worldBack.addChild(this.backdrop.container);
    // The far lights sit over the darkness; art only (the greybox stays plain). No contour along the
    // solids (removed 2026-12-19 at the player's request: it read as a glowing blue frame).
    this.worldBack.addChild(this.lying.back, this.upright.back, this.river.back);
    this.worldOverDark.addChild(this.backdrop.lights);
    this.views.register('backdrop', 'art', this.backdrop.container, this.backdrop.lights, this.lying.back, this.upright.back, this.river.back);
    // Under the darkness: what gives no light; over it, first its faint copy, then what glows.
    this.unlitThings.addChild(this.abyssArt.body, this.wreckArt.body);
    this.worldOverDark.addChild(this.ghost.container, this.abyssArt.container, this.zoneFx.container, this.wreckArt.container, this.creaturesArt.container);
    this.views.register('creatures', 'art', this.unlitThings, this.ghost.container, this.abyssArt.container, this.zoneFx.container, this.wreckArt.container, this.creaturesArt.container);
    this.worldDecor.addChild(this.decals.container, this.decalsArt.container);
    this.views.register('surfaces', 'greybox', this.decals.container);
    this.worldDecor.addChild(this.upright.shell, this.lying.front, this.river.front, this.unlitThings);
    this.worldOverDark.addChild(this.lying.air, this.river.shine, this.tumble.container);
    this.views.register('surfaces', 'art', this.decalsArt.container, this.upright.shell, this.lying.front, this.lying.air, this.river.front, this.river.shine);
    this.worldDark.addChild(this.darkness.container);
    this.worldOverDark.addChild(this.flashMemory.container, this.abyss.container, this.wreck.container, this.creatures.container, this.moray.container, this.crack.container, this.rescue.container);
    this.ui.addChild(this.rotatePrompt);
    super.onEnter(ctx);
  }

  public override destroy(): void {
    this.wreck.destroy();
    this.abyss.destroy();
    this.decals.destroy();
    this.decalsArt.destroy();
    this.backdrop.destroy();
    this.abyssArt.destroy();
    this.zoneFx.destroy();
    this.wreckArt.destroy();
    this.creaturesArt.destroy();
    this.flashMemory.destroy();
    this.moray.destroy();
    this.crack.destroy();
    this.lying.destroy();
    this.tumble.destroy();
    this.ghost.destroy();
    this.upright.destroy();
    this.river.destroy();
    this.rescue.destroy();
    this.darkness.destroy();
    super.destroy();
  }

  protected override failTitle(reason: FailReason): TranslationKey {
    switch (reason) {
      case 'caught':
        return 'level2_fail_caught';
      case 'crushed':
        return 'level2_fail_crushed';
      case 'collapsed':
        return 'level2_fail_collapsed';
      default:
        return super.failTitle(reason);
    }
  }

  protected override onStunned(): void {
    this.engine.audio.playSfx('sensor_blind');
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'hint':
        if (!instant && this.introOnEnter() && this.firstTime('shot-hint')) this.showShotHint();
        break;
      case 'tip': {
        const text = TIPS[action.id];
        if (text && !instant) this.showScriptTip(action, text);
        break;
      }
      case 'hullCrack':
        if (instant) this.crack.show(action.from, action.to);
        else this.crack.play(action.from, action.to, action.duration);
        break;
      case 'tumble':
        if (!instant && this.views.mode === 'art') this.tumble.play(action.way, this.runtime.player.body.position, prefersReducedMotion());
        break;
      case 'moray':
        if (!instant) this.moray.play(action.look, action.at0, action.at1, action.duration);
        break;
      default:
        break;
    }
  }

  protected override onIsopodCurled(_isopod: Isopod): void {
    this.engine.audio.playSfx('clamp_close');
  }

  protected override onWreckEvent(kind: WreckEventKind, _floor?: CrumbleFloor): void {
    const audio = this.engine.audio;
    switch (kind) {
      case 'quake': {
        // The hull gives: a shake and a boom, heavier the further the wreck has come apart (plan 11:
        // the time left is felt, never shown).
        const p = this.runtime.collapse?.progress ?? 0;
        this.shake(5 + 7 * p);
        audio.playSfx('bulkhead_slam');
        audio.playSfx('hall_down');
        break;
      }
      case 'collapseGroan':
        // The hull groans: a long jolt, everything near shakes loose, the lights stutter.
        this.shake(12);
        audio.playSfx('hall_down');
        audio.playSfx('bulkhead_slam');
        vibrate([80, 60, 120]);
        break;
      case 'collapseCaveIn':
        // Time is up: the decks cave in and the light goes out.
        this.shake(16);
        audio.playSfx('hall_down');
        audio.playSfx('bulkhead_slam');
        vibrate([200, 80, 300]);
        break;
      case 'crumbleCracked':
        audio.playSfx('glass_tap');
        break;
      case 'pipeBurst':
        audio.playSfx('lock_hiss');
        audio.playSfx('jet_burst');
        this.shake(3);
        break;
      case 'crumbleFell':
        audio.playSfx('glass_bump');
        this.shake(2);
        break;
      case 'mastStrike':
      case 'mastTopple':
      case 'probeReady':
      case 'probeBoarded':
        // The script handles the shakes and sounds of the finale; the probe's view reads the runtime.
        break;
      case 'abyssFall':
        this.shake(4);
        audio.playSfx('hurt');
        this.showToast('sensor', t('level2_abyss_fall'));
        break;
      case 'repelled':
        break;
    }
  }

  protected override onSecret(_id: string): void {
    this.engine.audio.playSfx('checkpoint');
    this.showToast('checkpoint', `★ ${t('level2_secret_found')}`);
  }

  protected override onValveOpened(_valve: ValveWheel): void {
    this.engine.audio.playSfx('valve_open');
    this.shake(3);
  }

  protected override onScriptReset(): void {
    this.backdrop.reset();
    this.abyssArt.reset();
    this.zoneFx.reset();
    this.wreckArt.reset();
    this.creaturesArt.reset();
    this.moray.clear();
    this.crack.clear();
    this.tumble.clear();
    this.rescue.reset();
  }

  protected override handleExtraKey(key: string): boolean {
    const trench = this.runtime.trench;
    if (key === 'l' || key === 'L') {
      if (trench) trench.darknessOff = !trench.darknessOff;
      return true;
    }
    // 5: restart at the last checkpoint (the main deck, before the mast).
    if (key === '5') {
      this.restartAtLastCheckpoint();
      return true;
    }
    return false;
  }

  protected override layoutExtra(width: number, height: number, hudBottom: number): void {
    super.layoutExtra(width, height, hudBottom);
    this.rotatePrompt.layout(width, height);
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    const r = this.runtime;
    const trench = r.trench;
    const band = this.band;
    const reduced = prefersReducedMotion();
    // The greybox views leave out what the art look draws.
    const creaturesArt = this.views.shown('creatures') === 'art';
    this.creatures.skip = creaturesArt;
    this.creatures.update(dt, band);
    this.wreck.skipParts = creaturesArt;
    this.wreck.update(dt, band);
    this.abyss.artShown = creaturesArt;
    this.abyss.update(dt, band);
    if (creaturesArt) {
      this.creaturesArt.update(dt, band);
      this.wreckArt.update(dt, band, reduced);
      this.abyssArt.update(dt, band, reduced);
      this.zoneFx.update(dt, band, reduced);
      this.ghost.sync();
    }
    this.flashMemory.update(band);
    if (this.views.shown('backdrop') === 'art') {
      this.backdrop.update(dt, band, this.engine.getQualitySettings().parallaxLayers, reduced);
      this.lying.update(dt, band, reduced);
    }
    this.moray.update(dt);
    this.crack.update(dt, band);
    this.upright.update(band);
    this.river.update(dt, band, reduced);
    this.updateCreaks(dt);
    this.rescue.update(dt, band, reduced);
    // The sideways stretches (the river, the lying wreck): gravity sideways on a portrait screen — ask to turn the phone.
    // ...and after it (the exit has played, the view is upright again) a wide screen is asked to go back.
    const wide = this.viewWidth > this.viewHeight;
    const riverPrompt = r.isFailing ? null : r.viewTurned && !wide ? 'landscape' : !r.viewTurned && wide && (r.script?.hasFired('river-exit') || r.script?.hasFired('side-exit')) ? 'portrait' : null;
    this.rotatePrompt.update(dt, riverPrompt);
    this.tumble.update(dt, riverPrompt !== null);
    if (trench) {
      const lights = collectLights(r, band.top, band.bottom, this.lightBuf);
      this.rescue.addLights(lights);
      this.darkness.update(this.world, this.viewWidth, this.viewHeight, lights, trench.darknessOpacity(r.player.body.position.y));
      this.playCreatureSounds(trench);
    }
  }

  /** The hull of the lying wreck groans now and then, more often the further it has come apart. */
  private updateCreaks(dt: number): void {
    const r = this.runtime;
    const y = r.player.body.position.y;
    if (!r.sideways || y < LYING_TOP - 200 || r.isFailing) return;
    this.creakIn -= dt;
    if (this.creakIn > 0) return;
    this.creakIn = (4 + Math.random() * 5) / (1 + 1.5 * (r.collapse?.progress ?? 0));
    this.engine.audio.playSfx('hull_creak');
  }

  private playCreatureSounds(trench: TrenchSystems): void {
    const audio = this.engine.audio;
    const player = this.runtime.player.body.position;
    const near = (y: number) => Math.abs(y - player.y) < 700;
    trench.rocks.forEach((rock, i) => {
      if (rock.warning && !this.rockWarn[i] && near(rock.position.y)) audio.playSfx('net_warning');
      if (rock.falling && !this.rockFall[i] && near(rock.position.y)) audio.playSfx('glass_bump');
      this.rockWarn[i] = rock.warning;
      this.rockFall[i] = rock.falling;
    });
    trench.anglers.forEach((a, i) => {
      if (a.state !== this.anglerState[i] && near(a.shape.y)) {
        if (a.state === 'telegraph') audio.playSfx('clamp_warning');
        else if (a.state === 'dash') audio.playSfx('clamp_close');
      }
      this.anglerState[i] = a.state;
    });
  }
}
