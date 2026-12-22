import gsap from 'gsap';
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { UI_PALETTE as P } from '../art/palette';
import { DEBUG_TOOLS } from '../devtools/flags';
import { t } from '../i18n';
import { PillButton } from './PillButton';
import { UI_FONT } from '../app/fonts';

const FONT = UI_FONT;
const ROW_H = 40;
const GAP = 10;
/** Volume steps of the − / + buttons. */
const STEP = 0.1;

/** What the pause panel reads and changes (the scene wires it to the engine). */
export interface PauseActions {
  resume(): void;
  mainMenu(): void;
  getMusic(): number;
  setMusic(v: number): void;
  getSfx(): number;
  setSfx(v: number): void;
  getMuted(): boolean;
  setMuted(muted: boolean): void;
  /** null = the device cannot vibrate (row hidden). */
  getVibration(): boolean | null;
  setVibration(on: boolean): void;
  /** Label of the current quality preset; `nextQuality` cycles it. */
  qualityLabel(): string;
  nextQuality(): void;
  /** Which recorded runs are shown; null = none here (row hidden). */
  getGhosts(): { own: boolean; leader: boolean } | null;
  setGhosts(settings: { own: boolean; leader: boolean }): void;
  /** Label of the graphic mode; `toggleGraphics` switches Basic / Target. */
  graphicsLabel(): string;
  toggleGraphics(): void;
}

interface Stepper {
  label: Text;
  value: Text;
  minus: PillButton;
  plus: PillButton;
}

/**
 * Pause and settings (plan 03, O7): music and effects volume, mute, vibrations, graphics quality,
 * the graphic mode (debug builds only) and the way out to the menu. No inverted aiming (review decision, §7). UI layer;
 * covers the scene and swallows its input while open.
 */
export class PausePanel extends Container {
  private readonly shade = new Graphics();
  /** Everything but the shade: shrunk as one when the screen is too low for it (a phone lying). */
  private readonly body = new Container();
  private readonly ownGhostButton: PillButton;
  private readonly leaderGhostButton: PillButton;
  private readonly card = new Graphics();
  private readonly title = new Text({ text: '', style: { fontFamily: FONT, fontSize: 22, fontWeight: '900', fill: P.text, letterSpacing: 3 } });
  private readonly resumeButton: PillButton;
  private readonly menuButton: PillButton;
  private readonly music: Stepper;
  private readonly sfx: Stepper;
  private readonly muteButton: PillButton;
  private readonly vibrationButton: PillButton;
  private readonly qualityButton: PillButton;
  private readonly graphicsButton: PillButton;
  private readonly hit = new Rectangle(0, 0, 1, 1);
  private w = 1;
  private h = 1;

  constructor(private readonly actions: PauseActions) {
    super({ label: 'pause-panel' });
    const tap = (fn: () => void) => () => {
      fn();
      this.refresh();
    };
    this.resumeButton = new PillButton('', tap(() => actions.resume()), { width: 240, height: 50, fontSize: 16 });
    this.resumeButton.setActive(true);
    this.menuButton = new PillButton('', () => actions.mainMenu(), { width: 240, height: ROW_H, fontSize: 13 });
    this.music = this.stepper(() => actions.getMusic(), (v) => actions.setMusic(v));
    this.sfx = this.stepper(() => actions.getSfx(), (v) => actions.setSfx(v));
    this.muteButton = new PillButton('', tap(() => actions.setMuted(!actions.getMuted())), { width: 240, height: ROW_H, fontSize: 13 });
    this.vibrationButton = new PillButton('', tap(() => actions.setVibration(!actions.getVibration())), { width: 240, height: ROW_H, fontSize: 13 });
    this.qualityButton = new PillButton('', tap(() => actions.nextQuality()), { width: 240, height: ROW_H, fontSize: 13 });
    this.graphicsButton = new PillButton('', tap(() => actions.toggleGraphics()), { width: 240, height: ROW_H, fontSize: 13 });
    this.graphicsButton.visible = DEBUG_TOOLS;
    const ghost = (key: 'own' | 'leader') =>
      new PillButton('', tap(() => {
        const now = actions.getGhosts();
        if (now) actions.setGhosts({ ...now, [key]: !now[key] });
      }), { width: 116, height: ROW_H, fontSize: 12 });
    this.ownGhostButton = ghost('own');
    this.leaderGhostButton = ghost('leader');
    this.title.anchor.set(0.5);
    this.body.addChild(
      this.card,
      this.title,
      this.resumeButton,
      ...[this.music, this.sfx].flatMap((s) => [s.label, s.value, s.minus, s.plus]),
      this.muteButton,
      this.vibrationButton,
      this.qualityButton,
      this.graphicsButton,
      this.ownGhostButton,
      this.leaderGhostButton,
      this.menuButton,
    );
    this.addChild(this.shade, this.body);
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  public get isOpen(): boolean {
    return this.visible;
  }

  public open(): void {
    this.refresh();
    this.visible = true;
    this.layout(this.w, this.h);
    gsap.killTweensOf(this);
    gsap.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.2 });
  }

  public close(): void {
    gsap.killTweensOf(this);
    this.visible = false;
  }

  public refresh(): void {
    const a = this.actions;
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    this.title.text = t('hud_pause');
    this.resumeButton.setLabel(t('hud_resume'));
    this.menuButton.setLabel(t('hud_mainMenu'));
    this.music.label.text = t('setting_music').toUpperCase();
    this.music.value.text = pct(a.getMusic());
    this.sfx.label.text = t('setting_sfx').toUpperCase();
    this.sfx.value.text = pct(a.getSfx());
    this.muteButton.setLabel(`${t('settingSound')}: ${a.getMuted() ? t('soundOffShort') : t('soundOnShort')}`);
    const vib = a.getVibration();
    this.vibrationButton.visible = vib !== null;
    if (vib !== null) this.vibrationButton.setLabel(`${t('setting_vibration')}: ${vib ? t('soundOnShort') : t('soundOffShort')}`);
    this.qualityButton.setLabel(`${t('setting_quality')}: ${a.qualityLabel()}`);
    this.graphicsButton.setLabel(`${t('settingGraphics')}: ${a.graphicsLabel()}`);
    const ghosts = a.getGhosts();
    this.ownGhostButton.visible = this.leaderGhostButton.visible = ghosts !== null;
    if (ghosts) {
      this.ownGhostButton.setLabel(t('ghost_own'));
      this.ownGhostButton.setActive(ghosts.own);
      this.leaderGhostButton.setLabel(t('ghost_leader'));
      this.leaderGhostButton.setActive(ghosts.leader);
    }
  }

  public layout(width: number, height: number): void {
    this.w = width;
    this.h = height;
    this.hit.width = width;
    this.hit.height = height;
    this.shade.clear().rect(0, 0, width, height).fill({ color: P.panel, alpha: 0.7 });
    const cx = width / 2;
    const rows = 6 + (this.vibrationButton.visible ? 1 : 0) + (this.graphicsButton.visible ? 1 : 0) + (this.ownGhostButton.visible ? 1 : 0);
    const cardH = 60 + rows * (ROW_H + GAP) + 30;
    const cardW = Math.min(320, width - 24);
    const scale = Math.min(1, (height - 16) / cardH);
    const top = (height - cardH) / 2;
    this.body.pivot.set(cx, height / 2);
    this.body.position.set(cx, height / 2);
    this.body.scale.set(scale);
    this.card.clear().roundRect(cx - cardW / 2, top, cardW, cardH, 18).fill({ color: P.panel, alpha: 0.94 }).stroke({ width: 1.5, color: P.pillStroke, alpha: 0.4 });
    this.title.position.set(cx, top + 32);
    let y = top + 70;
    const row = (fn: (y: number) => void, h = ROW_H) => {
      fn(y + h / 2);
      y += h + GAP;
    };
    row((ry) => this.resumeButton.position.set(cx, ry), 50);
    for (const s of [this.music, this.sfx]) {
      row((ry) => {
        s.label.position.set(cx - 110, ry);
        s.minus.position.set(cx + 22, ry);
        s.value.position.set(cx + 66, ry);
        s.plus.position.set(cx + 110, ry);
      });
    }
    row((ry) => this.muteButton.position.set(cx, ry));
    if (this.vibrationButton.visible) row((ry) => this.vibrationButton.position.set(cx, ry));
    row((ry) => this.qualityButton.position.set(cx, ry));
    if (this.graphicsButton.visible) row((ry) => this.graphicsButton.position.set(cx, ry));
    if (this.ownGhostButton.visible) {
      row((ry) => {
        this.ownGhostButton.position.set(cx - 62, ry);
        this.leaderGhostButton.position.set(cx + 62, ry);
      });
    }
    row((ry) => this.menuButton.position.set(cx, ry));
  }

  public override destroy(): void {
    gsap.killTweensOf(this);
    super.destroy({ children: true });
  }

  private stepper(get: () => number, set: (v: number) => void): Stepper {
    const label = new Text({ text: '', style: { fontFamily: FONT, fontSize: 12, fontWeight: '800', fill: P.textMuted, letterSpacing: 1 } });
    label.anchor.set(0, 0.5);
    const value = new Text({ text: '', style: { fontFamily: FONT, fontSize: 15, fontWeight: '800', fill: P.text } });
    value.anchor.set(0.5);
    const change = (d: number) => () => {
      set(Math.round(Math.min(1, Math.max(0, get() + d)) * 10) / 10);
      this.refresh();
    };
    const minus = new PillButton('−', change(-STEP), { width: 40, height: ROW_H - 4, fontSize: 18 });
    const plus = new PillButton('+', change(STEP), { width: 40, height: ROW_H - 4, fontSize: 18 });
    return { label, value, minus, plus };
  }
}
