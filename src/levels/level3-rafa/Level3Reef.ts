import type { Engine } from '../../engine/Engine';
import type { SceneContext } from '../../engine/Scene';
import type { FailReason } from '../../game/GameplayRuntime';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { TranslationKey } from '../../i18n';
import { t } from '../../i18n';
import type { ReefEventKind } from '../../game/reef/ReefSystems';
import type { Vec2 } from '../../physics/types';
import type { WreckEventKind } from '../../scenes/gameplay/GameplayScene';
import { StageScene } from '../../scenes/gameplay/StageScene';
import type { LevelLaunch, LevelMetadata } from '../types';
import { STAGE_DEPTHS } from '../stageDepths';
import { LEVEL3, PROBE } from './data/level3Script';
import { ReefScenery } from './view/ReefScenery';

/** Freeze-frame tips the script asks for, by id. */
export const REEF_TIPS: Partial<Record<string, TranslationKey>> = {
  morayBurrow: 'level_tip_morayBurrow',
  morayRoof: 'level_tip_morayRoof',
  morayGlow: 'level_tip_morayGlow',
  morayAir: 'level_tip_morayAir',
  morayFlip: 'level_tip_morayFlip',
  bubbleWater: 'level_tip_bubbleWater',
  puffer: 'level_tip_puffer',
  clam: 'level_tip_clam',
  turtle: 'level_tip_turtle',
  stream: 'level_tip_stream',
};

/** Background of the reef's water (top, bottom). */
export const REEF_WATER: [number, number] = [0x0b3a4a, 0x03121c];

/**
 * Act I — Stage 3: the Coral Reef (150 m → 20 m, plan 13): the moray's lair, the crags, the living
 * garden, the currents and the reef gate. Its art arrives place by place (plan 14).
 */
export class Level3Reef extends StageScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level3-rafa',
    name: 'Rafa Koralowa',
    ...STAGE_DEPTHS['level3-rafa'],
    musicTrack: 'level3_reef',
  };

  private readonly scenery: ReefScenery;

  constructor(engine: Engine, launch: LevelLaunch) {
    super(engine, launch, {
      metadata: Level3Reef.metadata,
      level: LEVEL3,
      background: REEF_WATER,
      next: 'level4-statki',
      textPrefix: 'level3',
      replay: (again) => new Level3Reef(engine, again),
    });
    this.scenery = new ReefScenery({ engine, runtime: this.runtime, clock: this.worldClock, camera: this.camera, shake: (amount) => this.shake(amount) }, PROBE);
    this.useSurfacesArt(this.scenery.surfaces);
    this.useHazardArt(this.scenery.hazards);
    for (const door of this.scenery.doors) this.useDoorArt(door);
  }

  public override onEnter(ctx: SceneContext): void {
    this.scenery.mount({ back: this.worldBack, decor: this.worldDecor, dark: this.worldDark, overDark: this.worldOverDark, screen: this.screenFront }, this.views);
    super.onEnter(ctx);
    this.scenery.lightProbe(this.introOnEnter());
  }

  public override destroy(): void {
    this.scenery.destroy();
    super.destroy();
  }

  protected override failTitle(reason: FailReason): TranslationKey {
    return reason === 'caught' ? 'level3_fail_caught' : super.failTitle(reason);
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    this.scenery.onScriptAction(action, instant);
    const text = action.type === 'tip' ? REEF_TIPS[action.id] : undefined;
    // The glow is the hero's own: the tip points at them, wherever on the climb it happens.
    if (action.type === 'tip' && text && !instant) this.showScriptTip(action.id === 'morayGlow' ? { ...action, target: { ...this.runtime.player.body.position } } : action, text);
    else if (action.type === 'probeCrash') this.scenery.crushProbe();
    else if (action.type === 'whiteOut') this.scenery.fx.whiteOut(action.duration);
    else if (action.type === 'hint' && !instant && this.firstTime('hint')) this.showShotHint();
  }

  protected override onScriptReset(): void {
    super.onScriptReset();
    this.scenery.reset();
  }

  protected override onReefEvent(kind: ReefEventKind, at: Vec2): void {
    this.scenery.onReefEvent(kind, at);
  }

  protected override onWreckEvent(kind: WreckEventKind): void {
    this.scenery.onWreckEvent(kind);
  }

  protected override onSecret(): void {
    this.engine.audio.playSfx('checkpoint');
    this.showToast('checkpoint', `★ ${t('level3_secret_found')}`);
  }

  protected override handleExtraKey(key: string): boolean {
    if (key !== 'l' && key !== 'L') return false;
    this.scenery.dark.toggle();
    return true;
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    this.scenery.update(dt, this.world, this.viewWidth, this.viewHeight, this.band);
  }
}
