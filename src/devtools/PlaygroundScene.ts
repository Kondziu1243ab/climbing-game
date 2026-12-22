import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import { DIFFICULTY_ORDER } from '../engine/difficulty';
import { getDifficultyLabel, getLanguage, t, toggleLanguage } from '../i18n';
import { StudioScene } from './studio/StudioScene';
import { PlaytestScene } from './PlaytestScene';
import { allPlaytests, loadDoneTests } from './playtests';
import { SandboxScene } from './SandboxScene';
import { PillButton } from '../ui/PillButton';
import { UI_FONT } from '../app/fonts';
import { drawnAssetsEnabled, setDrawnAssetsEnabled } from '../art/drawnAssets';

const FONT_FAMILY = UI_FONT;
const MARGIN = 16;
const MAX_CONTENT_WIDTH = 420;
const SETTING_ROW_HEIGHT = 36;
const SETTING_ROW_GAP = 6;

/** A button whose label is written again when the language or a setting changes. */
interface LabelledButton {
  button: PillButton;
  label: () => string;
}

/**
 * Test playground opened from the start screen (plan 04): a dropdown with settings and three
 * tools: the art studio, the test list (per level, with the mechanics polygons) and the physics sandbox.
 */
export class PlaygroundScene extends Scene {
  private readonly engine: Engine;
  private readonly onBack: () => void;

  private readonly bgLayer = new Graphics();
  private readonly contentLayer = new Container();
  private readonly titleText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '800', fill: 0xf0f9ff, letterSpacing: 1.5 },
  });

  private readonly backButton: PillButton;
  private readonly settingsButton: PillButton;
  private readonly settingsPanel = new Container();
  private readonly settingsPanelBg = new Graphics();
  private readonly settingRows: readonly LabelledButton[];
  /** The tools, top to bottom. */
  private readonly tools: readonly LabelledButton[];
  private readonly hitRect = new Rectangle(0, 0, 1, 1);

  private settingsOpen = false;
  private isLeaving = false;

  constructor(engine: Engine, onBack: () => void) {
    super();
    this.engine = engine;
    this.onBack = onBack;

    this.titleText.anchor.set(0.5);

    this.backButton = new PillButton('', () => this.leave(onBack), { width: 84, height: 32, fontSize: 11 });
    this.settingsButton = new PillButton('', () => this.toggleSettings(), { width: 200, height: 40 });
    this.tools = [
      this.tool((back) => new StudioScene(engine, back), () => t('playgroundStudio')),
      this.tool((back) => new PlaytestScene(engine, back), () => {
        const open = allPlaytests().length - loadDoneTests().size;
        return open > 0 ? `${t('playgroundBugTests')} (${open})` : t('playgroundBugTests');
      }),
      this.tool((back) => new SandboxScene(engine, back), () => t('playgroundSandbox')),
    ];

    const onOff = (on: boolean) => t(on ? 'soundOnShort' : 'soundOffShort');
    this.settingRows = [
      this.setting(
        () => {
          const current = DIFFICULTY_ORDER.indexOf(engine.getDifficulty());
          engine.setDifficulty(DIFFICULTY_ORDER[(current + 1) % DIFFICULTY_ORDER.length]);
        },
        () => `${t('settingDifficulty')}: ${getDifficultyLabel(engine.getDifficulty())}`,
      ),
      this.setting(
        () => engine.audio.setMuted(!engine.audio.getSettings().muted),
        () => `${t('settingSound')}: ${onOff(!engine.audio.getSettings().muted)}`,
      ),
      this.setting(
        () => engine.input.toggleAimMode(),
        () => `${t('settingAimMode')}: ${t(engine.input.getAimMode() === 'slingshot' ? 'aimMode_slingshot' : 'aimMode_direct')}`,
      ),
      this.setting(
        () => toggleLanguage(),
        () => `${t('settingLanguage')}: ${getLanguage() === 'en' ? '🇬🇧 EN' : '🇵🇱 PL'}`,
      ),
      this.setting(
        () => engine.setViewMode(engine.getViewMode() === 'art' ? 'greybox' : 'art'),
        () => `${t('settingGraphics')}: ${t(engine.getViewMode() === 'art' ? 'graphics_art' : 'graphics_basic')}`,
      ),
      this.setting(
        () => {
          // Drawings are baked into the textures at load: switching them needs a fresh page.
          setDrawnAssetsEnabled(!drawnAssetsEnabled());
          window.location.reload();
        },
        () => `${t('settingDrawings')}: ${onOff(drawnAssetsEnabled())}`,
      ),
    ];

    this.settingsPanel.addChild(this.settingsPanelBg, ...this.settingRows.map((row) => row.button));
    this.settingsPanel.visible = false;
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('menu');

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.bgLayer.eventMode = 'none';

    this.contentLayer.addChild(
      this.titleText,
      this.backButton,
      this.settingsButton,
      ...this.tools.map((tool) => tool.button),
      this.settingsPanel,
    );
    this.container.addChild(this.bgLayer, this.contentLayer);

    this.refreshTexts();
    this.layout(ctx.width, ctx.height);

    this.contentLayer.alpha = 0;
    gsap.to(this.contentLayer, { alpha: 1, duration: 0.4, ease: 'power2.out' });
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    killTweens([
      this.contentLayer,
      this.backButton,
      this.settingsButton,
      this.settingsPanel,
      ...[...this.tools, ...this.settingRows].map((row) => row.button.scale),
    ]);
  }

  /** Leaves the Playground once, whatever is tapped meanwhile. */
  public override onBackButton(): boolean {
    this.leave(this.onBack);
    return true;
  }

  private leave(go: () => void): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    go();
  }

  /** A button that opens a tool; the tool's back button leads to a fresh Playground. */
  private tool(open: (back: () => void) => Scene, label: () => string): LabelledButton {
    const { engine, onBack } = this;
    const back = () => engine.setScene(new PlaygroundScene(engine, onBack));
    const button = new PillButton('', () => this.leave(() => engine.setScene(open(back))), { width: 240, height: 48, fontSize: 16 });
    button.setActive(true);
    return { button, label };
  }

  private setting(change: () => void, label: () => string): LabelledButton {
    const tap = () => {
      this.engine.audio.playSfx('ui_click');
      change();
      this.refreshTexts();
    };
    return { button: new PillButton('', tap, { width: 200, height: SETTING_ROW_HEIGHT, fontSize: 13 }), label };
  }

  private toggleSettings(): void {
    this.engine.audio.playSfx('ui_click');
    this.settingsOpen = !this.settingsOpen;
    this.settingsPanel.visible = this.settingsOpen;
    if (this.settingsOpen) {
      gsap.fromTo(this.settingsPanel, { alpha: 0 }, { alpha: 1, duration: 0.2, ease: 'power2.out' });
    }
    this.refreshTexts();
  }

  /** Writes every visible string in the current language and reflects the current settings. */
  private refreshTexts(): void {
    this.titleText.text = t('playgroundTitle');
    this.backButton.setLabel(t('playgroundBack'));
    this.settingsButton.setLabel(
      `${t('playgroundSettings')} ${this.settingsOpen ? '▴' : '▾'}`,
    );
    for (const { button, label } of [...this.tools, ...this.settingRows]) button.setLabel(label());
  }

  private layout(width: number, height: number): void {
    this.hitRect.width = width;
    this.hitRect.height = height;

    const centerX = width / 2;
    const contentWidth = Math.min(width - MARGIN * 2, MAX_CONTENT_WIDTH);
    const left = centerX - contentWidth / 2;
    const topPad = Math.max(24, height * 0.05);

    // Background
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: 0x081826 },
        { offset: 0.6, color: 0x0d263b },
        { offset: 1, color: 0x05101a },
      ],
    });
    this.bgLayer.clear().rect(0, 0, width, height).fill(gradient);

    // Header: back button on the left, title centred
    this.backButton.position.set(left + 42, topPad + 16);
    this.titleText.position.set(centerX, topPad + 16);

    // Dropdown with settings
    const settingsY = topPad + 70;
    this.settingsButton.setBox(contentWidth, 40);
    this.settingsButton.position.set(centerX, settingsY + 20);

    const panelHeight = this.settingRows.length * (SETTING_ROW_HEIGHT + SETTING_ROW_GAP) - SETTING_ROW_GAP + 16;
    this.settingsPanelBg
      .clear()
      .roundRect(left, 0, contentWidth, panelHeight, 14)
      .fill({ color: 0x071a2a, alpha: 1 })
      .stroke({ width: 1.2, color: 0x3a5f78 });
    this.settingsPanel.position.set(0, settingsY + 48);
    this.settingRows.forEach(({ button }, index) => {
      button.setBox(contentWidth - 16, SETTING_ROW_HEIGHT);
      button.position.set(
        centerX,
        8 + SETTING_ROW_HEIGHT / 2 + index * (SETTING_ROW_HEIGHT + SETTING_ROW_GAP),
      );
    });

    // The tools
    const toolW = Math.min(contentWidth, 260);
    this.tools.forEach(({ button }, i) => {
      button.setBox(toolW, 52);
      button.position.set(centerX, settingsY + 96 + i * 66);
    });
  }
}
