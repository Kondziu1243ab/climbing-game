import { SandboxScene } from '../../../devtools/SandboxScene';
import { UI_PALETTE } from '../../../art/palette';
import type { Engine } from '../../../engine/Engine';
import type { SceneContext } from '../../../engine/Scene';
import type { FailReason } from '../../../game/GameplayRuntime';
import type { ScriptAction } from '../../../game/script/LevelScript';
import { t } from '../../../i18n';
import { MorayGreyboxView } from '../../../render/world/MorayGreyboxView';
import { DarkWater } from '../../../scenes/gameplay/DarkWater';
import type { PolygonLaunch } from '../../types';
import { REEF_TIPS, REEF_WATER } from '../Level3Reef';
import { REEF_MECHANICS_MAP } from './reefMechanicsMap';

/** Tips shown since the app started: a restart does not repeat them. */
const tipsShown = new Set<string>();

/** Level 3 mechanics polygon (`#reef-sandbox`, and the "Mechanics polygon" button of the test list). */
export class ReefPolygon extends SandboxScene {
  private readonly dark: DarkWater;
  private readonly moray: MorayGreyboxView;

  constructor(engine: Engine, onBack: () => void, launch: PolygonLaunch = {}) {
    super(engine, onBack, { level: REEF_MECHANICS_MAP, sectionPrefix: 'reef_section_', keysKey: 'reef_keys', background: REEF_WATER, ...launch });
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

  protected override onFail(reason: FailReason): void {
    if (reason === 'caught') this.showMessage(t('level3_fail_caught'), UI_PALETTE.danger, 2.8, true);
    else super.onFail(reason);
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    if (action.type !== 'tip' || instant || tipsShown.has(action.id)) return;
    const text = REEF_TIPS[action.id];
    if (!text) return;
    tipsShown.add(action.id);
    this.showTip(t(text), action.target, null);
  }

  protected override handleExtraKey(key: string): boolean {
    if (key !== 'l' && key !== 'L') return super.handleExtraKey(key);
    this.dark.toggle();
    return true;
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    this.moray.update(dt, this.band);
    this.dark.update(this.world, this.viewWidth, this.viewHeight, this.band);
  }
}
