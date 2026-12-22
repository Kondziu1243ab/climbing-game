import { Graphics, Text } from 'pixi.js';
import { Scene, type SceneContext } from '../engine/Scene';
import { getLevelName, t } from '../i18n';
import { PillButton } from '../ui/PillButton';
import { UI_FONT } from '../app/fonts';
import type { LevelMetadata } from './types';

/** A level that is not built yet: a dark screen with its name and a way back. */
export class PlaceholderLevel extends Scene {
  private readonly bg = new Graphics();
  private readonly title = new Text({
    text: '',
    style: { fontFamily: UI_FONT, fontSize: 20, fontWeight: '800', fill: 0x7dd3fc, align: 'center', lineHeight: 30 },
  });
  private readonly back: PillButton;
  private readonly goBack: () => void;

  constructor(
    private readonly metadata: LevelMetadata,
    onBack: () => void,
  ) {
    super();
    this.goBack = onBack;
    this.back = new PillButton(t('playgroundBack'), onBack, { width: 120, height: 38, fontSize: 12 });
  }

  public onEnter(ctx: SceneContext): void {
    this.title.text = `${getLevelName(this.metadata.id, this.metadata.name).toUpperCase()}\n${t('level_placeholder')}`;
    this.title.anchor.set(0.5);
    this.container.addChild(this.bg, this.title, this.back);
    this.onResize(ctx.width, ctx.height);
  }

  public override onBackButton(): boolean {
    this.goBack();
    return true;
  }

  public override onResize(width: number, height: number): void {
    this.bg.clear().rect(0, 0, width, height).fill({ color: 0x01040a });
    this.title.position.set(width / 2, height * 0.42);
    this.back.position.set(width / 2, height * 0.42 + 80);
  }
}
