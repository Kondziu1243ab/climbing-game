import { SandboxScene } from '../../../devtools/SandboxScene';
import { UI_PALETTE } from '../../../art/palette';
import type { Engine } from '../../../engine/Engine';
import type { SceneContext } from '../../../engine/Scene';
import type { FailReason } from '../../../game/GameplayRuntime';
import type { ScriptAction } from '../../../game/script/LevelScript';
import { t } from '../../../i18n';
import type { ReefEventKind } from '../../../game/reef/ReefSystems';
import type { Vec2 } from '../../../physics/types';
import type { WreckEventKind } from '../../../scenes/gameplay/GameplayScene';
import type { PolygonLaunch } from '../../types';
import { REEF_TIPS, REEF_WATER } from '../Level3Reef';
import { ReefScenery } from '../view/ReefScenery';
import { REEF_MECHANICS_MAP } from './reefMechanicsMap';

/** Tips shown since the app started: a restart does not repeat them. */
const tipsShown = new Set<string>();

/** Level 3 mechanics polygon (`#reef-sandbox`, and the "Mechanics polygon" button of the test list). */
export class ReefPolygon extends SandboxScene {
  private readonly scenery: ReefScenery;

  constructor(engine: Engine, onBack: () => void, launch: PolygonLaunch = {}) {
    super(engine, onBack, { level: REEF_MECHANICS_MAP, sectionPrefix: 'reef_section_', keysKey: 'reef_keys', background: REEF_WATER, ...launch });
    this.scenery = new ReefScenery({ engine, runtime: this.runtime, clock: this.worldClock, camera: this.camera, shake: (amount) => this.shake(amount) });
    this.useSurfacesArt(this.scenery.surfaces);
    this.useHazardArt(this.scenery.hazards);
    for (const door of this.scenery.doors) this.useDoorArt(door);
  }

  public override onEnter(ctx: SceneContext): void {
    this.scenery.mount({ back: this.worldBack, decor: this.worldDecor, dark: this.worldDark, overDark: this.worldOverDark, screen: this.screenFront }, this.views);
    super.onEnter(ctx);
  }

  public override destroy(): void {
    this.scenery.destroy();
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

  protected override handleExtraKey(key: string): boolean {
    if (key !== 'l' && key !== 'L') return super.handleExtraKey(key);
    this.scenery.dark.toggle();
    return true;
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    this.scenery.update(dt, this.world, this.viewWidth, this.viewHeight, this.band);
  }
}
