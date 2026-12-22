import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { UI_PALETTE as P } from '../art/palette';
import { t } from '../i18n';
import { ROUTE_STAGES, routeFraction } from '../levels/stageDepths';
import { PillButton } from './PillButton';
import { UI_FONT } from '../app/fonts';

const FONT = UI_FONT;
/** Height of the title's place at the top of the card (px). */
const TITLE_BAND = 56;

export interface FailSummary {
  title: string;
  /** Depth reached (m). */
  depth: number;
  section: string;
  /** Index of the stage in play order. */
  stage: number;
  /** The stage's span on the route (m): its bottom (deeper) and top. */
  stageBottom: number;
  stageTop: number;
  /** Checkpoint depths of the stage (m), and the one the retry starts from. */
  checkpoints: readonly number[];
  activeCheckpoint: number;
}

/**
 * Failure screen (plan 03, O5; design "ekran porażki"): over the dimmed, blurred frame a card with
 * a cause-dependent header, the depth reached and the section, and a vertical bar of the whole
 * route (three equal stages) with the stage blown up beside it (checkpoints, the spot of the failure).
 * "Try again" in the thumb zone, "Main menu" secondary. UI layer, global GSAP timeline.
 */
export class FailOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly card = new Graphics();
  private readonly route = new Graphics();
  private readonly title = new Text({ text: '', style: { fontFamily: FONT, fontSize: 26, fontWeight: '900', fill: P.danger, align: 'center', letterSpacing: 1 } });
  private readonly depthText = new Text({ text: '', style: { fontFamily: FONT, fontSize: 34, fontWeight: '900', fill: P.text } });
  private readonly sectionText = new Text({ text: '', style: { fontFamily: FONT, fontSize: 12, fontWeight: '700', fill: P.textMuted, letterSpacing: 1.5 } });
  private readonly labels: Text[] = [];
  private readonly retryButton: PillButton;
  private readonly menuButton: PillButton;
  private readonly hit = new Rectangle(0, 0, 1, 1);
  private summary: FailSummary | null = null;
  private readonly reveal = { k: 0 };
  private w = 1;
  private h = 1;

  constructor(onRetry: () => void, onMenu: () => void) {
    super({ label: 'fail-overlay' });
    this.retryButton = new PillButton('', onRetry, { width: 230, height: 52, fontSize: 16 });
    this.menuButton = new PillButton('', onMenu, { width: 160, height: 36, fontSize: 12 });
    this.title.anchor.set(0.5);
    this.depthText.anchor.set(1, 0.5);
    this.sectionText.anchor.set(1, 0.5);
    // The main call to action stands out (filled).
    this.retryButton.setActive(true);
    this.addChild(this.shade, this.card, this.route, this.title, this.depthText, this.sectionText, this.retryButton, this.menuButton);
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  public get isOpen(): boolean {
    return this.visible;
  }

  public show(summary: FailSummary, reduced: boolean): void {
    this.summary = summary;
    // Read here, not when built: the language can change in the start menu in between.
    this.retryButton.setLabel(t('fail_retry'));
    this.menuButton.setLabel(t('hud_mainMenu'));
    this.title.text = summary.title;
    this.depthText.text = `${Math.round(summary.depth)} m`;
    this.sectionText.text = summary.section;
    this.visible = true;
    this.layout(this.w, this.h);
    killTweens([this, this.reveal, this.retryButton.scale]);
    gsap.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.35, ease: 'power1.out' });
    // The route bar fills up to the spot reached ("so close!").
    if (reduced) this.reveal.k = 1;
    else gsap.fromTo(this.reveal, { k: 0 }, { k: 1, duration: 0.9, delay: 0.25, ease: 'power2.out', onUpdate: () => this.drawRoute() });
    this.drawRoute();
  }

  public hide(): void {
    killTweens([this, this.reveal]);
    this.visible = false;
  }

  public layout(width: number, height: number): void {
    this.w = width;
    this.h = height;
    this.hit.width = width;
    this.hit.height = height;
    this.shade.clear().rect(0, 0, width, height).fill({ color: P.panel, alpha: 0.6 });
    const { cardW, cardH, top } = this.cardBox();
    const cx = width / 2;
    this.card.clear().roundRect(cx - cardW / 2, top, cardW, cardH, 18).fill({ color: P.panel, alpha: 0.9 }).stroke({ width: 2, color: P.danger, alpha: 0.55 });
    this.title.style.wordWrap = true;
    this.title.style.wordWrapWidth = cardW - 32;
    // A long reason shrinks to the band above the route bars.
    this.title.scale.set(1);
    this.title.scale.set(Math.min(1, TITLE_BAND / this.title.height));
    this.title.position.set(cx, top + 8 + TITLE_BAND / 2);
    this.depthText.position.set(cx + cardW / 2 - 22, top + 100);
    this.sectionText.position.set(cx + cardW / 2 - 22, top + 132);
    // Thumb zone: the main action low on the screen.
    this.retryButton.position.set(cx, height - 120);
    this.menuButton.position.set(cx, height - 60);
    this.drawRoute();
  }

  private cardBox(): { cardW: number; cardH: number; top: number } {
    const cardH = Math.min(440, this.h - 220);
    return { cardW: Math.min(360, this.w - 28), cardH, top: Math.max(70, this.h * 0.42 - cardH / 2) };
  }

  public override destroy(): void {
    killTweens([this, this.reveal]);
    super.destroy({ children: true });
  }

  /**
   * Two bars inside the card: the whole route (left, every stage an equal part) with the stage's span marked, and
   * the stage blown up (right) with its checkpoints and the spot of the failure.
   */
  private drawRoute(): void {
    const s = this.summary;
    const g = this.route.clear();
    for (const l of this.labels) l.destroy();
    this.labels.length = 0;
    if (!s) return;
    const { cardW, cardH, top: cardTop } = this.cardBox();
    const left = this.w / 2 - cardW / 2;
    const top = cardTop + 70;
    const barH = cardH - 100;
    const k = this.reveal.k;

    // Whole route.
    const rx = left + 34;
    const yOf = (m: number) => top + routeFraction(s.stage, m) * barH;
    g.roundRect(rx - 4, top, 8, barH, 4).fill({ color: P.panelStroke });
    g.roundRect(rx - 6, yOf(s.stageTop), 12, yOf(s.stageBottom) - yOf(s.stageTop), 4).stroke({ width: 1.5, color: P.accent, alpha: 0.8 });
    const reachedRoute = s.stageBottom - (s.stageBottom - s.depth) * k;
    g.roundRect(rx - 3, yOf(reachedRoute), 6, top + barH - yOf(reachedRoute), 3).fill({ color: P.accent, alpha: 0.7 });
    this.addLabel(`${ROUTE_STAGES[ROUTE_STAGES.length - 1].endDepthMeters} m`, rx + 10, top, P.textMuted, 0);
    this.addLabel(`${ROUTE_STAGES[0].startDepthMeters} m`, rx + 10, top + barH, P.textMuted, 1);

    // Stage, blown up: connector lines from its span on the route.
    const sx = left + 96;
    const sTop = top + 70;
    const sH = barH - 70;
    const yS = (m: number) => sTop + ((m - s.stageTop) / (s.stageBottom - s.stageTop)) * sH;
    g.moveTo(rx + 6, yOf(s.stageTop)).lineTo(sx - 6, sTop).moveTo(rx + 6, yOf(s.stageBottom)).lineTo(sx - 6, sTop + sH).stroke({ width: 1, color: P.accent, alpha: 0.35 });
    g.roundRect(sx - 6, sTop, 12, sH, 6).fill({ color: P.panelStroke });
    const reached = s.stageBottom - (s.stageBottom - s.depth) * k;
    g.roundRect(sx - 5, yS(reached), 10, yS(s.stageBottom) - yS(reached), 5).fill({ color: P.accent });
    s.checkpoints.forEach((m, i) => {
      const active = i === s.activeCheckpoint;
      g.rect(sx - 11, yS(m) - 1.5, 22, 3).fill({ color: active ? P.success : P.textMuted, alpha: active ? 1 : 0.6 });
      if (active) this.addLabel(t('fail_checkpoint'), sx + 16, yS(m), P.success, 0.5, 10);
    });
    // Where it ended.
    const fy = yS(reached);
    g.circle(sx, fy, 8).fill({ color: P.danger }).circle(sx, fy, 12).stroke({ width: 2, color: P.danger, alpha: 0.5 });
    this.addLabel(`${s.stageTop} m`, sx + 16, sTop, P.textMuted, 0, 10);
    this.addLabel(`${s.stageBottom} m`, sx + 16, sTop + sH, P.textMuted, 1, 10);
  }

  private addLabel(text: string, x: number, y: number, color: number, anchorY: number, size = 10): void {
    const l = new Text({ text, style: { fontFamily: FONT, fontSize: size, fontWeight: '700', fill: color } });
    l.anchor.set(0, anchorY);
    l.position.set(x, y);
    this.addChild(l);
    this.labels.push(l);
  }
}
