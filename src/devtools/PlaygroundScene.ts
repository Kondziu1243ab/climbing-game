import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import { DIFFICULTY_ORDER } from '../engine/difficulty';
import { getDifficultyLabel, getLanguage, t, toggleLanguage } from '../i18n';
import { LEVEL_ORDER } from '../levels/registry';
import { ArtGalleryScene } from './ArtGalleryScene';
import { BugTestScene } from './BugTestScene';
import { BUG_TESTS, loadDoneTests } from './bugTests';
import { SandboxScene } from './SandboxScene';
import { createLevel, getLevel } from '../levels/registry';
type SandboxVariant = 'physics' | 'lab';
import { PillButton } from '../ui/PillButton';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
const MARGIN = 16;
const MAX_CONTENT_WIDTH = 420;
const LEVEL_GAP = 8;
const SETTING_ROW_HEIGHT = 36;
const SETTING_ROW_GAP = 6;
const SETTING_ROWS = 5;

/**
 * Test playground opened from the start screen.
 * Top: a dropdown with settings and a level selector with a launch button.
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
  private readonly levelHeading = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700', fill: 0x7dd3fc, letterSpacing: 2 },
  });
  private readonly levelInfoText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '500', fill: 0x94a3b8 },
  });

  private readonly backButton: PillButton;
  private readonly settingsButton: PillButton;
  private readonly settingsPanel = new Container();
  private readonly settingsPanelBg = new Graphics();
  private readonly settingRows: PillButton[] = [];
  private readonly levelButtons: PillButton[] = [];
  private readonly launchButton: PillButton;
  private readonly sandboxButton: PillButton;
  private readonly labPolygonButton: PillButton;
  private readonly galleryButton: PillButton;
  private readonly testsButton: PillButton;
  private readonly hitRect = new Rectangle(0, 0, 1, 1);

  private selectedLevelIndex = 0;
  private settingsOpen = false;
  private isLeaving = false;

  constructor(engine: Engine, onBack: () => void) {
    super();
    this.engine = engine;
    this.onBack = onBack;

    this.titleText.anchor.set(0.5);
    this.levelHeading.anchor.set(0.5);
    this.levelInfoText.anchor.set(0.5);

    this.backButton = new PillButton('', () => this.handleBack(), { width: 84, height: 32, fontSize: 11 });
    this.settingsButton = new PillButton('', () => this.toggleSettings(), { width: 200, height: 40 });
    this.launchButton = new PillButton('', () => this.handleLaunch(), { width: 240, height: 48, fontSize: 16 });
    this.sandboxButton = new PillButton('', () => this.handleSandbox('physics'), { width: 240, height: 48, fontSize: 16 });
    this.sandboxButton.setActive(true);
    this.labPolygonButton = new PillButton('', () => this.handleSandbox('lab'), { width: 240, height: 48, fontSize: 16 });
    this.labPolygonButton.setActive(true);
    this.galleryButton = new PillButton('', () => this.handleGallery(), { width: 240, height: 48, fontSize: 16 });
    this.galleryButton.setActive(true);
    this.testsButton = new PillButton('', () => this.handleTests(), { width: 240, height: 48, fontSize: 16 });
    this.testsButton.setActive(true);

    LEVEL_ORDER.forEach((_level, index) => {
      this.levelButtons.push(
        new PillButton(`${index + 1}`, () => this.selectLevel(index), { width: 60, height: 40, fontSize: 15 }),
      );
    });

    for (let index = 0; index < SETTING_ROWS; index++) {
      this.settingRows.push(
        new PillButton('', () => this.handleSettingRow(index), {
          width: 200,
          height: SETTING_ROW_HEIGHT,
          fontSize: 13,
        }),
      );
    }

    this.settingsPanel.addChild(this.settingsPanelBg, ...this.settingRows);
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
      this.levelHeading,
      ...this.levelButtons,
      this.levelInfoText,
      this.launchButton,
      this.sandboxButton,
      this.labPolygonButton,
      this.galleryButton,
      this.testsButton,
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
    gsap.killTweensOf([
      this.contentLayer,
      this.backButton,
      this.settingsButton,
      this.launchButton,
      this.sandboxButton,
      this.labPolygonButton,
      this.galleryButton,
      this.testsButton,
      this.settingsPanel,
      ...this.levelButtons,
      ...this.settingRows,
    ]);
  }

  private handleBack(): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    this.onBack();
  }

  private handleLaunch(): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    const level = LEVEL_ORDER[this.selectedLevelIndex];
    const engine = this.engine;
    const onBack = this.onBack;
    engine.setScene(createLevel(engine, level.id, { onBack: () => engine.setScene(new PlaygroundScene(engine, onBack)) }));
  }

  private handleSandbox(variant: SandboxVariant): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    const engine = this.engine;
    const onBack = this.onBack;
    const back = () => engine.setScene(new PlaygroundScene(engine, onBack));
    engine.setScene(variant === 'lab' ? getLevel('level1-laboratorium').polygon!(engine, back) : new SandboxScene(engine, back));
  }

  private handleGallery(): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    const engine = this.engine;
    const onBack = this.onBack;
    engine.setScene(new ArtGalleryScene(engine, () => engine.setScene(new PlaygroundScene(engine, onBack))));
  }

  private handleTests(): void {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.engine.audio.playSfx('ui_click');
    const engine = this.engine;
    const onBack = this.onBack;
    engine.setScene(new BugTestScene(engine, () => engine.setScene(new PlaygroundScene(engine, onBack))));
  }

  private selectLevel(index: number): void {
    this.engine.audio.playSfx('ui_click');
    this.selectedLevelIndex = index;
    this.updateLevelUi();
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

  private handleSettingRow(index: number): void {
    this.engine.audio.playSfx('ui_click');

    if (index === 0) {
      const current = DIFFICULTY_ORDER.indexOf(this.engine.getDifficulty());
      this.engine.setDifficulty(DIFFICULTY_ORDER[(current + 1) % DIFFICULTY_ORDER.length]);
    } else if (index === 1) {
      const nextMuted = !this.engine.audio.getSettings().muted;
      this.engine.audio.setMuted(nextMuted);
    } else if (index === 2) {
      this.engine.input.toggleAimMode();
    } else if (index === 4) {
      this.engine.setViewMode(this.engine.getViewMode() === 'art' ? 'greybox' : 'art');
    } else {
      toggleLanguage();
    }

    this.refreshTexts();
  }

  /** Writes every visible string in the current language and reflects the current settings. */
  private refreshTexts(): void {
    const muted = this.engine.audio.getSettings().muted;
    const language = getLanguage();

    this.titleText.text = t('playgroundTitle');
    this.backButton.setLabel(t('playgroundBack'));
    this.levelHeading.text = t('playgroundLevels');
    this.settingsButton.setLabel(
      `${t('playgroundSettings')} ${this.settingsOpen ? '▴' : '▾'}`,
    );
    this.launchButton.setLabel(t('playgroundLaunch'));
    this.sandboxButton.setLabel(t('playgroundSandbox'));
    this.labPolygonButton.setLabel(t('playgroundLabPolygon'));
    this.galleryButton.setLabel(t('playgroundArtGallery'));
    const open = BUG_TESTS.length - loadDoneTests().size;
    this.testsButton.setLabel(open > 0 ? `${t('playgroundBugTests')} (${open})` : t('playgroundBugTests'));

    this.settingRows[0].setLabel(
      `${t('settingDifficulty')}: ${getDifficultyLabel(this.engine.getDifficulty())}`,
    );
    this.settingRows[1].setLabel(
      `${t('settingSound')}: ${muted ? t('soundOffShort') : t('soundOnShort')}`,
    );
    this.settingRows[2].setLabel(
      `${t('settingAimMode')}: ${t(this.engine.input.getAimMode() === 'slingshot' ? 'aimMode_slingshot' : 'aimMode_direct')}`,
    );
    this.settingRows[3].setLabel(
      `${t('settingLanguage')}: ${language === 'en' ? '🇬🇧 EN' : '🇵🇱 PL'}`,
    );
    this.settingRows[4].setLabel(
      `${t('settingGraphics')}: ${t(this.engine.getViewMode() === 'art' ? 'graphics_art' : 'graphics_basic')}`,
    );

    this.updateLevelUi();
  }

  private updateLevelUi(): void {
    this.levelButtons.forEach((button, index) => {
      button.setActive(index === this.selectedLevelIndex);
    });

    const level = LEVEL_ORDER[this.selectedLevelIndex];
    this.levelInfoText.text = `${level.name} • ${level.startDepthMeters} → ${level.endDepthMeters} m`;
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

    const panelHeight = SETTING_ROWS * SETTING_ROW_HEIGHT + (SETTING_ROWS - 1) * SETTING_ROW_GAP + 16;
    this.settingsPanelBg
      .clear()
      .roundRect(left, 0, contentWidth, panelHeight, 14)
      .fill({ color: 0x071a2a, alpha: 1 })
      .stroke({ width: 1.2, color: 0x3a5f78 });
    this.settingsPanel.position.set(0, settingsY + 48);
    this.settingRows.forEach((row, index) => {
      row.setBox(contentWidth - 16, SETTING_ROW_HEIGHT);
      row.position.set(
        centerX,
        8 + SETTING_ROW_HEIGHT / 2 + index * (SETTING_ROW_HEIGHT + SETTING_ROW_GAP),
      );
    });

    // Level selector
    this.levelHeading.position.set(centerX, settingsY + 74);
    const buttonWidth = (contentWidth - LEVEL_GAP * (this.levelButtons.length - 1)) / this.levelButtons.length;
    this.levelButtons.forEach((button, index) => {
      button.setBox(buttonWidth, 40);
      button.position.set(
        left + buttonWidth / 2 + index * (buttonWidth + LEVEL_GAP),
        settingsY + 104,
      );
    });
    this.levelInfoText.position.set(centerX, settingsY + 150);

    this.launchButton.setBox(Math.min(contentWidth, 260), 48);
    this.launchButton.position.set(centerX, settingsY + 190);
    this.sandboxButton.setBox(Math.min(contentWidth, 260), 48);
    this.sandboxButton.position.set(centerX, settingsY + 248);
    this.labPolygonButton.setBox(Math.min(contentWidth, 260), 48);
    this.labPolygonButton.position.set(centerX, settingsY + 306);
    this.galleryButton.setBox(Math.min(contentWidth, 260), 48);
    this.galleryButton.position.set(centerX, settingsY + 364);
    this.testsButton.setBox(Math.min(contentWidth, 260), 48);
    this.testsButton.position.set(centerX, settingsY + 422);

  }
}
