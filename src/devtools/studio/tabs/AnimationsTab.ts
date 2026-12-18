import { Container, Graphics } from 'pixi.js';
import { UI_PALETTE } from '../../../art/palette';
import type { AnimationEntry, AnimationRun } from '../../../levels/types';
import { PillButton } from '../../../ui/PillButton';
import { CLOCK_SPEEDS, label, type StudioTab, type TabHost } from '../studioKit';

const PREVIEW_H = 250;

/**
 * Animation browser: the level's scientist scenes, moving hazards, effects and easings, played by
 * the game's real logic and real art views on the studio clock (1× / ¼× / pause). One preview at a
 * time: pick an entry from the list.
 */
export class AnimationsTab implements StudioTab {
  private readonly entries: AnimationEntry[];
  private group: string;
  private current: AnimationEntry | null = null;
  private run: AnimationRun | null = null;
  private width = 1;

  constructor(
    private readonly host: TabHost,
    initial?: { group?: string; label?: string },
  ) {
    this.entries = host.level.studio?.animations() ?? [];
    this.group = initial?.group ?? this.entries[0]?.group ?? '';
    this.current = this.entries.find((e) => e.label === initial?.label) ?? null;
  }

  /** Animations the level offers (smoke check). */
  public get entryList(): readonly AnimationEntry[] {
    return this.entries;
  }

  /** Shows an animation by its label (smoke check); returns false when there is none. */
  public play(labelText: string): boolean {
    const entry = this.entries.find((e) => e.label === labelText);
    if (!entry) return false;
    this.group = entry.group;
    this.current = entry;
    this.rebuild();
    return true;
  }

  public update(dt: number): void {
    this.run?.update(dt);
  }

  public destroy(): void {
    this.stop();
  }

  private stop(): void {
    this.run?.destroy();
    this.run = null;
  }

  public build(width: number): number {
    this.width = width;
    this.stop();
    const content = this.host.content;
    let y = 0;

    // Preview frame with its controls.
    const frame = new Container();
    frame.position.set(0, y);
    const backing = new Graphics().rect(0, 0, width, PREVIEW_H).fill({ color: 0x0b1220 }).stroke({ width: 1, color: 0x334155 });
    const stage = new Container();
    frame.addChild(backing, stage);
    content.addChild(frame);
    if (this.current) {
      this.run = this.current.mount({ engine: this.host.engine, clock: this.host.clock, container: stage, width, height: PREVIEW_H });
    } else {
      const hint = label('Wybierz animację z listy poniżej.', 12, UI_PALETTE.textMuted);
      hint.position.set(12, PREVIEW_H / 2 - 8);
      stage.addChild(hint);
    }
    y += PREVIEW_H + 8;

    CLOCK_SPEEDS.forEach(([text, speed], i) => {
      const b = new PillButton(text, () => this.host.setSpeed(speed), { width: 64, height: 26, fontSize: 11 });
      b.position.set(32 + i * 68, y + 13);
      content.addChild(b);
    });
    const replay = new PillButton('↻ Od nowa', () => this.run?.replay(), { width: 96, height: 26, fontSize: 11 });
    replay.position.set(32 + 3 * 68 + 28, y + 13);
    content.addChild(replay);
    y += 32;
    if (this.current) {
      const title = label(`${this.current.label}${this.current.hint ? `\n${this.current.hint}` : ''}`, 10, UI_PALETTE.text);
      title.style.wordWrap = true;
      title.style.wordWrapWidth = width;
      title.position.set(0, y);
      content.addChild(title);
      y += title.height + 10;
    }

    // Groups and the entries of the chosen group.
    const groups = [...new Set(this.entries.map((e) => e.group))];
    let x = 0;
    for (const group of groups) {
      const w = Math.max(60, group.length * 6.5 + 18);
      if (x + w > width) {
        x = 0;
        y += 28;
      }
      const chip = new PillButton(group, () => {
        this.group = group;
        this.rebuild();
      }, { width: w, height: 24, fontSize: 10 });
      chip.setActive(group === this.group);
      chip.position.set(x + w / 2, y + 12);
      content.addChild(chip);
      x += w + 4;
    }
    y += 34;
    for (const entry of this.entries.filter((e) => e.group === this.group)) {
      const b = new PillButton(entry.label, () => {
        this.current = entry;
        this.host.scrollToTop();
        this.rebuild();
      }, { width, height: 28, fontSize: 11 });
      b.setActive(entry === this.current);
      b.position.set(width / 2, y + 14);
      content.addChild(b);
      y += 34;
    }
    return y + 8;
  }

  private rebuild(): void {
    // The old content (and with it the running preview) goes first: `build` mounts a fresh one.
    this.stop();
    for (const child of this.host.content.removeChildren()) child.destroy({ children: true });
    this.host.setContentHeight(this.build(this.width));
  }
}
