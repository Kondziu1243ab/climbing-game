import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Circle, Container, Graphics, Text } from 'pixi.js';
import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { DIFFICULTY_ORDER, type DifficultyId } from '../engine/difficulty';
import type { Engine } from '../engine/Engine';
import { cycleSelectedOctopusSkin, getOctopusSkinName, getSelectedOctopusSkin } from '../game/entities/skins';
import { getDifficultyDescription, getDifficultyLabel, getLanguage, getLevelName, t, toggleLanguage } from '../i18n';
import { UI_FONT } from '../app/fonts';
import { getNickname, setNickname } from '../save/profile';
import { askNickname } from './NickDialog';
import { openRankingsDialog } from './RankingsDialog';
import { PillButton } from './PillButton';

/** What the start menu asks of the level scene under it. */
export interface StartMenuActions {
  /** "Escape" pressed: the menu has started leaving, the prologue may begin. */
  start(): void;
  playground(): void;
  /** The selected skin changed (the hero in the tank takes it). */
  skinChanged(): void;
  /** The language changed (the scene refreshes its own texts). */
  languageChanged(): void;
}

interface DifficultyPill {
  id: DifficultyId;
  container: Container;
  bg: Graphics;
  label: Text;
}

const PILL_WIDTH = 112;
const PILL_HEIGHT = 40;
const PILL_GAP = 10;
const MARGIN = 16;
const TITLE_MARGIN = 32;
const LANG_BUTTON_WIDTH = 72;
const HEADER_BADGE_Y = 30;
const NICK_BUTTON_Y = HEADER_BADGE_Y + 114;
const SKIN_ARROW_OFFSET = 92;
const SKIN_ARROW_RADIUS = 18;
const CHEVRON_POINTS = [-4, -7, 5, 0, -4, 7];
/** Height of the shaded bands behind the header and the bottom controls. */
const TOP_SHADE = 230;
const BOTTOM_SHADE = 300;

function languageLabel(lang: string): string {
  return lang === 'en' ? '🇬🇧 EN' : '🇵🇱 PL';
}

/**
 * The start menu as a UI layer over the real Level 1 prologue (plan 03, O8): title, skin choice
 * around the hero in the tank, difficulty, language, mute, the Playground entry and the
 * "Escape" button. Leaving slides the header up and the controls down while the camera glides
 * into the level, so the game starts without a black screen.
 */
export class StartMenuOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly header = new Container();
  private readonly topRow = new Container();
  private readonly controls = new Container();
  private readonly skinSelector = new Container();
  private readonly arrows: Container[] = [];
  private readonly muteIcon = new Graphics();
  private readonly muteButton = new Container();
  private readonly langButton = new Container();
  private readonly langLabel: Text;
  private readonly playgroundButton: PillButton;
  private readonly nickButton: PillButton;
  private readonly rankingsButton: PillButton;
  private readonly titleText: Text;
  private readonly badgeText: Text;
  private readonly subtitleText: Text;
  private readonly skinName: Text;
  private readonly difficultyHeading: Text;
  private readonly difficultyDescription: Text;
  private readonly pills: DifficultyPill[] = [];
  private readonly cta = new Container();
  private readonly ctaGlow = new Graphics();
  private readonly ctaLabel: Text;
  private readonly controlsHint: Text;
  private viewWidth = 1;
  private leaving = false;
  private changingUser = false;
  private rankingsOpen = false;
  private ctaPulse: gsap.core.Tween | null = null;
  private intro: gsap.core.Timeline | null = null;

  constructor(
    private readonly engine: Engine,
    private readonly actions: StartMenuActions,
  ) {
    super();
    this.label = 'start-menu';
    this.eventMode = 'passive';

    // Header: depth badge, title, subtitle
    const badge = new Container();
    const badgeText = (this.badgeText = new Text({
      text: t('start_badge'),
      style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '700', fill: P.badgeText, letterSpacing: 1.8 },
    }));
    badgeText.anchor.set(0.5);
    badgeText.position.set(0, 13);
    badge.addChild(
      new Graphics().roundRect(-112, 0, 224, 26, 13).fill({ color: P.badge, alpha: 0.85 }).stroke({ width: 1, color: P.arrowStroke, alpha: 0.45 }),
      badgeText,
    );
    badge.position.set(0, HEADER_BADGE_Y);
    this.titleText = new Text({
      text: t('gameTitle'),
      style: {
        fontFamily: UI_FONT,
        fontSize: 32,
        fontWeight: '800',
        fill: UI_PALETTE.text,
        letterSpacing: 1,
        dropShadow: { color: P.titleGlow, alpha: 0.45, blur: 10, distance: 0 },
        padding: 12,
      },
    });
    this.titleText.anchor.set(0.5);
    this.titleText.position.set(0, HEADER_BADGE_Y + 50);
    this.subtitleText = new Text({
      text: t('gameSubtitle'),
      style: { fontFamily: UI_FONT, fontSize: 13, fontWeight: '500', fill: UI_PALETTE.textMuted },
    });
    this.subtitleText.anchor.set(0.5);
    this.subtitleText.position.set(0, HEADER_BADGE_Y + 80);
    // The player's name with the "change" option (no password; saved on this device).
    this.nickButton = new PillButton(this.nickLabel(), () => void this.changeUser(), { width: 250, height: 28, fontSize: 11 });
    this.nickButton.position.set(0, NICK_BUTTON_Y);
    this.nickButton.label = 'nick-button';
    this.header.addChild(badge, this.titleText, this.subtitleText, this.nickButton);

    // Top row: language (left), Playground and mute (right)
    this.langLabel = new Text({
      text: languageLabel(getLanguage()),
      style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '700', fill: P.badgeText, letterSpacing: 1.2 },
    });
    this.langLabel.anchor.set(0.5);
    this.langButton.addChild(
      new Graphics()
        .roundRect(-LANG_BUTTON_WIDTH / 2, -13, LANG_BUTTON_WIDTH, 26, 13)
        .fill({ color: P.button, alpha: 0.85 })
        .stroke({ width: 1.3, color: P.buttonStroke }),
      this.langLabel,
    );
    this.makeButton(this.langButton, () => this.toggleLanguage());
    this.muteButton.addChild(
      new Graphics().circle(0, 0, 18).fill({ color: P.button, alpha: 0.85 }).stroke({ width: 1.5, color: P.buttonStroke }),
      this.muteIcon,
    );
    this.drawMuteIcon();
    this.makeButton(this.muteButton, () => this.toggleMute());
    this.playgroundButton = new PillButton(t('testHero'), () => this.openPlayground(), { width: 96, height: 28, fontSize: 10 });
    this.rankingsButton = new PillButton(t('rankings_button'), () => void this.openRankings(), { width: 92, height: 28, fontSize: 10 });
    this.rankingsButton.label = 'rankings-button';
    this.topRow.addChild(this.langButton, this.rankingsButton, this.playgroundButton, this.muteButton);

    // Skin choice around the hero in the tank
    this.skinName = new Text({
      text: getOctopusSkinName(getSelectedOctopusSkin()),
      style: { fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', fill: P.badgeText, letterSpacing: 2.5 },
    });
    this.skinName.anchor.set(0.5);
    // The skin's name on a plate on the floor under the tank.
    const plate = new Container();
    plate.position.set(0, 44);
    plate.addChild(
      new Graphics().roundRect(-70, -12, 140, 24, 12).fill({ color: P.badge, alpha: 0.9 }).stroke({ width: 1, color: P.arrowStroke, alpha: 0.45 }),
      this.skinName,
    );
    const left = this.createArrow(-1);
    const right = this.createArrow(1);
    left.position.set(-SKIN_ARROW_OFFSET, 0);
    right.position.set(SKIN_ARROW_OFFSET, 0);
    this.arrows.push(left, right);
    this.skinSelector.addChild(left, right, plate);

    // Bottom: difficulty and the call to action
    this.difficultyHeading = new Text({
      text: t('difficultyHeading'),
      style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '700', fill: P.badgeText, letterSpacing: 2 },
    });
    this.difficultyHeading.anchor.set(0.5);
    this.difficultyHeading.position.set(0, -104);
    const total = DIFFICULTY_ORDER.length * PILL_WIDTH + (DIFFICULTY_ORDER.length - 1) * PILL_GAP;
    DIFFICULTY_ORDER.forEach((id, index) => {
      const container = new Container();
      container.position.set(-total / 2 + PILL_WIDTH / 2 + index * (PILL_WIDTH + PILL_GAP), -68);
      const bg = new Graphics();
      const label = new Text({
        text: getDifficultyLabel(id),
        style: { fontFamily: UI_FONT, fontSize: 13, fontWeight: '700', fill: P.pillTextOff, letterSpacing: 0.8 },
      });
      label.anchor.set(0.5);
      container.addChild(bg, label);
      this.makeButton(container, () => this.selectDifficulty(id));
      this.pills.push({ id, container, bg, label });
      this.controls.addChild(container);
    });
    this.difficultyDescription = new Text({
      text: getDifficultyDescription(engine.getDifficulty()),
      style: { fontFamily: UI_FONT, fontSize: 12.5, fontWeight: '500', fill: UI_PALETTE.textMuted },
    });
    this.difficultyDescription.anchor.set(0.5);
    this.difficultyDescription.position.set(0, -34);

    this.ctaGlow.roundRect(-138, -32, 276, 64, 32).fill({ color: P.ctaGlow, alpha: 0.22 });
    this.ctaLabel = new Text({
      text: t('startButton'),
      style: { fontFamily: UI_FONT, fontSize: 21, fontWeight: '800', fill: P.ctaText, letterSpacing: 2.5 },
    });
    this.ctaLabel.anchor.set(0.5);
    this.cta.addChild(
      this.ctaGlow,
      new Graphics().roundRect(-130, -28, 260, 56, 28).fill({ color: P.cta }).stroke({ width: 2, color: P.ctaStroke }),
      this.ctaLabel,
    );
    this.cta.position.set(0, 26);
    this.cta.label = 'start-cta';
    this.makeButton(this.cta, () => this.start());
    this.controlsHint = new Text({
      text: t('controlsHint'),
      style: { fontFamily: UI_FONT, fontSize: 11.5, fill: P.hint },
    });
    this.controlsHint.anchor.set(0.5);
    this.controlsHint.position.set(0, 72);
    this.controls.addChild(this.difficultyHeading, this.difficultyDescription, this.cta, this.controlsHint);

    this.shade.eventMode = 'none';
    this.addChild(this.shade, this.header, this.skinSelector, this.controls, this.topRow);
    this.refreshDifficulty(false);
  }

  public get isLeaving(): boolean {
    return this.leaving;
  }

  /** Lays the menu out for the screen. */
  public layout(width: number, height: number): void {
    this.viewWidth = width;
    const stage = Math.min(width, 450);
    const cx = width / 2;
    const topPad = Math.max(24, height * 0.05);
    this.header.position.set(cx, topPad);
    const right = (width + stage) / 2;
    const leftEdge = (width - stage) / 2;
    this.langButton.position.set(leftEdge + MARGIN + LANG_BUTTON_WIDTH / 2, topPad + 13);
    this.muteButton.position.set(right - 28, topPad + 14);
    this.playgroundButton.position.set(right - 104, topPad + 13);
    this.rankingsButton.position.set(leftEdge + MARGIN + LANG_BUTTON_WIDTH + 12 + 46, topPad + 13);
    this.controls.position.set(cx, height - 102);
    const uiScale = stage < 380 ? stage / 380 : 1;
    this.header.scale.set(uiScale);
    this.controls.scale.set(uiScale);
    this.fitTitle(stage);

    // Shaded bands keep the texts readable over the lab.
    this.shade.clear();
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const a = 0.78 * (1 - i / steps);
      this.shade.rect(0, (TOP_SHADE * i) / steps, width, TOP_SHADE / steps + 1).fill({ color: P.shade, alpha: a });
      this.shade
        .rect(0, height - (BOTTOM_SHADE * (i + 1)) / steps, width, BOTTOM_SHADE / steps + 1)
        .fill({ color: P.shade, alpha: 0.86 * (1 - i / steps) });
    }
  }

  /** Keeps the skin arrows around the hero (screen position). */
  public setHeroPosition(x: number, y: number): void {
    this.skinSelector.position.set(x, y);
  }

  /** Fades the menu in (on entering the scene). */
  public playIntro(): void {
    this.intro?.kill();
    this.intro = gsap.timeline();
    this.intro
      .from(this.header, { alpha: 0, y: '-=16', duration: 0.55, ease: 'power2.out' })
      .from(this.topRow, { alpha: 0, duration: 0.4 }, 0.1)
      .from(this.controls, { alpha: 0, y: '+=20', duration: 0.55, ease: 'power2.out' }, 0.2)
      .from(this.skinSelector, { alpha: 0, duration: 0.5 }, 0.35);
    this.ctaPulse = gsap.to(this.ctaGlow, { alpha: 0.55, duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    this.arrows.forEach((arrow, index) => {
      gsap.to(arrow, { alpha: 0.55, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: index * 0.7 });
    });
    // First launch on this device: ask who is playing before anything else.
    if (!getNickname()) void this.promptFirstName();
  }

  /** Taps the call to action from code (tests, keyboard). */
  public start(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.engine.audio.playSfx('ui_click');
    this.intro?.progress(1).kill();
    this.ctaPulse?.kill();
    this.eventMode = 'none';
    this.actions.start();
    gsap
      .timeline({ onComplete: () => (this.visible = false) })
      .to(this.cta.scale, { x: 1.06, y: 1.06, duration: 0.1, ease: 'power1.out' })
      .to(this.header, { alpha: 0, y: '-=24', duration: 0.4, ease: 'power2.in' }, 0.05)
      .to(this.topRow, { alpha: 0, duration: 0.3 }, 0.05)
      .to(this.skinSelector, { alpha: 0, duration: 0.25 }, 0.05)
      .to(this.controls, { alpha: 0, y: '+=30', duration: 0.4, ease: 'power2.in' }, 0.08)
      .to(this.shade, { alpha: 0, duration: 0.6, ease: 'power1.in' }, 0.1);
  }

  public override destroy(): void {
    this.intro?.kill();
    this.ctaPulse?.kill();
    killTweens([this.header, this.topRow, this.controls, this.skinSelector, this.shade, this.ctaGlow, this.cta.scale, ...this.arrows]);
    for (const arrow of this.arrows) gsap.killTweensOf(arrow.scale);
    super.destroy({ children: true });
  }

  private makeButton(target: Container, onTap: () => void): void {
    target.eventMode = 'static';
    target.cursor = 'pointer';
    target.on('pointertap', () => {
      if (!this.leaving) onTap();
    });
  }

  private createArrow(direction: -1 | 1): Container {
    const arrow = new Container();
    const chevron = new Container();
    chevron.scale.x = direction;
    const glyphShadow = new Graphics().poly(CHEVRON_POINTS).fill({ color: P.shade, alpha: 0.4 });
    glyphShadow.position.set(1.5, 1.5);
    chevron.addChild(
      glyphShadow,
      new Graphics().poly(CHEVRON_POINTS).fill({ color: P.chevron }).stroke({ width: 1, color: P.chevronLight, alpha: 0.6 }),
    );
    arrow.addChild(
      new Graphics().circle(0, 3, SKIN_ARROW_RADIUS).fill({ color: P.shade, alpha: 0.5 }),
      new Graphics().circle(0, 0, SKIN_ARROW_RADIUS).fill({ color: P.button, alpha: 0.9 }).stroke({ width: 1.5, color: P.arrowStroke, alpha: 0.5 }),
      chevron,
    );
    arrow.hitArea = new Circle(0, 0, SKIN_ARROW_RADIUS + 6);
    this.makeButton(arrow, () => {
      gsap.fromTo(arrow.scale, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.25, ease: 'back.out(2)' });
      this.engine.audio.playSfx('ui_click');
      cycleSelectedOctopusSkin(direction);
      this.skinName.text = getOctopusSkinName(getSelectedOctopusSkin());
      this.actions.skinChanged();
    });
    return arrow;
  }

  private nickLabel(): string {
    return `${t('nick_label')}: ${getNickname() ?? '—'}  •  ${t('nick_change')}`;
  }

  private async promptFirstName(): Promise<void> {
    const nick = await askNickname({ cancellable: false });
    if (nick && !this.destroyed) {
      setNickname(nick);
      this.nickButton.setLabel(this.nickLabel());
    }
  }

  /** "Change player": a name field over the menu; the progress and ranking follow the new name. */
  private async changeUser(): Promise<void> {
    if (this.leaving || this.changingUser) return;
    this.changingUser = true;
    this.engine.audio.playSfx('ui_click');
    try {
      const nick = await askNickname({ cancellable: true, initial: getNickname() });
      if (nick && !this.destroyed) {
        setNickname(nick);
        this.nickButton.setLabel(this.nickLabel());
      }
    } finally {
      this.changingUser = false;
    }
  }

  /** "Rankings": difficulty and level pickers over the menu (the levels come from the registry). */
  private async openRankings(): Promise<void> {
    if (this.leaving || this.rankingsOpen) return;
    this.rankingsOpen = true;
    this.engine.audio.playSfx('ui_click');
    try {
      const { LEVELS } = await import('../levels/registry');
      const levels = LEVELS.filter((l) => l.available).map((l) => ({ id: l.metadata.id, name: getLevelName(l.metadata.id, l.metadata.name) }));
      await openRankingsDialog({ levels, difficulty: this.engine.getDifficulty() });
    } finally {
      this.rankingsOpen = false;
    }
  }

  private openPlayground(): void {
    this.engine.audio.playSfx('ui_click');
    this.actions.playground();
  }

  private toggleLanguage(): void {
    this.engine.audio.playSfx('ui_click');
    this.langLabel.text = languageLabel(toggleLanguage());
    this.titleText.text = t('gameTitle');
    this.badgeText.text = t('start_badge');
    this.subtitleText.text = t('gameSubtitle');
    this.nickButton.setLabel(this.nickLabel());
    this.difficultyHeading.text = t('difficultyHeading');
    this.ctaLabel.text = t('startButton');
    this.playgroundButton.setLabel(t('testHero'));
    this.rankingsButton.setLabel(t('rankings_button'));
    this.controlsHint.text = t('controlsHint');
    this.skinName.text = getOctopusSkinName(getSelectedOctopusSkin());
    for (const pill of this.pills) pill.label.text = getDifficultyLabel(pill.id);
    this.difficultyDescription.text = getDifficultyDescription(this.engine.getDifficulty());
    this.fitTitle(Math.min(this.viewWidth, 450));
    this.actions.languageChanged();
  }

  private toggleMute(): void {
    this.engine.audio.setMuted(!this.engine.audio.getSettings().muted);
    this.engine.audio.playSfx('ui_click');
    this.drawMuteIcon();
  }

  private selectDifficulty(id: DifficultyId): void {
    this.engine.audio.playSfx('ui_click');
    this.engine.setDifficulty(id);
    this.refreshDifficulty(true);
  }

  private refreshDifficulty(animate: boolean): void {
    const active = this.engine.getDifficulty();
    for (const pill of this.pills) {
      const on = pill.id === active;
      pill.bg
        .clear()
        .roundRect(-PILL_WIDTH / 2, -PILL_HEIGHT / 2, PILL_WIDTH, PILL_HEIGHT, 20)
        .fill({ color: on ? P.pillOn : P.pillOff, alpha: on ? 0.95 : 0.8 })
        .stroke({ width: on ? 2 : 1.2, color: on ? P.pillOnStroke : P.pillOffStroke });
      pill.label.style.fill = on ? P.pillTextOn : P.pillTextOff;
      if (animate && on) gsap.fromTo(pill.container.scale, { x: 0.92, y: 0.92 }, { x: 1, y: 1, duration: 0.25, ease: 'back.out(2)' });
    }
    this.difficultyDescription.text = getDifficultyDescription(active);
  }

  private drawMuteIcon(): void {
    const muted = this.engine.audio.getSettings().muted;
    const color = muted ? P.muteOff : P.chevron;
    this.muteIcon.clear().poly([-7, -4, -3, -4, 2, -8, 2, 8, -3, 4, -7, 4]).fill({ color });
    if (muted) {
      this.muteIcon.moveTo(5, -4).lineTo(10, 4).moveTo(10, -4).lineTo(5, 4).stroke({ width: 2, color: P.muteCross });
    } else {
      this.muteIcon.arc(3, 0, 5, -0.7, 0.7).stroke({ width: 1.8, color }).arc(3, 0, 8.5, -0.7, 0.7).stroke({ width: 1.6, color, alpha: 0.7 });
    }
  }

  private fitTitle(stage: number): void {
    this.titleText.scale.set(1);
    const available = (stage - TITLE_MARGIN * 2) / this.header.scale.x;
    this.titleText.scale.set(Math.min(1, available / this.titleText.width));
  }
}
