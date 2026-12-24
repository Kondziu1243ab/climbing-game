import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';
import { UI_PALETTE as P } from '../art/palette';
import { t } from '../i18n';
import { medalFor, nextMedal } from '../levels/medals';
import type { LevelId } from '../levels/types';
import { pickRankingRows, type RankingRow } from '../online/leaderboard';
import { formatTime } from './formatTime';
import { PillButton } from './PillButton';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
/** Share of the screen height the panel may take, from the bottom (the finale stays visible above). */
const PANEL_SHARE = 0.42;
/** The same with a ranking under the numbers. */
const PANEL_SHARE_RANKING = 0.62;
const PANEL_MAX = 290;
const PANEL_MAX_RANKING = 470;
const RANK_ROW_H = 20;
const RANK_ROWS = 10;
const BUTTONS_RESERVE = 70;

export interface LevelSummary {
  /** For the medal. */
  level: LevelId;
  title: string;
  timeS: number;
  jumps: number;
  /** Different shrimps eaten in this run / all in the level on this difficulty. */
  shrimps: { eaten: number; total: number };
  hits: number;
  /** This run set a new best time. */
  newRecord: boolean;
  /** Best time after this run (null when no full run was completed yet). */
  bestTimeS: number | null;
  /** The run started mid-level (debug jump), so it could not count as a record. */
  usedCheckpoints: boolean;
  /** The end of the game: there is no next stage, the button leads to the menu. */
  last?: boolean;
  /** Secrets: found in this run / in the level (shown only when the level has any). */
  secrets?: { found: number; total: number };
}

/** Captions of the four numbers, in order. */
const STAT_KEYS = ['complete_time', 'complete_jumps', 'complete_shrimps', 'complete_hits'] as const;

interface Stat {
  label: Text;
  value: Text;
}

interface RankLine {
  rank: Text;
  nick: Text;
  time: Text;
}

/** Loads the level's ranking (and saves the run first when it counts); rejects without a network. */
export type RankingLoader = () => Promise<RankingRow[]>;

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
  // Ranking: heading, a status line (loading / no connection / empty), the lines and a highlight
  // behind the player's own.
  private readonly rankHeading = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '800', fill: P.accent, letterSpacing: 2.5 },
  });
  private readonly rankStatus = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '600', fill: P.textMuted, align: 'center' },
  });
  private readonly rankHighlight = new Graphics();
  private readonly rankLines: RankLine[];
  private readonly retryButton: PillButton;
  private rankState: { kind: 'idle' } | { kind: 'loading' } | { kind: 'error' } | { kind: 'rows'; rows: RankingRow[] } = { kind: 'idle' };
  private rankLoader: RankingLoader | null = null;
  private rankToken = 0;
  /** Added to the ranking heading (the difficulty). */
  private rankLabel = '';
  /** The numbers finished counting: the ranking may appear. */
  private revealed = false;
  private viewW = 1;
  private viewH = 1;
  private shrimpTotal = 0;
  private readonly counters = { time: 0, jumps: 0, shrimps: 0, hits: 0 };
  private seq: gsap.core.Timeline | null = null;

  constructor(onNext: () => void, onReplay: () => void) {
    super();
    this.nextButton = new PillButton('', onNext, { width: 150, height: 46, fontSize: 15 });
    this.replayButton = new PillButton('', onReplay, { width: 130, height: 40, fontSize: 13 });
    this.nextButton.setActive(true);
    this.title.anchor.set(0.5);
    this.record.anchor.set(0.5);
    this.stats = STAT_KEYS.map(() => {
      const label = new Text({ text: '', style: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', fill: P.textMuted, letterSpacing: 1.5 } });
      const value = new Text({ text: '0', style: { fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: '900', fill: P.text } });
      label.anchor.set(0.5);
      value.anchor.set(0.5);
      return { label, value };
    });
    this.rankHeading.anchor.set(0.5);
    this.rankStatus.anchor.set(0.5);
    this.retryButton = new PillButton('', () => this.loadRanking(), { width: 100, height: 28, fontSize: 11 });
    this.rankLines = Array.from({ length: RANK_ROWS }, () => {
      const style = { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '700' as const, fill: P.text };
      const rank = new Text({ text: '', style: { ...style, fill: P.textMuted } });
      const nick = new Text({ text: '', style });
      const time = new Text({ text: '', style });
      rank.anchor.set(1, 0.5);
      nick.anchor.set(0, 0.5);
      time.anchor.set(1, 0.5);
      return { rank, nick, time };
    });
    this.addChild(
      this.shade,
      this.card,
      this.title,
      ...this.stats.flatMap((s) => [s.label, s.value]),
      this.record,
      this.rankHighlight,
      this.rankHeading,
      this.rankStatus,
      ...this.rankLines.flatMap((l) => [l.rank, l.nick, l.time]),
      this.retryButton,
      this.nextButton,
      this.replayButton,
    );
    // Swallow presses so nothing reaches the scene behind.
    this.eventMode = 'static';
    this.hitArea = this.hit;
    this.visible = false;
  }

  /** @param loadRanking where the level's ranking comes from; leave out for no ranking. */
  public show(summary: LevelSummary, loadRanking?: RankingLoader, rankingLabel = ''): void {
    this.rankLoader = loadRanking ?? null;
    this.rankLabel = rankingLabel;
    this.revealed = false;
    this.rankState = { kind: 'idle' };
    this.rankHeading.text = t('ranking_title');
    // Read here, not when built: the language can change in the start menu in between.
    this.retryButton.setLabel(t('ranking_retry'));
    this.nextButton.setLabel(t(summary.last ? 'complete_menu' : 'complete_next'));
    this.replayButton.setLabel(t('complete_replay'));
    this.stats.forEach(({ label }, i) => (label.text = t(STAT_KEYS[i]).toUpperCase()));
    this.title.text = summary.title;
    this.shrimpTotal = summary.shrimps.total;
    let record = '';
    if (summary.newRecord) record = t('complete_record');
    else if (summary.bestTimeS !== null) record = `${t('complete_best')}: ${formatTime(summary.bestTimeS)}`;
    if (summary.usedCheckpoints) record = `${record ? `${record}\n` : ''}${t('complete_no_record')}`;
    if (summary.secrets && summary.secrets.total > 0) {
      const stars = '★'.repeat(summary.secrets.found) + '☆'.repeat(Math.max(0, summary.secrets.total - summary.secrets.found));
      record = `${record ? `${record}\n` : ''}${t('complete_secrets')}: ${stars}`;
    }
    // The medal of the best full run (this one included), and what the next one asks.
    if (summary.bestTimeS !== null) {
      const medal = medalFor(summary.level, summary.bestTimeS);
      const next = nextMedal(summary.level, summary.bestTimeS);
      const parts = [medal ? `● ${t(`medal_${medal}`)}` : '', next ? `${t(`medal_next_${next.medal}`)} ${t('medal_missing')} ${formatTime(Math.ceil(next.gapS))}` : ''];
      record = `${record ? `${record}\n` : ''}${parts.filter(Boolean).join(' · ')}`;
    }
    this.record.text = record;
    this.record.style.fill = summary.newRecord ? P.gold : P.textMuted;

    this.visible = true;
    this.seq?.kill();
    this.layout(this.viewW, this.viewH);
    this.loadRanking();
    const c = this.counters;
    const reduced = prefersReducedMotion();
    if (reduced) {
      Object.assign(c, { time: summary.timeS, jumps: summary.jumps, shrimps: summary.shrimps.eaten, hits: summary.hits });
      this.writeCounters();
      this.seq = gsap.timeline({ onComplete: () => this.revealRanking() }).fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4 });
      return;
    }
    Object.assign(c, { time: 0, jumps: 0, shrimps: 0, hits: 0 });
    this.writeCounters();
    const tl = gsap.timeline({ onUpdate: () => this.writeCounters(), onComplete: () => this.revealRanking() });
    tl.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.4, ease: 'power1.out' })
      .fromTo(this.title, { y: this.title.y - 24, alpha: 0 }, { y: this.title.y, alpha: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0.1)
      .to(c, { time: summary.timeS, duration: 0.9, ease: 'power2.out' }, 0.35)
      .to(c, { jumps: summary.jumps, duration: 0.6, ease: 'power2.out' }, '-=0.45')
      .to(c, { shrimps: summary.shrimps.eaten, duration: 0.5, ease: 'power2.out' }, '-=0.35')
      .to(c, { hits: summary.hits, duration: 0.4, ease: 'power2.out' }, '-=0.3')
      .fromTo(this.record, { alpha: 0 }, { alpha: 1, duration: 0.3 });
    if (summary.newRecord) tl.fromTo(this.record.scale, { x: 1.6, y: 1.6 }, { x: 1, y: 1, duration: 0.5, ease: 'back.out(2.5)' }, '<');
    tl.fromTo([this.nextButton, this.replayButton], { alpha: 0 }, { alpha: 1, duration: 0.3 });
    this.seq = tl;
  }

  public hide(): void {
    this.seq?.kill();
    this.seq = null;
    this.rankToken++;
    this.visible = false;
  }

  public layout(width: number, height: number): void {
    this.viewW = width;
    this.viewH = height;
    this.hit.width = width;
    this.hit.height = height;
    const withRanking = this.rankLoader !== null;
    const panelH = withRanking ? Math.min(PANEL_MAX_RANKING, height * PANEL_SHARE_RANKING) : Math.min(PANEL_MAX, height * PANEL_SHARE);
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
    this.rankArea = { cx, cardW, top: this.record.y + this.record.height / 2 + 14, bottom: cardTop + cardH - BUTTONS_RESERVE };
    this.drawRanking();
  }

  public override destroy(): void {
    // A ranking that answers after the scene is gone must not draw.
    this.rankToken++;
    this.seq?.kill();
    super.destroy({ children: true });
  }

  private rankArea = { cx: 0, cardW: 0, top: 0, bottom: 0 };

  private loadRanking(): void {
    const loader = this.rankLoader;
    if (!loader) return;
    const token = ++this.rankToken;
    this.rankState = { kind: 'loading' };
    this.drawRanking();
    loader().then(
      (rows) => {
        if (token !== this.rankToken) return;
        this.rankState = { kind: 'rows', rows };
        this.drawRanking(true);
      },
      () => {
        if (token !== this.rankToken) return;
        this.rankState = { kind: 'error' };
        this.drawRanking(true);
      },
    );
  }

  private revealRanking(): void {
    this.revealed = true;
    this.drawRanking(true);
  }

  /** Lays the ranking out in the room between the record line and the buttons. */
  private drawRanking(fade = false): void {
    const lines = this.rankLines;
    for (const l of lines) l.rank.visible = l.nick.visible = l.time.visible = false;
    this.rankHighlight.clear();
    const show = this.rankLoader !== null && this.revealed && this.rankState.kind !== 'idle';
    this.rankHeading.visible = this.rankStatus.visible = this.retryButton.visible = false;
    if (!show) return;
    const { cx, cardW, top, bottom } = this.rankArea;
    this.rankHeading.visible = true;
    this.rankHeading.text = this.rankLabel ? `${t('ranking_title')} · ${this.rankLabel}` : t('ranking_title');
    this.rankHeading.position.set(cx, top + 6);
    const rowsTop = top + 26;
    const slots = Math.max(0, Math.min(RANK_ROWS, Math.floor((bottom - rowsTop) / RANK_ROW_H)));
    const state = this.rankState;
    const message = state.kind === 'loading' ? t('ranking_loading') : state.kind === 'error' ? t('ranking_error') : state.kind === 'rows' && state.rows.length === 0 ? t('ranking_empty') : '';
    if (message) {
      this.rankStatus.visible = true;
      this.rankStatus.text = message;
      this.rankStatus.position.set(cx, rowsTop + 14);
      this.retryButton.visible = state.kind === 'error';
      this.retryButton.position.set(cx, rowsTop + 52);
    } else if (state.kind === 'rows') {
      const x0 = cx - cardW / 2 + 22;
      const x1 = cx + cardW / 2 - 22;
      pickRankingRows(state.rows, slots).forEach((row, i) => {
        const line = lines[i];
        const y = rowsTop + i * RANK_ROW_H + RANK_ROW_H / 2;
        const color = row.isMe ? P.gold : P.text;
        line.rank.text = `${row.rank}.`;
        line.nick.text = row.nick;
        line.time.text = formatTime(row.timeS);
        line.nick.style.fill = line.time.style.fill = color;
        line.rank.position.set(x0 + 22, y);
        line.nick.position.set(x0 + 32, y);
        line.time.position.set(x1, y);
        line.rank.visible = line.nick.visible = line.time.visible = true;
        if (row.isMe) this.rankHighlight.roundRect(x0 - 6, y - RANK_ROW_H / 2 + 1, x1 - x0 + 12, RANK_ROW_H - 2, 8).fill({ color: P.gold, alpha: 0.14 });
      });
    }
    if (fade && !prefersReducedMotion()) {
      const targets = [this.rankHeading, this.rankStatus, this.rankHighlight, this.retryButton, ...lines.flatMap((l) => [l.rank, l.nick, l.time])];
      gsap.fromTo(targets, { alpha: 0 }, { alpha: 1, duration: 0.3, overwrite: true });
    }
  }

  private writeCounters(): void {
    const c = this.counters;
    const [time, jumps, shrimps, hits] = this.stats;
    time.value.text = formatTime(c.time);
    jumps.value.text = String(Math.round(c.jumps));
    shrimps.value.text = `${Math.round(c.shrimps)}/${this.shrimpTotal}`;
    hits.value.text = String(Math.round(c.hits));
  }
}
