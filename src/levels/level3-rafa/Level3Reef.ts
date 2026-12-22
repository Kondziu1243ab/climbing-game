import type { Engine } from '../../engine/Engine';
import type { SceneContext } from '../../engine/Scene';
import type { FailReason } from '../../game/GameplayRuntime';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { TranslationKey } from '../../i18n';
import { MorayGreyboxView } from '../../render/world/MorayGreyboxView';
import { DarkWater } from '../../scenes/gameplay/DarkWater';
import { StageScene } from '../../scenes/gameplay/StageScene';
import type { LevelLaunch, LevelMetadata } from '../types';
import { LEVEL3 } from './data/level3Script';

/** Freeze-frame tips the script asks for, by id. */
export const REEF_TIPS: Partial<Record<string, TranslationKey>> = {
  morayBurrow: 'level_tip_morayBurrow',
  morayRoof: 'level_tip_morayRoof',
};

/** Background of the reef's water (top, bottom). */
export const REEF_WATER: [number, number] = [0x0b3a4a, 0x03121c];

/**
 * Act I — Stage 3: the Coral Reef (1350 m → 200 m, plan 13): the moray's lair, the crags, the living
 * garden, the currents and the reef gate. In the works: the map is a skeleton of ledges; the
 * mechanics are tried in the reef polygon first. Until its art exists both graphic modes look Basic.
 */
export class Level3Reef extends StageScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level3-rafa',
    name: 'Rafa Koralowa',
    startDepthMeters: 1350,
    endDepthMeters: 200,
    musicTrack: 'level3_reef',
  };

  private readonly dark: DarkWater;
  private readonly moray: MorayGreyboxView;

  constructor(engine: Engine, launch: LevelLaunch) {
    super(engine, launch, {
      metadata: Level3Reef.metadata,
      level: LEVEL3,
      background: REEF_WATER,
      next: 'level4-statki',
      textPrefix: 'level3',
      preview: true,
      replay: (again) => new Level3Reef(engine, again),
    });
    this.dark = new DarkWater(engine.app.renderer, this.runtime);
    this.moray = new MorayGreyboxView(this.runtime);
  }

  public override onEnter(ctx: SceneContext): void {
    this.worldDark.addChild(this.dark.mask);
    this.worldOverDark.addChild(this.dark.afterglow, this.moray.container);
    this.views.register('creatures', 'greybox', this.moray.container);
    super.onEnter(ctx);
  }

  public override destroy(): void {
    this.dark.destroy();
    this.moray.destroy();
    super.destroy();
  }

  protected override failTitle(reason: FailReason): TranslationKey {
    return reason === 'caught' ? 'level3_fail_caught' : super.failTitle(reason);
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    const text = action.type === 'tip' ? REEF_TIPS[action.id] : undefined;
    if (action.type === 'tip' && text && !instant) this.showScriptTip(action, text);
  }

  protected override handleExtraKey(key: string): boolean {
    if (key !== 'l' && key !== 'L') return false;
    this.dark.toggle();
    return true;
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    this.moray.update(dt, this.band);
    this.dark.update(this.world, this.viewWidth, this.viewHeight, this.band);
  }
}
