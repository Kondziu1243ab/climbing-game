import gsap from 'gsap';
import { killTweens } from '../../anim/killTweens';
import { Color, FillGradient, Graphics, Text } from 'pixi.js';
import { prefersReducedMotion } from '../../anim/motion';
import { UI_PALETTE } from '../../art/palette';
import { nextQuality } from '../../art/quality';
import { UI_FONT } from '../../app/fonts';
import type { Engine } from '../../engine/Engine';
import { canVibrate, setVibration, vibrate, vibrationEnabled } from '../../engine/haptics';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { t } from '../../i18n';
import type { Vec2 } from '../../physics/types';
import { Hud } from '../../ui/Hud';
import type { GhostSettings } from '../../save/ghosts';
import { PausePanel } from '../../ui/PausePanel';
import { PillButton } from '../../ui/PillButton';
import { TipBubble, type TipIllustration } from '../../ui/TipBubble';
import { SectionCard, ToastStack, type ToastIcon } from '../../ui/Toasts';

/** What the chrome needs from the scene it sits in. */
export interface ChromeHooks {
  /** Text of the top-left button. */
  backLabel(): string;
  /** Hint at the bottom of the screen (re-read on setting and language changes). */
  hintText(): string;
  /** The section line under the depth counter. */
  sectionLabel(): string;
  /** The pause panel's "main menu". */
  mainMenu(): void;
  /** The pause panel's graphics switch: toggles the look, returns the new label key's mode. */
  toggleGraphics(): void;
  ghosts(): GhostSettings | null;
  setGhosts(settings: GhostSettings): void;
  graphicsLabel(): string;
  /** World position → screen position (for the tip's pointer). */
  worldToGlobal(p: Vec2): Vec2;
}

/** A tip waiting to open: it points at a world position or at a screen element. */
interface PendingTip {
  text: string;
  world: Vec2 | null;
  screen: (() => Vec2) | null;
  illustration: TipIllustration | null;
}

/**
 * The screen-space interface of a gameplay scene: HUD and its shade, the pause button and panel,
 * the restart button, the hint, centred messages, toasts, section cards and the freeze-frame tip.
 */
export class GameplayChrome {
  public readonly hud: Hud;
  public readonly hudBg = new Graphics();
  public readonly backButton: PillButton;
  public readonly restartButton: PillButton;
  public readonly sectionCard = new SectionCard();
  public readonly toasts = new ToastStack();
  /** Freeze-frame tip with a speech bubble (see `showTip`). */
  public readonly tip = new TipBubble();
  /** Pause and settings (O7): opened by the top-left button or Escape. */
  public readonly pausePanel: PausePanel;
  public readonly hintText = new Text({
    text: '',
    style: { fontFamily: UI_FONT, fontSize: 12, fontWeight: '600', fill: UI_PALETTE.textMuted, align: 'center', wordWrap: true, wordWrapWidth: 340 },
  });
  public readonly messageText = new Text({
    text: '',
    style: { fontFamily: UI_FONT, fontSize: 20, fontWeight: '800', fill: UI_PALETTE.text, align: 'center', stroke: { color: UI_PALETTE.panel, width: 4 }, wordWrap: true, wordWrapWidth: 380 },
  });

  private tipTarget: Vec2 | null = null;
  private tipScreen: (() => Vec2) | null = null;
  private readonly queuedTips: PendingTip[] = [];
  private hintVisible = true;
  /** `performance.now()` until which a sticky message (failure) keeps the message line. */
  private stickyMessageUntil = 0;

  constructor(
    private readonly engine: Engine,
    private readonly runtime: GameplayRuntime,
    private readonly hooks: ChromeHooks,
  ) {
    this.hud = new Hud(runtime.player.maxHp, engine.textures);
    this.backButton = new PillButton(hooks.backLabel(), () => this.openPause(), { width: 84, height: 30, fontSize: 11 });
    // On phones there is no R key: a way out of any dead end.
    this.restartButton = new PillButton('↻', () => runtime.respawn(), { width: 40, height: 30, fontSize: 15 });
    this.pausePanel = new PausePanel({
      resume: () => this.closePause(),
      mainMenu: () => {
        this.closePause();
        hooks.mainMenu();
      },
      getMusic: () => engine.audio.getSettings().musicVolume,
      setMusic: (v) => engine.audio.setMusicVolume(v),
      getSfx: () => engine.audio.getSettings().sfxVolume,
      setSfx: (v) => engine.audio.setSfxVolume(v),
      getMuted: () => engine.audio.getSettings().muted,
      setMuted: (m) => engine.audio.setMuted(m),
      getVibration: () => (canVibrate() ? vibrationEnabled() : null),
      setVibration: (on) => {
        setVibration(on);
        vibrate(30);
      },
      qualityLabel: () => t(`quality_${engine.getQuality()}`),
      nextQuality: () => engine.setQuality(nextQuality(engine.getQuality())),
      getGhosts: () => hooks.ghosts(),
      setGhosts: (settings) => hooks.setGhosts(settings),
      graphicsLabel: () => hooks.graphicsLabel(),
      toggleGraphics: () => hooks.toggleGraphics(),
    });
  }

  /** Shows or hides the HUD and the top buttons (faded under the start menu, O8). */
  public setAlpha(alpha: number): void {
    for (const item of [this.hudBg, this.hud, this.backButton, this.restartButton]) {
      item.alpha = alpha;
      item.visible = alpha > 0.01;
    }
    this.hintText.visible = alpha > 0.5;
  }

  public openPause(): void {
    if (this.pausePanel.isOpen) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.input.cancelDrag();
    this.pausePanel.open();
    this.runtime.paused = true;
    this.engine.audio.setMuffle(0.15);
  }

  public closePause(): void {
    if (!this.pausePanel.isOpen) return;
    this.engine.audio.playSfx('ui_back');
    this.pausePanel.close();
    // A freeze-frame tip keeps the world paused on its own.
    if (!this.tip.isOpen) this.runtime.paused = false;
    this.engine.audio.setMuffle(1);
  }

  /** A toast under the HUD (O3): checkpoint, blinded sensor. */
  public showToast(icon: ToastIcon, text: string, duration?: number): void {
    this.toasts.show(icon, text, prefersReducedMotion(), duration);
  }

  public showHint(): void {
    this.hintVisible = true;
    gsap.killTweensOf(this.hintText);
    this.hintText.alpha = 1;
  }

  public hideHint(): void {
    if (!this.hintVisible) return;
    this.hintVisible = false;
    gsap.to(this.hintText, { alpha: 0, duration: 0.6, delay: 1.5 });
  }

  /**
   * Shows a centred message. A `sticky` one (failures) stays readable through the restart: other
   * messages wait until it is gone instead of replacing it (R2 playtest: "the text vanishes at once").
   */
  public showMessage(text: string, color: number, duration = 1.2, sticky = false): void {
    const now = performance.now();
    if (!sticky && now < this.stickyMessageUntil) return;
    if (sticky) this.stickyMessageUntil = now + (duration + 0.2) * 1000;
    this.messageText.text = text;
    this.messageText.style.fill = color;
    gsap.killTweensOf(this.messageText);
    gsap.fromTo(this.messageText, { alpha: 0 }, { alpha: 1, duration: 0.15 });
    gsap.to(this.messageText, { alpha: 0, duration: 0.4, delay: duration });
  }

  /**
   * Freezes the game and points a speech bubble at a world position until the player taps.
   * The script, hazards and physics are all paused meanwhile.
   */
  public showTip(text: string, worldTarget: Vec2, illustration: TipIllustration | null = null): void {
    this.openTip({ text, world: worldTarget, screen: null, illustration });
  }

  /**
   * Like `showTip`, but the ring and tail point at a screen element (e.g. the restart button);
   * `screenTarget` is read every frame, so it follows a relayout.
   */
  public showUiTip(text: string, screenTarget: () => Vec2): void {
    this.openTip({ text, world: null, screen: screenTarget, illustration: null });
  }

  /** Tips never overlap: one asked for while another is open waits and opens when that one is closed. */
  private openTip(req: PendingTip): void {
    if (this.tip.isOpen) {
      this.queuedTips.push(req);
      return;
    }
    this.engine.input.cancelDrag();
    this.tipTarget = req.world;
    this.tipScreen = req.screen;
    this.runtime.paused = true;
    this.tip.setTarget(req.screen ? req.screen() : this.hooks.worldToGlobal(req.world as Vec2));
    this.tip.show(
      req.text,
      () => {
        this.tipTarget = null;
        this.tipScreen = null;
        const next = this.queuedTips.shift();
        if (next) this.openTip(next);
        else this.runtime.paused = false;
      },
      req.illustration,
    );
  }

  /** A script restart: an open tip closes and the world runs again. */
  public dismissTipForRestart(): void {
    this.queuedTips.length = 0;
    if (!this.tip.isOpen) return;
    this.tip.dismiss(true);
    this.tipTarget = null;
    this.tipScreen = null;
    this.runtime.paused = false;
  }

  /** Per frame: the open tip's pointer follows its target (world position or screen element). */
  public update(): void {
    if (!this.tip.isOpen) return;
    if (this.tipScreen) this.tip.setTarget(this.tipScreen());
    else if (this.tipTarget) this.tip.setTarget(this.hooks.worldToGlobal(this.tipTarget));
  }

  /** Re-reads texts that depend on settings or language. */
  public refreshTexts(): void {
    this.backButton.setLabel(this.hooks.backLabel());
    this.hud.setDepthLabel(t('hud_depth'));
    this.hud.setSection(this.hooks.sectionLabel());
    if (this.pausePanel.isOpen) this.pausePanel.refresh();
    const hint = this.hooks.hintText();
    if (hint !== this.hintText.text) {
      this.hintText.text = hint;
      if (hint) this.showHint();
    }
  }

  /** Prepares the text objects before the scene adds them. */
  public prepare(): void {
    this.messageText.anchor.set(0.5);
    this.messageText.alpha = 0;
    this.hintText.anchor.set(0.5, 1);
  }

  /** Lays everything out; returns the screen Y below the HUD bar (for subclass UI). */
  public layout(width: number, height: number): number {
    const top = Math.max(10, height * 0.015);
    const hudBottom = top + 74;
    // A soft shade fading out under the HUD row instead of a solid band: the world stays visible.
    const shade = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: new Color(UI_PALETTE.pill).setAlpha(0.6) },
        { offset: 0.7, color: new Color(UI_PALETTE.pill).setAlpha(0.3) },
        { offset: 1, color: new Color(UI_PALETTE.pill).setAlpha(0) },
      ],
    });
    this.hudBg.clear().rect(0, 0, width, hudBottom + 26).fill(shade);
    this.hud.layout(width, height, top);
    this.toasts.layout(width, hudBottom + 34);
    this.sectionCard.layout(width, height * 0.28);
    this.backButton.position.set(52, top + 16);
    this.tip.layout(width, height);
    this.pausePanel.layout(width, height);
    this.restartButton.position.set(52 + 42 + 8 + 20, top + 16);
    this.hintText.style.wordWrapWidth = Math.min(width - 24, 520);
    this.hintText.position.set(width / 2, height - 10);
    this.messageText.position.set(width / 2, height * 0.38);
    this.messageText.style.wordWrapWidth = Math.min(width - 32, 520);
    return hudBottom;
  }

  /** Top of the HUD row (the debug panel hangs under it). */
  public static topFor(height: number): number {
    return Math.max(10, height * 0.015);
  }

  public stopTweens(): void {
    killTweens([this.messageText, this.hintText]);
  }

  public destroy(): void {
    this.toasts.clear();
    this.sectionCard.hide();
    this.hud.destroy();
  }
}
