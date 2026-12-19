import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';
import { UI_PALETTE as P } from '../art/palette';
import { t } from '../i18n';
import { PillButton } from './PillButton';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
/** Share of the screen height the panel may take, from the bottom (the finale stays visible above). */
const PANEL_SHARE = 0.42;

export interface LevelSummary {
  title: string;
  timeS: number;
  jumps: number;
  shrimps: number;
  hits: number;
  /** This run set a new best time. */
  newRecord: boolean;
  /** Best time after this run (null when no full run was completed yet). */
  bestTimeS: number | null;
  /** The run used checkpoint restarts, so it could not count as a record. */
  usedCheckpoints: boolean;
  /** Secrets: found in this run / in the level (shown only when the level has any). */
  secrets?: { found: number; total: number };
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

interface Stat {
  label: Text;
  value: Text;
}

/**
 * "Stage complete" (plan 03, O6; design "ekran końcowy"): a translucent panel low on the screen
 * that leaves the finale scene above it in view. The title drops in, the numbers count up one
 * after another, a new record pops; "Next" and "Replay". UI layer, global GSAP timeline; with
 * reduced motion everything appears at once. Blocks the scene's input while shown.
 */
export class LevelCompleteOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly card = new Graphics();
  private readonly title = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: '900', fill: P.gold, align: 'center', letterSpacing: 1 },
  });
  private readonly stats: Stat[];
  private readonly record = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '800', fill: P.success, align: 'center' },
  });
  private readonly nextButton: PillButton;
  private readonly replayButton: PillButton;
  private readonly hit = new Rectangle(0, 0, 1, 1);
  private readonly counters = { time: 0, jumps: 0, shrimps: 0, hits: 0 };
  private seq: gsap.core.Timeline | null = null;

  constructor(onNext: () => void, onReplay: () => void) {
    super();
    this.nextButton = new PillButton(t('complete_next'), onNext, { width: 150, height: 46, fontSize: 15 });
    this.replayButton = new PillButton(t('complete_replay'), onReplay, { width: 130, height: 40, fontSize: 13 });
    this.nextButton.setActive(true);
    this.title.anchor.set(0.5);
    this.record.anchor.set(0.5);
    this.stats = [t('complete_time'), t('complete_jumps'), t('complete_shrimps'), t('complete_hits')].map((name) => {
      const label = new Text({ text: name.toUpperCase(), style: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', fill: P.textMuted, letterSpacing: 1.5 } });
      const value = new Text({ text: '0', style: { fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: '900', fill: P.text } });
      label.anchor.set(0.5);
      value.anchor.set(0.5);
      return { label, value };
    });
    this.addChild(this.shade, this.card, this.title, ...this.stats.flatMap((s) => [s.label, s.value]), this.record, this.nextButton, this.replayButton);
    // Swallow presses so nothing reaches the scene behind.
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  public show(summary: LevelSummary): void {
    this.title.text = summary.title;
    let record = '';
    if (summary.newRecord) record = t('complete_record');
    else if (summary.bestTimeS !== null) record = `${t('complete_best')}: ${formatTime(summary.bestTimeS)}`;
    if (summary.usedCheckpoints) record = `${record ? `${record}\n` : ''}${t('complete_no_record')}`;
    if (summary.secrets && summary.secrets.total > 0) {
      const stars = '★'.repeat(summary.secrets.found) + '☆'.repeat(Math.max(0, summary.secrets.total - summary.secrets.found));
      record = `${record ? `${record}\n` : ''}${t('complete_secrets')}: ${stars}`;
    }
    this.record.text = record;
    this.record.style.fill = summary.newRecord ? P.gold : P.textMuted;

    this.visible = true;
    this.seq?.kill();
    const c = this.counters;
    const reduced = prefersReducedMotion();
    if (reduced) {
      Object.assign(c, { time: summary.timeS, jumps: summary.jumps, shrimps: summary.shrimps, hits: summary.hits });
      this.writeCounters();
      this.seq = gsap.timeline().fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4 });
      return;
    }
    Object.assign(c, { time: 0, jumps: 0, shrimps: 0, hits: 0 });
    this.writeCounters();
    const tl = gsap.timeline({ onUpdate: () => this.writeCounters() });
    tl.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4, ease: 'power1.out' })
      .fromTo(this.title, { y: this.title.y - 24, alpha: 0 }, { y: this.title.y, alpha: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0.1)
      .to(c, { time: summary.timeS, duration: 0.9, ease: 'power2.out' }, 0.35)
      .to(c, { jumps: summary.jumps, duration: 0.6, ease: 'power2.out' }, '-=0.45')
      .to(c, { shrimps: summary.shrimps, duration: 0.5, ease: 'power2.out' }, '-=0.35')
      .to(c, { hits: summary.hits, duration: 0.4, ease: 'power2.out' }, '-=0.3')
      .fromTo(this.record, { alpha: 0 }, { alpha: 1, duration: 0.3 });
    if (summary.newRecord) tl.fromTo(this.record.scale, { x: 1.6, y: 1.6 }, { x: 1, y: 1, duration: 0.5, ease: 'back.out(2.5)' }, '<');
    tl.fromTo([this.nextButton, this.replayButton], { alpha: 0 }, { alpha: 1, duration: 0.3 });
    this.seq = tl;
  }

  public hide(): void {
    this.seq?.kill();
    this.seq = null;
    this.visible = false;
  }

  public layout(width: number, height: number): void {
    this.hit.width = width;
    this.hit.height = height;
    const panelH = Math.min(290, height * PANEL_SHARE);
    const top = height - panelH;
    // A gentle darkening under the panel only: the scene above stays clear.
    const shade = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(2,6,23,0)' },
        { offset: 1, color: 'rgba(2,6,23,0.75)' },
      ],
    });
    this.shade.clear().rect(0, top - 120, width, panelH + 120).fill(shade);
    const cardW = Math.min(400, width - 24);
    const cx = width / 2;
    const cardTop = top + 6;
    const cardH = panelH - 20;
    this.card.clear().roundRect(cx - cardW / 2, cardTop, cardW, cardH, 18).fill({ color: P.panel, alpha: 0.72 }).stroke({ width: 1.5, color: P.success, alpha: 0.45 });
    this.title.position.set(cx, cardTop + 34);
    const colW = cardW / 4;
    this.stats.forEach((s, i) => {
      const x = cx - cardW / 2 + colW * (i + 0.5);
      s.value.position.set(x, cardTop + 92);
      s.label.position.set(x, cardTop + 120);
    });
    this.record.position.set(cx, cardTop + 158);
    this.nextButton.position.set(cx + 76, cardTop + cardH - 40);
    this.replayButton.position.set(cx - 82, cardTop + cardH - 40);
  }

  public override destroy(): void {
    this.seq?.kill();
    super.destroy({ children: true });
  }

  private writeCounters(): void {
    const c = this.counters;
    const [time, jumps, shrimps, hits] = this.stats;
    time.value.text = formatTime(c.time);
    jumps.value.text = String(Math.round(c.jumps));
    shrimps.value.text = String(Math.round(c.shrimps));
    hits.value.text = String(Math.round(c.hits));
  }
}
