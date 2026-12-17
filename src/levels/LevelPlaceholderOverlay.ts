import { Container, FillGradient, Graphics, Text } from 'pixi.js';
import type { SceneContext } from '../engine/Scene';
import type { LevelId, LevelMetadata } from './types';

const LEVEL_ACCENTS: Record<LevelId, { top: number; bottom: number; accent: number }> = {
  'level1-laboratorium': { top: 0x0b2236, bottom: 0x05101a, accent: 0x38bdf8 },
  'level2-row-oceaniczny': { top: 0x03060d, bottom: 0x071224, accent: 0x22d3ee },
  'level3-rafa': { top: 0x0c4a6e, bottom: 0x082f49, accent: 0x34d399 },
  'level4-statki': { top: 0x38bdf8, bottom: 0x0369a1, accent: 0xfef08a },
};

/**
 * Shared placeholder visual for unimplemented level scenes so jumping to any
 * stage via Playground or Start Screen always displays biome info and exit controls.
 */
export class LevelPlaceholderOverlay extends Container {
  private readonly bg = new Graphics();
  private readonly bgGrad: FillGradient;
  private readonly card = new Container();
  private readonly cardBg = new Graphics();
  private readonly titleText: Text;
  private readonly depthText: Text;
  private readonly statusText: Text;
  private readonly menuBtn = new Container();
  private readonly playgroundBtn = new Container();

  constructor(metadata: LevelMetadata) {
    super();

    const palette = LEVEL_ACCENTS[metadata.id];
    this.bgGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: palette.top },
        { offset: 1, color: palette.bottom },
      ],
    });

    this.titleText = new Text({
      text: metadata.name.toUpperCase(),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 22,
        fontWeight: '800',
        fill: 0xf8fafc,
        letterSpacing: 1.5,
      },
    });
    this.titleText.anchor.set(0.5);

    this.depthText = new Text({
      text: `${metadata.startDepthMeters} m → ${metadata.endDepthMeters} m`,
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 13,
        fontWeight: '700',
        fill: palette.accent,
        letterSpacing: 1.2,
      },
    });
    this.depthText.anchor.set(0.5);

    this.statusText = new Text({
      text: 'Szablon sceny poziomu (w trakcie implementacji)',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 12,
        fill: 0x94a3b8,
      },
    });
    this.statusText.anchor.set(0.5);

    this.buildButton(this.menuBtn, '← MENU', 112, 36, () => {
      window.dispatchEvent(new CustomEvent('abyss:navigate', { detail: { scene: 'start' } }));
    });
    this.buildButton(this.playgroundBtn, 'PLAYGROUND', 132, 36, () => {
      window.dispatchEvent(
        new CustomEvent('abyss:navigate', { detail: { scene: 'playground', tab: 'levels' } }),
      );
    });

    this.cardBg
      .roundRect(-180, -96, 360, 192, 16)
      .fill({ color: 0x071524, alpha: 0.88 })
      .stroke({ width: 1.5, color: palette.accent, alpha: 0.7 });

    this.depthText.position.set(0, -56);
    this.titleText.position.set(0, -24);
    this.statusText.position.set(0, 6);
    this.menuBtn.position.set(-72, 54);
    this.playgroundBtn.position.set(68, 54);

    this.card.addChild(
      this.cardBg,
      this.depthText,
      this.titleText,
      this.statusText,
      this.menuBtn,
      this.playgroundBtn,
    );

    this.addChild(this.bg, this.card);
  }

  private buildButton(
    target: Container,
    labelStr: string,
    w: number,
    h: number,
    onTap: () => void,
  ): void {
    target.eventMode = 'static';
    target.cursor = 'pointer';
    const bg = new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 10)
      .fill({ color: 0x0f253a, alpha: 0.95 })
      .stroke({ width: 1.4, color: 0x38bdf8, alpha: 0.85 });
    const label = new Text({
      text: labelStr,
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11.5,
        fontWeight: '700',
        fill: 0xe2e8f0,
      },
    });
    label.anchor.set(0.5);
    target.addChild(bg, label);
    target.on('pointertap', onTap);
  }

  public layout(ctx: SceneContext): void {
    this.bg.clear().rect(0, 0, ctx.width, ctx.height).fill(this.bgGrad);

    this.card.position.set(ctx.width / 2, ctx.height / 2);
    const scale = ctx.width < 400 ? ctx.width / 400 : 1;
    this.card.scale.set(scale);
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.bgGrad.destroy();
    super.destroy(options);
  }
}
