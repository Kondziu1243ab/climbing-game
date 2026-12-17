import gsap from 'gsap';
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { t } from '../i18n';
import { PillButton } from './PillButton';

const FONT_FAMILY = 'system-ui, -apple-system, sans-serif';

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
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

/**
 * "Stage complete" summary (greybox): time, jumps, shrimps, hits, record; "Next" and "Replay".
 * Screen-space; covers the scene and blocks its input while shown.
 */
export class LevelCompleteOverlay extends Container {
  private readonly shade = new Graphics();
  private readonly card = new Graphics();
  private readonly title = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: '900', fill: 0xfde68a, align: 'center', letterSpacing: 1 },
  });
  private readonly stats = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '600', fill: 0xe2e8f0, align: 'center', lineHeight: 24 },
  });
  private readonly record = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '800', fill: 0x5eead4, align: 'center' },
  });
  private readonly nextButton: PillButton;
  private readonly replayButton: PillButton;
  private readonly hit = new Rectangle(0, 0, 1, 1);

  constructor(onNext: () => void, onReplay: () => void) {
    super();
    this.nextButton = new PillButton(t('complete_next'), onNext, { width: 140, height: 42, fontSize: 14 });
    this.replayButton = new PillButton(t('complete_replay'), onReplay, { width: 140, height: 42, fontSize: 14 });
    this.title.anchor.set(0.5);
    this.stats.anchor.set(0.5, 0);
    this.record.anchor.set(0.5, 0);
    this.addChild(this.shade, this.card, this.title, this.stats, this.record, this.nextButton, this.replayButton);
    // Swallow presses so nothing reaches the scene behind.
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  public show(summary: LevelSummary): void {
    this.title.text = summary.title;
    this.stats.text = [
      `${t('complete_time')}: ${formatTime(summary.timeS)}`,
      `${t('complete_jumps')}: ${summary.jumps}   ${t('complete_shrimps')}: ${summary.shrimps}   ${t('complete_hits')}: ${summary.hits}`,
    ].join('\n');
    let record = '';
    if (summary.newRecord) record = t('complete_record');
    else if (summary.bestTimeS !== null) record = `${t('complete_best')}: ${formatTime(summary.bestTimeS)}`;
    if (summary.usedCheckpoints) record = `${record ? `${record}\n` : ''}${t('complete_no_record')}`;
    this.record.text = record;
    this.record.style.fill = summary.newRecord ? 0xfde68a : 0x94a3b8;

    this.visible = true;
    gsap.killTweensOf(this);
    gsap.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.5, ease: 'power1.out' });
  }

  public hide(): void {
    gsap.killTweensOf(this);
    this.visible = false;
  }

  public layout(width: number, height: number): void {
    this.hit.width = width;
    this.hit.height = height;
    this.shade.clear().rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.55 });
    const cardW = Math.min(380, width - 32);
    const cardH = 270;
    const cx = width / 2;
    const top = height / 2 - cardH / 2;
    this.card.clear().roundRect(cx - cardW / 2, top, cardW, cardH, 16).fill({ color: 0x020617, alpha: 0.92 }).stroke({ width: 2, color: 0x5eead4, alpha: 0.6 });
    this.title.position.set(cx, top + 40);
    this.stats.position.set(cx, top + 72);
    this.record.position.set(cx, top + 132);
    this.nextButton.position.set(cx + 78, top + cardH - 44);
    this.replayButton.position.set(cx - 78, top + cardH - 44);
  }

  public override destroy(): void {
    gsap.killTweensOf(this);
    super.destroy({ children: true });
  }
}
