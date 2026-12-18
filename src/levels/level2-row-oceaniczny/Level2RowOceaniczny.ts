import { Graphics, Text } from 'pixi.js';
import { Scene, type SceneContext } from '../../engine/Scene';
import { t } from '../../i18n';
import { PillButton } from '../../ui/PillButton';
import type { LevelMetadata } from '../types';
import { UI_FONT } from '../../ui/fonts';

/**
 * Akt II — Etap 2: Rów Oceaniczny (2000 m - 1000 m).
 * Motyw: Próba Ciemności (Samotność i własne światło).
 *
 * Placeholder until stage 2 is built: the trench's darkness, a title and a way back
 * (Level 1's "Next" button leads here).
 */
export class Level2RowOceaniczny extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level2-row-oceaniczny',
    name: 'Rów Oceaniczny',
    startDepthMeters: 2000,
    endDepthMeters: 1000,
    musicTrack: 'level2_trench',
  };

  private readonly bg = new Graphics();
  private readonly title = new Text({
    text: '',
    style: { fontFamily: UI_FONT, fontSize: 20, fontWeight: '800', fill: 0x7dd3fc, align: 'center', lineHeight: 30 },
  });
  private readonly back: PillButton | null;

  constructor(onBack?: () => void) {
    super();
    this.back = onBack ? new PillButton(t('playgroundBack'), onBack, { width: 120, height: 38, fontSize: 12 }) : null;
  }

  public onEnter(ctx: SceneContext): void {
    // TODO: Initialize abyssal trench darkness, bioluminescence, and wrecks.
    this.title.text = t('level2_placeholder');
    this.title.anchor.set(0.5);
    this.container.addChild(this.bg, this.title, ...(this.back ? [this.back] : []));
    this.onResize(ctx.width, ctx.height);
  }

  public override onResize(width: number, height: number): void {
    this.bg.clear().rect(0, 0, width, height).fill({ color: 0x01040a });
    this.title.position.set(width / 2, height * 0.42);
    this.back?.position.set(width / 2, height * 0.42 + 80);
  }
}
