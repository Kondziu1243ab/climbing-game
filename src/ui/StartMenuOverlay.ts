import type { TranslationKey } from '../i18n';
import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Circle, Color, Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';
import { START_MENU_PALETTE as P, UI_PALETTE } from '../art/palette';
import { DIFFICULTY_ORDER, type DifficultyId } from '../engine/difficulty';
import type { Engine } from '../engine/Engine';
import { getOctopusSkinName, getSelectedOctopusSkin, PLAYABLE_SKINS, type OctopusSkin, type SkinUnlock } from '../game/entities/skins';
import { syncCompletions } from '../online/completionSync';
import { loadProgress } from '../save/progress';
import { applySavedSkin, isSkinUnlocked, wearSkin } from '../save/skins';
import { getDifficultyDescription, getDifficultyLabel, getLanguage, getLevelName, t, toggleLanguage } from '../i18n';
import { UI_FONT } from '../app/fonts';
import { getNickname, setNickname } from '../save/profile';
import type { LevelId } from '../levels/types';
import { openLevelSelect } from './LevelSelectDialog';
import { askNickname } from './NickDialog';
import { openInstallDialog, openShareDialog } from './ShareDialog';
import { runsInstalled } from '../app/install';
import { openRankingsDialog } from './RankingsDialog';
import { GameLogo, LOGO_SIZE } from './GameLogo';
import { PillButton } from './PillButton';
import type { MenuFrame } from '../scenes/gameplay/GameplayCamera';

/** What the start menu says under a locked skin: what opens it. */
function lockHint(unlock: SkinUnlock): TranslationKey {
  if (unlock.by === 'hard') return 'skin_locked_hard';
  if (unlock.by === 'secrets') return 'skin_locked_secrets';
  return LEVEL_LOCK_HINTS[unlock.level];
}

const LEVEL_LOCK_HINTS: Record<LevelId, TranslationKey> = {
  'level1-laboratorium': 'skin_locked_level1',
  'level2-row-oceaniczny': 'skin_locked_level2',
  'level3-rafa': 'skin_locked_level3',
};

/** What the start menu asks of the level scene under it. */
export interface StartMenuActions {
  /** The menu's own level picked: the menu has started leaving, the prologue may begin. */
  start(): void;
  /** Another level picked on the level select. */
  playLevel(id: LevelId): void;
  /** The skin on show changed (the hero in the tank takes it); a locked one is a dark shape. */
  skinChanged(skin: OctopusSkin, locked: boolean): void;
}

interface DifficultyPill {
  id: DifficultyId;
  x: number;
  container: Container;
  label: Text;
}

/** Bottom panel (its own units, origin in the middle of its top edge). */
const PANEL_W = 372;
const PANEL_H = 216;
const TRACK = { y: 40, w: 340, h: 46 } as const;
const PILL_WIDTH = TRACK.w / DIFFICULTY_ORDER.length;
const CTA = { y: 154, w: 316, h: 62 } as const;
const MARGIN = 14;
const ICON_R = 19;
const LANG_BUTTON_WIDTH = 70;
/** Language, rankings and three round icons, 8 px apart. */
const TOP_ROW_W = LANG_BUTTON_WIDTH + 100 + 3 * ICON_R * 2 + 4 * 8;
/** Logo, then the player's name under it. */
const NICK_Y = LOGO_SIZE.h + 26;
const HEADER_H = NICK_Y + 16;
const SKIN_ARROW_RADIUS = 28;
/** The hero in the tank is drawn this much bigger than in the game. */
export const MENU_HERO_ZOOM = 1.5;
const CHEVRON_POINTS = [-4, -7, 5, 0, -4, 7];
/** The hero's name plate hangs this far below the floor line. */
const PLATE_DROP = 24;
const PLATE_MIN_W = 148;
/** Room between the plate's text and its rounded ends. */
const PLATE_PAD = 16;
/** Half of the drawn hero's width in the game (world px), for placing the arrows beside it. */
const HERO_HALF_W = 32;

function languageLabel(lang: string): string {
  return lang === 'en' ? '🇬🇧 EN' : '🇵🇱 PL';
}

/**
 * The start menu as a UI layer over the real Level 1 prologue (plan 03, O8): logo, skin choice
 * around the hero in the tank, difficulty, language, mute and the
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
  private readonly shareButton: Container;
  /** Gone once the game runs from its icon. */
  private readonly installButton: Container;
  private readonly langButton = new Container();
  private readonly langLabel: Text;
  private readonly nickButton: PillButton;
  private readonly rankingsButton: PillButton;
  private readonly logo = new GameLogo();
  private readonly plate = new Container();
  private readonly plateBack = new Graphics();
  private readonly skinName: Text;
  private readonly lockHint: Text;
  private readonly lock = new Graphics();
  private readonly lockBadge = new Container();
  /** The skin on show; the arrows browse it, only an unlocked one is put on. */
  private browsed: OctopusSkin;
  private readonly difficultyDescription: Text;
  private readonly pills: DifficultyPill[] = [];
  private readonly cta = new Container();
  private readonly ctaShine = new Graphics();
  private readonly highlight = new Graphics();
  private readonly gradients: FillGradient[] = [];
  private heroScale = 1;
  private readonly ctaLabel: Text;
  private leaving = false;
  private changingUser = false;
  private rankingsOpen = false;
  private windowOpen = false;
  private selectingLevel = false;
  private ctaPulse: gsap.core.Timeline | null = null;
  private intro: gsap.core.Timeline | null = null;

  constructor(
    private readonly engine: Engine,
    private readonly actions: StartMenuActions,
  ) {
    super();
    this.label = 'start-menu';
    this.eventMode = 'passive';

    // Header: the logo and the player's name
    // The player's name with the "change" option (no password; saved on this device).
    this.nickButton = new PillButton(this.nickLabel(), () => void this.changeUser(), { width: 220, height: 30, fontSize: 11.5 });
    this.nickButton.position.set(0, NICK_Y);
    this.nickButton.label = 'nick-button';
    this.header.addChild(this.logo, this.nickButton);

    // Top row: language and rankings (left), mute (right)
    this.langLabel = new Text({
      text: languageLabel(getLanguage()),
      style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '700', fill: P.badgeText, letterSpacing: 1.2 },
    });
    this.langLabel.anchor.set(0.5);
    this.langButton.addChild(
      new Graphics()
        .roundRect(-LANG_BUTTON_WIDTH / 2, -ICON_R, LANG_BUTTON_WIDTH, ICON_R * 2, ICON_R)
        .fill({ color: P.button, alpha: 0.85 })
        .stroke({ width: 1.3, color: P.buttonStroke }),
      this.langLabel,
    );
    this.makeButton(this.langButton, () => this.toggleLanguage());
    this.muteButton.addChild(
      new Graphics().circle(0, 0, ICON_R).fill({ color: P.button, alpha: 0.85 }).stroke({ width: 1.5, color: P.buttonStroke }),
      this.muteIcon,
    );
    this.drawMuteIcon();
    this.makeButton(this.muteButton, () => this.toggleMute());
    this.rankingsButton = new PillButton(t('rankings_button'), () => void this.openRankings(), { width: 100, height: ICON_R * 2, fontSize: 11 });
    this.rankingsButton.label = 'rankings-button';
    // Share: three joined dots. Install: an arrow down into a tray.
    this.shareButton = this.iconButton('share-button', (g) =>
      g.moveTo(6, -6).lineTo(-6, 0).lineTo(6, 6).stroke({ width: 2, color: P.chevron }).circle(6, -6, 3.4).circle(-6, 0, 3.4).circle(6, 6, 3.4).fill({ color: P.chevron }), openShareDialog);
    this.installButton = this.iconButton('install-button', (g) =>
      g.moveTo(0, -9).lineTo(0, 3).moveTo(-5, -2).lineTo(0, 3).lineTo(5, -2).moveTo(-8, 3).lineTo(-8, 8).lineTo(8, 8).lineTo(8, 3).stroke({ width: 2.2, color: P.chevron, cap: 'round', join: 'round' }), openInstallDialog);
    this.installButton.visible = !runsInstalled();
    this.topRow.addChild(this.langButton, this.rankingsButton, this.shareButton, this.installButton, this.muteButton);

    // Skin choice around the hero in the tank
    applySavedSkin();
    this.browsed = getSelectedOctopusSkin();
    this.logo.refreshSkin();
    this.skinName = new Text({
      text: getOctopusSkinName(getSelectedOctopusSkin()),
      style: { fontFamily: UI_FONT, fontSize: 14, fontWeight: '800', fill: P.badgeText, letterSpacing: 2.5 },
    });
    this.skinName.anchor.set(0.5);
    // The skin's name on a plate on the floor under the tank.
    this.plate.addChild(this.plateBack, this.skinName);
    // Under a locked skin: what opens it. Over it: a padlock.
    this.lockHint = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '700', fill: UI_PALETTE.gold, letterSpacing: 0.5 } });
    this.lockHint.anchor.set(0.5);
    this.plate.addChild(this.lockHint);
    this.fitPlate();
    this.lock
      .arc(0, -6, 9, Math.PI, 0)
      .lineTo(9, 0)
      .moveTo(-9, -6)
      .lineTo(-9, 0)
      .stroke({ width: 4.5, color: P.pillTextOff })
      .roundRect(-14, -2, 28, 21, 5)
      .fill({ color: P.pillTextOff })
      .circle(0, 6, 3.4)
      .rect(-1.6, 7, 3.2, 7)
      .fill({ color: P.shade });
    this.lockBadge.addChild(this.lock);
    this.lockBadge.visible = false;
    const left = this.createArrow(-1);
    const right = this.createArrow(1);
    this.arrows.push(left, right);
    this.skinSelector.addChild(left, right, this.plate, this.lockBadge);

    // Bottom panel: difficulty and the call to action
    const panel = new Graphics()
      .roundRect(-PANEL_W / 2, 0, PANEL_W, PANEL_H, 26)
      .fill({ color: P.panel, alpha: 0.88 })
      .stroke({ width: 1.5, color: P.panelStroke, alpha: 0.9, alignment: 1 })
      .roundRect(-TRACK.w / 2, TRACK.y - TRACK.h / 2, TRACK.w, TRACK.h, TRACK.h / 2)
      .fill({ color: P.track })
      .stroke({ width: 1, color: P.panelStroke, alpha: 0.7, alignment: 1 });
    this.highlight
      .roundRect(-PILL_WIDTH / 2 + 3, -TRACK.h / 2 + 3, PILL_WIDTH - 6, TRACK.h - 6, TRACK.h / 2 - 3)
      .fill({ color: P.pillOn })
      .stroke({ width: 1.5, color: P.pillOnStroke, alignment: 1 });
    this.controls.addChild(panel, this.highlight);
    DIFFICULTY_ORDER.forEach((id, index) => {
      const x = (index - (DIFFICULTY_ORDER.length - 1) / 2) * PILL_WIDTH;
      const container = new Container({ x, y: TRACK.y });
      container.hitArea = new Rectangle(-PILL_WIDTH / 2, -TRACK.h / 2, PILL_WIDTH, TRACK.h);
      const label = new Text({
        text: getDifficultyLabel(id),
        style: { fontFamily: UI_FONT, fontSize: 14, fontWeight: '700', fill: P.pillTextOff, letterSpacing: 0.8 },
      });
      label.anchor.set(0.5);
      container.addChild(label);
      this.makeButton(container, () => this.selectDifficulty(id));
      this.pills.push({ id, x, container, label });
      this.controls.addChild(container);
    });
    this.difficultyDescription = new Text({
      text: getDifficultyDescription(engine.getDifficulty()),
      style: { fontFamily: UI_FONT, fontSize: 13, fontWeight: '500', fill: UI_PALETTE.textSoft },
    });
    this.difficultyDescription.anchor.set(0.5);
    this.difficultyDescription.position.set(0, 87);

    // A thick button: dark lip, lit face, gloss and a shine that sweeps across it.
    const w = CTA.w;
    const h = CTA.h;
    const face = this.gradient([P.ctaTop, P.ctaBottom]);
    const mask = new Graphics().roundRect(-w / 2, -h / 2, w, h, h / 2).fill({ color: P.ctaShine });
    this.ctaShine.poly([-16, h / 2, 6, -h / 2, 40, -h / 2, 18, h / 2]).fill({ color: P.ctaShine, alpha: 0.35 });
    this.ctaShine.x = -w;
    this.ctaShine.mask = mask;
    this.ctaLabel = new Text({
      text: t('startButton'),
      style: { fontFamily: UI_FONT, fontSize: 26, fontWeight: '800', fill: P.ctaText, letterSpacing: 4 },
    });
    this.ctaLabel.anchor.set(0.5);
    this.cta.addChild(
      new Graphics().roundRect(-w / 2, -h / 2 + 6, w, h, h / 2).fill({ color: P.ctaLip }),
      new Graphics()
        .roundRect(-w / 2, -h / 2, w, h, h / 2)
        .fill(face)
        .stroke({ width: 2, color: P.ctaStroke, alpha: 0.9, alignment: 1 })
        .roundRect(-w / 2 + 20, -h / 2 + 5, w - 40, 10, 5)
        .fill({ color: P.ctaShine, alpha: 0.22 }),
      mask,
      this.ctaShine,
      this.ctaLabel,
    );
    this.cta.position.set(0, CTA.y);
    this.cta.label = 'start-cta';
    this.makeButton(this.cta, () => void this.chooseLevel());
    this.cta.on('pointerdown', () => void gsap.to(this.cta.scale, { x: 0.96, y: 0.96, duration: 0.08 }));
    for (const event of ['pointerup', 'pointerupoutside'] as const) this.cta.on(event, () => void gsap.to(this.cta.scale, { x: 1, y: 1, duration: 0.2, ease: 'back.out(3)' }));
    this.controls.addChild(this.difficultyDescription, this.cta);

    this.shade.eventMode = 'none';
    this.addChild(this.shade, this.header, this.skinSelector, this.controls, this.topRow);
    this.refreshDifficulty(false);
  }

  public get isLeaving(): boolean {
    return this.leaving;
  }

  /**
   * Lays the menu out and returns where the scene should put the hero's tank.
   * Portrait: logo, tank, panel from top to bottom. Landscape: the tank on the left, the rest on the right.
   * @param tank size of the tank (world px)
   */
  public layout(width: number, height: number, tank: { w: number; h: number }): MenuFrame {
    const wide = width > height;
    const top = Math.max(12, Math.min(34, height * 0.035));
    const rowY = top + ICON_R;
    const rowBottom = rowY + ICON_R;
    let frame: MenuFrame;
    let stage: number;
    let cx: number;
    if (wide) {
      stage = Math.min(width * 0.5, 460);
      cx = width - stage / 2 - Math.max(MARGIN, (width - 1100) / 2);
      const room = height - rowBottom - 20;
      const scale = Math.min(1.25, (stage - 16) / PANEL_W, room / (HEADER_H + PANEL_H + 12));
      this.header.scale.set(scale);
      this.controls.scale.set(scale);
      const used = (HEADER_H + PANEL_H + 12) * scale;
      const y = rowBottom + 8 + Math.max(0, (room - used) / 2);
      this.header.position.set(cx, y);
      this.controls.position.set(cx, y + (HEADER_H + 12) * scale);
      const left = cx - stage / 2;
      const floorY = height * 0.84;
      frame = { x: left / 2, floorY, scale: Math.min(2.9, (left * 0.8) / tank.w, (floorY - height * 0.1) / (tank.h + 24)) };
    } else {
      stage = Math.min(width, 480);
      cx = width / 2;
      const scale = Math.min(1.15, (stage - 20) / PANEL_W);
      // Short screens: a smaller logo leaves room for the hero.
      const headerScale = Math.min(scale, (height * 0.24) / HEADER_H);
      this.header.scale.set(headerScale);
      this.controls.scale.set(scale);
      this.header.position.set(cx, rowBottom + 14);
      const panelY = height - PANEL_H * scale - Math.max(14, height * 0.025);
      this.controls.position.set(cx, panelY);
      const headerBottom = this.header.y + HEADER_H * headerScale;
      const floorY = panelY - PLATE_DROP * 2 - 4;
      frame = { x: cx, floorY, scale: Math.min(3, (stage * 0.8) / tank.w, (floorY - headerBottom - 8) / (tank.h + 14)) };
    }
    this.heroScale = frame.scale;
    // Skin arrows stand by the tank's walls, clear of the hero and never off the screen.
    const beside = HERO_HALF_W * MENU_HERO_ZOOM * frame.scale + SKIN_ARROW_RADIUS;
    const reach = Math.min(Math.max(beside, (tank.w / 2) * frame.scale - SKIN_ARROW_RADIUS), frame.x - SKIN_ARROW_RADIUS - 4);
    this.arrows.forEach((arrow, i) => arrow.position.set(i ? reach : -reach, -14 * frame.scale));
    this.lockBadge.position.set(0, -14 * frame.scale);

    const right = wide ? width - MARGIN : cx + stage / 2 - MARGIN;
    // The whole row on a narrow screen too: it may start further left than the rest.
    const leftEdge = Math.max(4, Math.min(wide ? cx - stage / 2 + 8 : cx - stage / 2 + MARGIN, right - TOP_ROW_W));
    this.langButton.position.set(leftEdge + LANG_BUTTON_WIDTH / 2, rowY);
    this.rankingsButton.position.set(leftEdge + LANG_BUTTON_WIDTH + 8 + 50, rowY);
    const icons = [this.muteButton, ...(this.installButton.visible ? [this.installButton] : []), this.shareButton];
    icons.forEach((icon, i) => icon.position.set(right - ICON_R - i * (ICON_R * 2 + 8), rowY));

    this.drawShade(width, height, wide, wide ? cx - stage / 2 : this.controls.y);
    return frame;
  }

  /** Keeps the skin choice around the hero (screen position). */
  public setHeroPosition(x: number, y: number): void {
    this.skinSelector.position.set(x, y);
    // The hero's centre floats about a body's half above the floor.
    this.plate.y = 17 * this.heroScale + PLATE_DROP;
  }

  /** Shows the browsed skin: its name, or "???", the padlock and what opens it. */
  private showSkin(): void {
    const locked = !isSkinUnlocked(this.browsed, loadProgress());
    this.skinName.text = locked ? '???' : getOctopusSkinName(this.browsed);
    this.skinName.y = locked ? -7 : 0;
    this.lockHint.visible = this.lockBadge.visible = locked;
    this.lockHint.y = 8;
    if (locked) this.lockHint.text = t(lockHint(this.browsed.unlock!));
    this.fitPlate();
    this.logo.refreshSkin();
    this.actions.skinChanged(this.browsed, locked);
  }

  /** The plate grows with a long name or lock hint. */
  private fitPlate(): void {
    const text = Math.max(this.skinName.width, this.lockHint.visible ? this.lockHint.width : 0);
    const width = Math.max(PLATE_MIN_W, Math.ceil(text) + 2 * PLATE_PAD);
    // Two lines (a locked skin) need a taller plate.
    const height = this.lockHint.visible ? 36 : 28;
    this.plateBack
      .clear()
      .roundRect(-width / 2, -height / 2, width, height, 14)
      .fill({ color: P.badge, alpha: 0.94 })
      .stroke({ width: 1, color: P.arrowStroke, alpha: 0.45 });
  }

  /** Back to the worn skin (another player, or leaving while a locked one is on show). */
  private showWornSkin(): void {
    this.browsed = getSelectedOctopusSkin();
    this.showSkin();
  }

  /** The current player's skins: the saved choice, then what the ranking adds (another phone). */
  private refreshPlayerSkins(): void {
    applySavedSkin();
    this.showWornSkin();
    const nick = getNickname();
    if (!nick) return;
    syncCompletions().then(
      (synced) => {
        if (!synced || this.destroyed || this.leaving || getNickname() !== nick) return;
        applySavedSkin();
        this.showWornSkin();
      },
      () => {},
    );
  }

  /** Fades the menu in (on entering the scene). */
  public playIntro(): void {
    this.intro?.kill();
    this.intro = gsap.timeline();
    this.intro
      .from(this.logo.scale, { x: 0.8, y: 0.8, duration: 0.7, ease: 'back.out(1.8)' })
      .from(this.header, { alpha: 0, duration: 0.4 }, 0)
      .from(this.topRow, { alpha: 0, duration: 0.4 }, 0.15)
      .from(this.controls, { alpha: 0, y: '+=40', duration: 0.6, ease: 'power3.out' }, 0.2)
      .from(this.skinSelector, { alpha: 0, duration: 0.5 }, 0.4);
    if (!prefersReducedMotion()) {
      this.ctaPulse = gsap
        .timeline({ repeat: -1, delay: 1, repeatDelay: 2.4 })
        .fromTo(this.ctaShine, { x: -CTA.w * 0.65 }, { x: CTA.w * 0.65, duration: 0.8, ease: 'power1.inOut' });
    }
    this.arrows.forEach((arrow, index) => {
      gsap.to(arrow, { alpha: 0.55, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: index * 0.7 });
    });
    // First launch on this device: ask who is playing before anything else.
    if (!getNickname()) void this.promptFirstName();
    else this.refreshPlayerSkins();
  }

  /** "Start": the level select over the menu; closing it stays in the menu. */
  private async chooseLevel(): Promise<void> {
    if (this.leaving || this.selectingLevel) return;
    this.selectingLevel = true;
    this.engine.audio.playSfx('ui_click');
    try {
      const { LEVELS } = await import('../levels/registry');
      const id = await openLevelSelect({ levels: LEVELS, difficulty: this.engine.getDifficulty() });
      if (!id || this.destroyed) return;
      // The first level is the one the menu lies over.
      if (id === LEVELS[0].metadata.id) return this.start();
      this.leaving = true;
      this.eventMode = 'none';
      this.engine.audio.playSfx('ui_click');
      this.actions.playLevel(id);
    } finally {
      this.selectingLevel = false;
    }
  }

  /** Leaves the menu into its own level (also a test hook). */
  public start(): void {
    if (this.leaving) return;
    this.showWornSkin();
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
    killTweens([this.header, this.topRow, this.controls, this.skinSelector, this.shade, this.ctaShine, this.highlight, this.logo.scale, this.cta.scale, ...this.arrows]);
    for (const arrow of this.arrows) gsap.killTweensOf(arrow.scale);
    this.logo.destroy();
    super.destroy({ children: true });
    for (const gradient of this.gradients) gradient.destroy();
  }

  /** Vertical gradient of a shape, top to bottom; colours with alpha as `rgba` strings. */
  private gradient(colors: readonly (number | string)[]): FillGradient {
    const gradient = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 0, y: 1 }, colorStops: colors.map((color, i) => ({ offset: i / (colors.length - 1), color })) });
    this.gradients.push(gradient);
    return gradient;
  }

  /** Smooth dark bands behind the texts keep them readable over the lab. */
  private drawShade(width: number, height: number, wide: boolean, edge: number): void {
    while (this.gradients.length > 1) this.gradients.pop()!.destroy();
    const dark = (alpha: number) => new Color(P.shade).setAlpha(alpha).toRgbaString();
    this.shade.clear();
    if (wide) {
      const side = new FillGradient({ type: 'linear', start: { x: 0, y: 0 }, end: { x: 1, y: 0 }, colorStops: [{ offset: 0, color: dark(0) }, { offset: 0.35, color: dark(0.72) }, { offset: 1, color: dark(0.86) }] });
      this.gradients.push(side);
      const x = Math.max(0, edge - 90);
      this.shade.rect(x, 0, width - x, height).fill(side);
      return;
    }
    this.shade.rect(0, 0, width, height * 0.36).fill(this.gradient([dark(0.86), dark(0.6), dark(0)]));
    this.shade.rect(0, edge - 70, width, height - edge + 70).fill(this.gradient([dark(0), dark(0.8), dark(0.92)]));
  }

  /** A round button of the top row that opens a window over the menu. */
  private iconButton(label: string, draw: (g: Graphics) => Graphics, open: () => Promise<void>): Container {
    const button = new Container({ label });
    button.addChild(new Graphics().circle(0, 0, ICON_R).fill({ color: P.button, alpha: 0.85 }).stroke({ width: 1.5, color: P.buttonStroke }), draw(new Graphics()));
    this.makeButton(button, () => {
      if (this.windowOpen) return;
      this.windowOpen = true;
      this.engine.audio.playSfx('ui_click');
      void open().finally(() => (this.windowOpen = false));
    });
    return button;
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
    chevron.scale.set(direction * 1.6, 1.6);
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
      const count = PLAYABLE_SKINS.length;
      this.browsed = PLAYABLE_SKINS[(PLAYABLE_SKINS.indexOf(this.browsed) + direction + count) % count];
      if (isSkinUnlocked(this.browsed, loadProgress())) wearSkin(this.browsed.id);
      this.showSkin();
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
      this.refreshPlayerSkins();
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
        this.refreshPlayerSkins();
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

  private toggleLanguage(): void {
    this.engine.audio.playSfx('ui_click');
    this.langLabel.text = languageLabel(toggleLanguage());
    this.logo.refreshText();
    this.nickButton.setLabel(this.nickLabel());
    this.ctaLabel.text = t('startButton');
    this.rankingsButton.setLabel(t('rankings_button'));
    this.showSkin();
    for (const pill of this.pills) pill.label.text = getDifficultyLabel(pill.id);
    this.difficultyDescription.text = getDifficultyDescription(this.engine.getDifficulty());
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
      pill.label.style.fill = on ? P.pillTextOn : P.pillTextOff;
      if (!on) continue;
      gsap.killTweensOf(this.highlight);
      this.highlight.y = TRACK.y;
      if (animate) gsap.to(this.highlight, { x: pill.x, duration: 0.28, ease: 'back.out(1.4)' });
      else this.highlight.x = pill.x;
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
}
