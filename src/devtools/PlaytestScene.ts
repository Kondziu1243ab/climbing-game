import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import { UI_PALETTE } from '../art/palette';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import { DIFFICULTY_ORDER, type DifficultyId } from '../engine/difficulty';
import { getDifficultyLabel } from '../i18n';
import { LEVELS, createLevel, getLevel } from '../levels/registry';
import type { LevelId, LevelModule, Playtest } from '../levels/types';
import type { ViewMode } from '../engine/viewMode';
import { PLAYTEST_KINDS, loadDoneTests, openPlaytests, playtestsOf, saveDoneTests } from './playtests';
import { PillButton } from '../ui/PillButton';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
const MARGIN = 16;
const MAX_CONTENT_WIDTH = 440;
const HEADER_H = 64;
const CARD_GAP = 10;
/** A drag shorter than this (px) still counts as a tap. */
const TAP_SLOP = 8;

const ACCENT = 0x7dd3fc;
const DONE = 0x4ade80;
const CARD = 0x0b2236;
const CARD_STROKE = 0x3a5f78;

const text = (value: string, size: number, fill: number, weight: '500' | '700' | '800' = '500', wrap = 0) =>
  new Text({
    text: value,
    style: {
      fontFamily: FONT_FAMILY,
      fontSize: size,
      fontWeight: weight,
      fill,
      lineHeight: Math.round(size * 1.35),
      ...(wrap > 0 ? { wordWrap: true, wordWrapWidth: wrap } : {}),
    },
  });

/**
 * Playtest checklist opened from the Playground (`#tests`, `#tests-level1`). First the player picks
 * a level; the level's page lists its tests as cards (and its mechanics polygon). A card opens its
 * instructions with a button that starts the level at that slice. Back from the level returns here
 * with the same test open. Tests can be ticked as done (saved on the device).
 */
export class PlaytestScene extends Scene {
  private readonly bg = new Graphics();
  private readonly header = new Container();
  private readonly scroll = new Container();
  private readonly title = text('', 16, UI_PALETTE.text, '800');
  private readonly backButton: PillButton;
  private readonly done = loadDoneTests();
  private readonly hit = new Rectangle();
  private levelId: LevelId | null;
  private openId: string | null;
  private width = 0;
  private height = 0;
  private contentH = 0;
  private drag: { startY: number; scrollY: number; moved: boolean } | null = null;

  constructor(
    private readonly engine: Engine,
    private readonly onBack: () => void,
    nav: { level?: LevelId; openId?: string } = {},
  ) {
    super();
    this.levelId = nav.level ?? null;
    this.openId = nav.openId ?? null;
    this.backButton = new PillButton('', () => this.back(), { width: 92, height: 32, fontSize: 11 });
    this.title.anchor.set(0.5);
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('menu');
    this.header.addChild(this.title, this.backButton);
    this.container.addChild(this.bg, this.scroll, this.header);
    this.container.eventMode = 'static';
    this.container.hitArea = this.hit;
    this.container.on('pointerdown', this.onDown, this);
    this.container.on('globalpointermove', this.onMove, this);
    this.container.on('pointerup', this.onUp, this);
    this.container.on('pointerupoutside', this.onUp, this);
    this.layout(ctx.width, ctx.height);
    this.scroll.alpha = 0;
    gsap.to(this.scroll, { alpha: 1, duration: 0.3, ease: 'power2.out' });
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    this.container.off('pointerdown', this.onDown, this);
    this.container.off('globalpointermove', this.onMove, this);
    this.container.off('pointerup', this.onUp, this);
    this.container.off('pointerupoutside', this.onUp, this);
    gsap.killTweensOf(this.scroll);
  }

  public override onBackButton(): boolean {
    this.back();
    return true;
  }

  private back(): void {
    this.engine.audio.playSfx('ui_back');
    if (this.openId) this.show(this.levelId, null);
    else if (this.levelId) this.show(null, null);
    else this.onBack();
  }

  /** Opens the level picker (`level` null), a level's page, or one test of it. */
  private show(level: LevelId | null, id: string | null): void {
    this.levelId = level;
    this.openId = id;
    this.layout(this.width, this.height);
    this.scroll.y = HEADER_H;
  }

  private start(level: LevelId, test: Playtest): void {
    if (this.drag?.moved) return;
    this.engine.audio.playSfx('ui_click');
    const engine = this.engine;
    const onBack = this.onBack;
    const back = () => engine.setScene(new PlaytestScene(engine, onBack, { level, openId: test.id }));
    // Feature tests always run in the Basic graphics; stage tests in the mode picked on the card.
    const mode: ViewMode = test.kind === 'feature' ? 'greybox' : engine.getViewMode();
    const polygon = test.polygon ? getLevel(level).polygon : undefined;
    if (polygon) {
      engine.setScene(polygon(engine, back, { startSection: test.startSection, viewMode: mode }));
      return;
    }
    engine.setScene(createLevel(engine, level, { onBack: back, startSection: test.startSection, startCheckpoint: test.startCheckpoint, viewMode: mode }));
  }

  private openPolygon(level: LevelId, polygon: NonNullable<LevelModule['polygon']>): void {
    if (this.drag?.moved) return;
    this.engine.audio.playSfx('ui_click');
    const engine = this.engine;
    const onBack = this.onBack;
    engine.setScene(polygon(engine, () => engine.setScene(new PlaytestScene(engine, onBack, { level }))));
  }

  private pickViewMode(mode: ViewMode): void {
    if (this.drag?.moved) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.setViewMode(mode);
    this.layout(this.width, this.height);
  }

  private pickDifficulty(id: DifficultyId): void {
    if (this.drag?.moved) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.setDifficulty(id);
    this.layout(this.width, this.height);
  }

  private toggleDone(test: Playtest): void {
    if (this.drag?.moved) return;
    this.engine.audio.playSfx('ui_click');
    if (this.done.has(test.id)) this.done.delete(test.id);
    else this.done.add(test.id);
    saveDoneTests(this.done);
    this.layout(this.width, this.height);
  }

  private layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.hit.width = width;
    this.hit.height = height;
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: 0x081826 },
        { offset: 1, color: 0x05101a },
      ],
    });
    this.bg.clear().rect(0, 0, width, height).fill(gradient).rect(0, 0, width, HEADER_H).fill({ color: 0x05101a, alpha: 0.95 });

    const contentW = Math.min(width - MARGIN * 2, MAX_CONTENT_WIDTH);
    const left = (width - contentW) / 2;
    this.backButton.position.set(left + 46, 32);
    this.backButton.setLabel(this.openId || this.levelId ? '← LISTA' : '← WRÓĆ');
    this.title.position.set(width / 2 + 30, 32);

    for (const child of this.scroll.removeChildren()) child.destroy({ children: true });
    const level = this.levelId ? getLevel(this.levelId) : null;
    const test = level?.playtests?.find((entry) => entry.id === this.openId);
    this.title.text = test ? 'TEST' : level ? level.metadata.name.toUpperCase() : 'LISTA TESTÓW';
    this.contentH = test && level ? this.buildDetail(level.metadata.id, test, left, contentW) : level ? this.buildList(level, left, contentW) : this.buildLevels(left, contentW);
    this.scroll.y = this.clampScroll(this.scroll.y || HEADER_H);
  }

  /** The level picker: every level of the registry, with its open tests (unavailable ones are greyed). */
  private buildLevels(left: number, w: number): number {
    let y = 14;
    const intro = text('Wybierz poziom. Każdy poziom ma własne testy i własne stanowisko do sprawdzania mechanik.', 12.5, UI_PALETTE.textMuted, '500', w);
    intro.position.set(left, y);
    this.scroll.addChild(intro);
    y += intro.height + 14;
    LEVELS.forEach((module, index) => {
      const ready = module.available || Boolean(module.preview);
      const open = openPlaytests(module.metadata.id, this.done);
      const card = new Container();
      const name = text(`${index + 1}. ${module.metadata.name}`, 14.5, ready ? UI_PALETTE.text : UI_PALETTE.textMuted, '700', w - 60);
      name.position.set(14, 12);
      const info = ready ? (open > 0 ? `do sprawdzenia: ${open}` : 'wszystko sprawdzone') : 'wkrótce';
      const meta = text(`${module.metadata.startDepthMeters} → ${module.metadata.endDepthMeters} m • ${info}`, 11.5, ACCENT, '500', w - 60);
      meta.position.set(14, 16 + name.height);
      const h = 28 + name.height + meta.height;
      const box = new Graphics().roundRect(0, 0, w, h, 12).fill({ color: CARD }).stroke({ width: 1.2, color: CARD_STROKE });
      const mark = text('›', 22, ACCENT, '800');
      mark.anchor.set(0.5);
      mark.position.set(w - 24, h / 2);
      card.addChild(box, name, meta, mark);
      card.alpha = ready ? 1 : 0.45;
      card.position.set(left, y);
      if (ready) {
        card.eventMode = 'static';
        card.cursor = 'pointer';
        card.on('pointertap', () => {
          if (this.drag?.moved) return;
          this.engine.audio.playSfx('ui_click');
          this.show(module.metadata.id, null);
        });
      }
      this.scroll.addChild(card);
      y += h + CARD_GAP;
    });
    return y + 20;
  }

  private buildList(level: LevelModule, left: number, w: number): number {
    let y = 14;
    if (level.polygon) {
      const polygon = level.polygon;
      const button = new PillButton('POLIGON MECHANIK', () => this.openPolygon(level.metadata.id, polygon), { width: w, height: 44, fontSize: 14 });
      button.setActive(true);
      button.position.set(left + w / 2, y + 22);
      this.scroll.addChild(button);
      y += 56;
    }
    const intro = text(
      'Każdy test uruchamia konkretny kawałek poziomu i mówi dokładnie, co sprawdzić. Po teście odpisz mi według punktu „Co mi napisać”.',
      12.5,
      UI_PALETTE.textMuted,
      '500',
      w,
    );
    intro.position.set(left, y);
    this.scroll.addChild(intro);
    y += intro.height + 14;

    for (const group of PLAYTEST_KINDS) {
      const tests = playtestsOf(level.metadata.id).filter((test) => test.kind === group.kind);
      const heading = text(group.title, 12, ACCENT, '800');
      heading.position.set(left, y + 6);
      this.scroll.addChild(heading);
      y += heading.height + 10;
      const note = text(group.note, 11.5, UI_PALETTE.textMuted, '500', w);
      note.position.set(left, y);
      this.scroll.addChild(note);
      y += note.height + 10;
      if (tests.length === 0) {
        const empty = text('Na razie brak — dopiszę, kiedy będzie coś do sprawdzenia.', 12, UI_PALETTE.textMuted, '500', w);
        empty.position.set(left, y);
        this.scroll.addChild(empty);
        y += empty.height + 10;
      }
      y = this.buildCards(level.metadata.id, tests, left, w, y) + 12;
    }
    return y + 20;
  }

  private buildCards(level: LevelId, tests: readonly Playtest[], left: number, w: number, top: number): number {
    let y = top;
    for (const test of tests) {
      const done = this.done.has(test.id);
      const card = new Container();
      const name = text(test.title, 14.5, done ? UI_PALETTE.textMuted : UI_PALETTE.text, '700', w - 60);
      name.position.set(14, 12);
      const meta = text(`Start: ${test.startLabel} • dodany ${formatDate(test.added)}`, 11.5, ACCENT, '500', w - 60);
      meta.position.set(14, 16 + name.height);
      const h = 28 + name.height + meta.height;
      const box = new Graphics().roundRect(0, 0, w, h, 12).fill({ color: CARD }).stroke({ width: 1.2, color: done ? DONE : CARD_STROKE });
      const mark = text(done ? '✓' : '›', 22, done ? DONE : ACCENT, '800');
      mark.anchor.set(0.5);
      mark.position.set(w - 24, h / 2);
      card.addChild(box, name, meta, mark);
      card.position.set(left, y);
      card.eventMode = 'static';
      card.cursor = 'pointer';
      card.on('pointertap', () => {
        if (this.drag?.moved) return;
        this.engine.audio.playSfx('ui_click');
        this.show(level, test.id);
      });
      this.scroll.addChild(card);
      y += h + CARD_GAP;
    }
    return y;
  }

  private buildDetail(level: LevelId, test: Playtest, left: number, w: number): number {
    let y = 14;
    const add = (node: Text, gapAfter: number) => {
      node.position.set(left, y);
      this.scroll.addChild(node);
      y += node.height + gapAfter;
    };
    add(text(test.title, 18, UI_PALETTE.text, '800', w), 4);
    add(text(`Start: ${test.startLabel} • dodany ${formatDate(test.added)}`, 12, ACCENT, '500', w), 14);

    const section = (heading: string, lines: readonly string[], numbered: boolean) => {
      add(text(heading, 11, ACCENT, '800'), 6);
      lines.forEach((line, i) => add(text(`${numbered ? `${i + 1}.` : '•'} ${line}`, 13.5, UI_PALETTE.text, '500', w), 6));
      y += 8;
    };
    section('CO ZROBIĆ', test.steps, true);
    section('NA CO PATRZEĆ', test.check, false);
    section('CO MI NAPISAĆ', [test.report], false);

    // Graphic mode: stage tests offer both, feature tests always use Basic.
    add(text('GRAFIKA', 11, ACCENT, '800'), 8);
    if (test.kind === 'feature') {
      add(text('Basic (test funkcji zawsze w prostej grafice)', 13, UI_PALETTE.textMuted, '500', w), 12);
    } else {
      const modes: readonly [ViewMode, string][] = [
        ['greybox', 'BASIC'],
        ['art', 'DOCELOWA'],
      ];
      const mw = (w - 8) / 2;
      modes.forEach(([mode, name], i) => {
        const button = new PillButton(name, () => this.pickViewMode(mode), { width: mw, height: 40, fontSize: 13 });
        button.setActive(this.engine.getViewMode() === mode);
        button.position.set(left + mw / 2 + i * (mw + 8), y + 20);
        this.scroll.addChild(button);
      });
      y += 56;
    }

    // Difficulty for this run (also the game's saved setting), picked before every start.
    add(text('POZIOM TRUDNOŚCI', 11, ACCENT, '800'), 8);
    const gap = 8;
    const bw = (w - gap * (DIFFICULTY_ORDER.length - 1)) / DIFFICULTY_ORDER.length;
    DIFFICULTY_ORDER.forEach((id, i) => {
      const button = new PillButton(getDifficultyLabel(id), () => this.pickDifficulty(id), { width: bw, height: 40, fontSize: 13 });
      button.setActive(this.engine.getDifficulty() === id);
      button.position.set(left + bw / 2 + i * (bw + gap), y + 20);
      this.scroll.addChild(button);
    });
    y += 56;

    const startButton = new PillButton(`▶  START (${getDifficultyLabel(this.engine.getDifficulty())} • ${test.kind === 'feature' || this.engine.getViewMode() === 'greybox' ? 'BASIC' : 'DOCELOWA'})`, () => this.start(level, test), { width: w, height: 48, fontSize: 15 });
    startButton.setActive(true);
    startButton.position.set(left + w / 2, y + 24);
    this.scroll.addChild(startButton);
    y += 58;
    const done = this.done.has(test.id);
    const doneButton = new PillButton(done ? '✓ SPRAWDZONE (odznacz)' : 'OZNACZ JAKO SPRAWDZONE', () => this.toggleDone(test), {
      width: w,
      height: 40,
      fontSize: 12,
    });
    doneButton.position.set(left + w / 2, y + 20);
    this.scroll.addChild(doneButton);
    return y + 60;
  }

  private clampScroll(y: number): number {
    const min = Math.min(HEADER_H, this.height - this.contentH);
    return Math.max(min, Math.min(HEADER_H, y));
  }

  private onDown(e: { global: { y: number } }): void {
    this.drag = { startY: e.global.y, scrollY: this.scroll.y, moved: false };
  }

  private onMove(e: { global: { y: number } }): void {
    if (!this.drag) return;
    const dy = e.global.y - this.drag.startY;
    if (Math.abs(dy) > TAP_SLOP) this.drag.moved = true;
    if (this.drag.moved) this.scroll.y = this.clampScroll(this.drag.scrollY + dy);
  }

  private onUp(): void {
    // Cleared after the tap handlers of this release have run.
    const drag = this.drag;
    queueMicrotask(() => {
      if (this.drag === drag) this.drag = null;
    });
  }
}

function formatDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}.${m}`;
}
