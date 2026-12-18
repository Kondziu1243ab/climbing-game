import { Container, Graphics } from 'pixi.js';
import { UI_PALETTE } from '../../../art/palette';
import type { AnimationEntry } from '../../../levels/types';
import { PillButton } from '../../../ui/PillButton';
import { AnimationPlayer, DEFAULT_ANIMATION_VIEW, type AnimationViewSettings } from '../screens/AnimationPlayer';
import { GROUP_HEADER_H, groupHeader, label, STUDIO_COLORS, type StudioTab, type TabHost } from '../studioKit';

const GAP = 6;

/**
 * Animation catalog: the level's scientist scenes, moving hazards, doors, effects and easings in
 * collapsible groups. Tapping one opens it full screen (`AnimationPlayer`), played by the game's real
 * logic and art views on the studio clock.
 */
export class AnimationsTab implements StudioTab {
  private readonly entries: AnimationEntry[];
  private readonly open = new Set<string>();
  private readonly settings: AnimationViewSettings = { ...DEFAULT_ANIMATION_VIEW };
  private width = 1;

  constructor(private readonly host: TabHost) {
    this.entries = host.level.studio?.animations() ?? [];
    const first = this.entries[0]?.group;
    if (first) this.open.add(first);
  }

  /** Animations the level offers (smoke check). */
  public get entryList(): readonly AnimationEntry[] {
    return this.entries;
  }

  /** Opens an animation full screen by its label (smoke check); null when there is none. */
  public play(labelText: string): AnimationPlayer | null {
    const index = this.entries.findIndex((e) => e.label === labelText);
    return index < 0 ? null : this.playAt(index);
  }

  /** Opens the `index`-th animation of the catalog full screen. */
  public playAt(index: number): AnimationPlayer {
    const player = new AnimationPlayer(this.host, this.entries, index, this.settings);
    this.host.openScreen(player);
    return player;
  }

  public update(): void {}

  public destroy(): void {}

  public build(width: number): number {
    this.width = width;
    const content = this.host.content;
    let y = 0;
    const intro = label('Dotknij grupy, żeby ją rozwinąć, a potem animacji, żeby obejrzeć ją na całym ekranie (tło, powiększenie, prędkość i „od nowa” są w podglądzie).', 11, UI_PALETTE.textSoft);
    intro.style.wordWrap = true;
    intro.style.wordWrapWidth = width;
    intro.style.lineHeight = 15;
    content.addChild(intro);
    y += intro.height + 8;
    const all = this.open.size === this.groups().length;
    const toggle = new PillButton(all ? 'Zwiń wszystko' : 'Rozwiń wszystko', () => {
      if (all) this.open.clear();
      else for (const g of this.groups()) this.open.add(g);
      this.rebuild();
    }, { width: 120, height: 26, fontSize: 10 });
    toggle.position.set(width - 60, y + 13);
    content.addChild(toggle);
    const count = label(`${this.entries.length} animacji`, 10, UI_PALETTE.textMuted);
    count.position.set(0, y + 6);
    content.addChild(count);
    y += 32;

    for (const group of this.groups()) {
      const list = this.entries.filter((e) => e.group === group);
      const isOpen = this.open.has(group);
      const header = groupHeader(group, list.length, isOpen, width, () => {
        if (this.host.scrolling) return;
        if (isOpen) this.open.delete(group);
        else this.open.add(group);
        this.rebuild();
      });
      header.position.set(0, y);
      content.addChild(header);
      y += GROUP_HEADER_H + GAP;
      if (!isOpen) continue;
      for (const entry of list) {
        const row = this.row(entry, width);
        row.position.set(12, y);
        content.addChild(row);
        y += row.height + GAP;
      }
      y += GAP;
    }
    return y + 12;
  }

  // ---------------------------------------------------------------------------

  private groups(): string[] {
    return [...new Set(this.entries.map((e) => e.group))];
  }

  private row(entry: AnimationEntry, width: number): Container {
    const row = new Container();
    const w = width - 12;
    const title = label(`▶  ${entry.label}`, 13, UI_PALETTE.text);
    title.position.set(12, 8);
    row.addChild(title);
    let h = 34;
    if (entry.hint) {
      const hint = label(entry.hint, 10, UI_PALETTE.textMuted);
      hint.style.wordWrap = true;
      hint.style.wordWrapWidth = w - 40;
      hint.position.set(34, 28);
      row.addChild(hint);
      h = 34 + hint.height + 4;
    }
    row.addChildAt(new Graphics().roundRect(0, 0, w, h, 8).fill({ color: STUDIO_COLORS.row }).stroke({ width: 1, color: STUDIO_COLORS.rowStroke, alpha: 0.6 }), 0);
    row.eventMode = 'static';
    row.cursor = 'pointer';
    row.on('pointertap', () => {
      if (!this.host.scrolling) this.playAt(this.entries.indexOf(entry));
    });
    return row;
  }

  private rebuild(): void {
    for (const child of this.host.content.removeChildren()) child.destroy({ children: true });
    this.host.setContentHeight(this.build(this.width));
  }
}
