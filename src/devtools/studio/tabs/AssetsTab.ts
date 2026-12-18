import { Container, Graphics, Rectangle, Text, TilingSprite, type Texture } from 'pixi.js';
import { drawnCount } from '../../../art/drawnAssets';
import { UI_PALETTE } from '../../../art/palette';
import type { TextureEntry } from '../../../art/TextureFactory';
import type { AnimationEntry } from '../../../levels/types';
import { PillButton } from '../../../ui/PillButton';
import { heroPieces } from '../heroAssets';
import { AnimationPlayer, DEFAULT_ANIMATION_VIEW, type AnimationViewSettings } from '../screens/AnimationPlayer';
import { AssetViewer, DEFAULT_ASSET_VIEW, type AssetViewSettings } from '../screens/AssetViewer';
import { checkerTexture, GROUP_HEADER_H, GROUP_LABELS, groupHeader, groupOfKey, label, MONO, STUDIO_TEX, thumbnail, type StudioTab, type TabHost } from '../studioKit';

const CELL = 96;
const GAP = 6;
/** Longest side of a finished item's thumbnail texture (px). */
const THUMB_PX = 256;

export type AssetsMode = 'items' | 'parts';

/**
 * Asset catalog in two categories. "Gotowe elementy" (the default) shows whole things as the player
 * sees them (a jet, a door, a window with its scientist); "Części" shows every texture they are
 * assembled from. A finished item opens full screen and has a "Części" toolbox that narrows the parts
 * catalog to just its textures. Parts open in `AssetViewer`, finished items in `AnimationPlayer`
 * (paused, assembled). Groups are collapsible; the catalogs use the whole width.
 */
export class AssetsTab implements StudioTab {
  private readonly entries: TextureEntry[];
  private readonly items: AnimationEntry[];
  private mode: AssetsMode;
  /** When set, the parts catalog shows only the parts of this item. */
  private only: { item: AnimationEntry; keys: Set<string> } | null = null;
  private readonly openItems = new Set<string>();
  private readonly openParts = new Set<string>();
  private readonly settings: AssetViewSettings = { ...DEFAULT_ASSET_VIEW };
  private readonly itemSettings: AnimationViewSettings = { ...DEFAULT_ANIMATION_VIEW };
  /** Thumbnails of the finished items, drawn from their real views the first time a group opens. */
  private readonly thumbs = new Map<AnimationEntry, Texture | null>();
  private width = 1;

  constructor(private readonly host: TabHost) {
    const factory = host.engine.textures;
    host.level.studio?.bakeAssets(factory);
    heroPieces(factory);
    // The studio's own helpers (checkerboard, ...) are not game assets.
    this.entries = factory
      .entries()
      .filter((e) => !e.key.startsWith(STUDIO_TEX))
      .sort((a, b) => a.key.localeCompare(b.key));
    this.items = host.level.studio?.items?.() ?? [];
    this.mode = this.items.length > 0 ? 'items' : 'parts';
    const first = this.items[0]?.group;
    if (first) this.openItems.add(first);
  }

  // ---- smoke hooks --------------------------------------------------------------------------

  /** Number of parts, i.e. every texture (smoke check). */
  public get assetCount(): number {
    return this.entries.length;
  }

  /** Texture groups in catalog order (smoke check). */
  public groups(): string[] {
    return [...new Set(this.entries.map((e) => groupOfKey(e.key)))];
  }

  /** The finished items (smoke check). */
  public get itemList(): readonly AnimationEntry[] {
    return this.items;
  }

  public get currentMode(): AssetsMode {
    return this.mode;
  }

  /** Shared viewer settings (smoke check: background, drawn mode). */
  public get viewSettings(): AssetViewSettings {
    return this.settings;
  }

  public setMode(mode: AssetsMode): void {
    this.mode = mode;
    this.only = null;
    this.host.scrollToTop();
    this.rebuild();
  }

  /** Opens the viewer on the `index`-th part of a group (smoke check and taps). */
  public openAsset(group: string, index = 0): AssetViewer {
    const list = this.partsInGroup(group);
    const viewer = new AssetViewer(this.host, list, Math.min(index, list.length - 1), this.settings, GROUP_LABELS[group] ?? group);
    this.host.openScreen(viewer);
    return viewer;
  }

  /** Opens a finished item full screen, assembled and paused. */
  public openItem(index: number): AnimationPlayer {
    const player = new AnimationPlayer(this.host, this.items, index, this.itemSettings, {
      partsCount: (entry) => this.partsOf(entry).length,
      showParts: (entry) => this.showPartsOf(entry),
    });
    this.host.openScreen(player);
    this.host.setSpeed(0);
    return player;
  }

  /** The parts of an item: every texture whose key starts with one of its prefixes. */
  public partsOf(item: AnimationEntry): TextureEntry[] {
    const prefixes = item.parts ?? [];
    return this.entries.filter((e) => prefixes.some((p) => e.key.startsWith(p)));
  }

  /** Narrows the parts catalog to one item's parts and shows it. */
  public showPartsOf(item: AnimationEntry): void {
    const parts = this.partsOf(item);
    this.only = { item, keys: new Set(parts.map((e) => e.key)) };
    this.mode = 'parts';
    this.openParts.clear();
    for (const e of parts) this.openParts.add(groupOfKey(e.key));
    this.host.closeScreen();
    this.host.scrollToTop();
    this.rebuild();
  }

  public update(): void {}

  public destroy(): void {
    for (const texture of this.thumbs.values()) texture?.destroy(true);
    this.thumbs.clear();
  }

  // ---- layout -------------------------------------------------------------------------------

  public build(width: number): number {
    this.width = width;
    let y = this.modeSwitch();
    y = this.mode === 'items' ? this.buildItems(y) : this.buildParts(y);
    return y + 12;
  }

  private rebuild(): void {
    for (const child of this.host.content.removeChildren()) child.destroy({ children: true });
    this.host.setContentHeight(this.build(this.width));
  }

  /** The two categories as big tabs, then a one-line explanation of the chosen one. */
  private modeSwitch(): number {
    const content = this.host.content;
    const width = this.width;
    if (this.items.length === 0) return 0;
    const half = (width - GAP) / 2;
    const make = (text: string, mode: AssetsMode, x: number) => {
      const b = new PillButton(text, () => this.setMode(mode), { width: half, height: 40, fontSize: 12 });
      b.setActive(this.mode === mode);
      b.position.set(x + half / 2, 20);
      content.addChild(b);
    };
    make(`Gotowe elementy (${this.items.length})`, 'items', 0);
    make(`Części (${this.entries.length})`, 'parts', half + GAP);
    const text =
      this.mode === 'items'
        ? 'Całe rzeczy tak, jak widzi je gracz. Dotknij elementu, żeby obejrzeć go na całym ekranie; stamtąd przycisk „Części” pokaże, z czego jest złożony.'
        : this.only
          ? `Części elementu: ${this.only.item.label}.`
          : 'Każda tekstura gry osobno: kawałki, z których składają się gotowe elementy, oraz wszystko, co nie jest elementem (światło, cząsteczki, UI).';
    const intro = label(text, 11, UI_PALETTE.textSoft);
    intro.style.wordWrap = true;
    intro.style.wordWrapWidth = width;
    intro.style.lineHeight = 15;
    intro.position.set(0, 50);
    content.addChild(intro);
    let y = 50 + intro.height + 8;
    if (this.only) {
      const clear = new PillButton('Pokaż wszystkie części', () => {
        this.only = null;
        this.rebuild();
      }, { width: 170, height: 26, fontSize: 10 });
      clear.position.set(85, y + 13);
      content.addChild(clear);
      const back = new PillButton('◀ Wróć do elementu', () => {
        const index = this.items.indexOf(this.only!.item);
        this.openItem(Math.max(0, index));
      }, { width: 150, height: 26, fontSize: 10 });
      back.position.set(170 + GAP + 75, y + 13);
      content.addChild(back);
      y += 32;
    }
    return y;
  }

  private expandToggle(open: Set<string>, all: string[], y: number, caption: string): number {
    const content = this.host.content;
    const every = all.every((g) => open.has(g));
    const info = label(caption, 10, UI_PALETTE.textMuted);
    info.position.set(0, y + 6);
    content.addChild(info);
    const toggle = new PillButton(every ? 'Zwiń wszystko' : 'Rozwiń wszystko', () => {
      if (every) open.clear();
      else for (const g of all) open.add(g);
      this.rebuild();
    }, { width: 120, height: 26, fontSize: 10 });
    toggle.position.set(this.width - 60, y + 13);
    content.addChild(toggle);
    return y + 32;
  }

  private columns(): { columns: number; cell: number } {
    const columns = Math.max(2, Math.floor((this.width + GAP) / (CELL + GAP)));
    return { columns, cell: (this.width - GAP * (columns - 1)) / columns };
  }

  // ---- finished items -----------------------------------------------------------------------

  private itemGroups(): string[] {
    return [...new Set(this.items.map((i) => i.group))];
  }

  private buildItems(top: number): number {
    const content = this.host.content;
    const groups = this.itemGroups();
    let y = this.expandToggle(this.openItems, groups, top, `${this.items.length} gotowych elementów`);
    for (const group of groups) {
      const list = this.items.filter((i) => i.group === group);
      const isOpen = this.openItems.has(group);
      const header = groupHeader(group, list.length, isOpen, this.width, () => {
        if (this.host.scrolling) return;
        if (isOpen) this.openItems.delete(group);
        else this.openItems.add(group);
        this.rebuild();
      }, isOpen ? [] : list.map((i) => this.thumbOf(i)).filter((t): t is Texture => !!t));
      header.position.set(0, y);
      content.addChild(header);
      y += GROUP_HEADER_H + GAP;
      if (isOpen) y = this.itemGrid(list, y) + GAP * 2;
    }
    return y;
  }

  private itemGrid(list: AnimationEntry[], top: number): number {
    const { columns, cell } = this.columns();
    const checker = checkerTexture(this.host.engine.textures);
    const rowH = cell + 44;
    list.forEach((entry, i) => {
      const card = new Container();
      card.position.set((i % columns) * (cell + GAP), top + Math.floor(i / columns) * (rowH + GAP));
      card.addChild(new TilingSprite({ texture: checker, width: cell, height: cell }));
      const thumb = this.thumbOf(entry);
      if (thumb) card.addChild(thumbnail(thumb, cell - 12, cell / 2, cell / 2));
      card.addChild(new Graphics().rect(0, 0, cell, cell).stroke({ width: 1, color: UI_PALETTE.buttonStroke }));
      const name = label(entry.label, 11, UI_PALETTE.text);
      name.style.wordWrap = true;
      name.style.wordWrapWidth = cell;
      name.style.lineHeight = 13;
      name.position.set(0, cell + 3);
      const count = label(`${this.partsOf(entry).length} części`, 9, UI_PALETTE.textMuted);
      count.position.set(0, rowH - 12);
      card.addChild(name, count);
      card.eventMode = 'static';
      card.cursor = 'pointer';
      card.on('pointertap', () => {
        if (!this.host.scrolling) this.openItem(this.items.indexOf(entry));
      });
      this.host.content.addChild(card);
    });
    return top + Math.ceil(list.length / columns) * (rowH + GAP);
  }

  /** The thumbnail of a finished item: its real view, rendered once into a small texture. */
  private thumbOf(entry: AnimationEntry): Texture | null {
    if (this.thumbs.has(entry)) return this.thumbs.get(entry) ?? null;
    let texture: Texture | null = null;
    try {
      const container = new Container();
      const run = entry.mount({ engine: this.host.engine, clock: this.host.clock, container });
      run.update(1 / 30);
      // The player's frame leaves room for the motion; a thumbnail of a hazard shows the thing itself.
      const crop = entry.group === 'Przeszkody';
      const v = run.view;
      // Full-width hazards (arms and clamps in the shaft walls) keep their width.
      const w = v.width * (crop && v.width < 400 ? 0.55 : 1);
      const h = v.height * (crop ? 0.55 : 1);
      const resolution = Math.min(1, THUMB_PX / Math.max(w, h));
      texture = this.host.engine.app.renderer.generateTexture({
        target: container,
        frame: new Rectangle(v.x + (v.width - w) / 2, v.y + (v.height - h) / 2, w, h),
        resolution,
        antialias: true,
        clearColor: [0, 0, 0, 0],
      });
      run.destroy();
    } catch {
      texture = null;
    }
    this.thumbs.set(entry, texture);
    return texture;
  }

  // ---- parts --------------------------------------------------------------------------------

  private visibleParts(): TextureEntry[] {
    return this.only ? this.entries.filter((e) => this.only!.keys.has(e.key)) : this.entries;
  }

  private partsInGroup(group: string): TextureEntry[] {
    return this.visibleParts().filter((e) => groupOfKey(e.key) === group);
  }

  private partGroups(): string[] {
    return [...new Set(this.visibleParts().map((e) => groupOfKey(e.key)))];
  }

  private buildParts(top: number): number {
    const content = this.host.content;
    const groups = this.partGroups();
    const drawn = drawnCount(this.visibleParts().map((e) => e.key));
    let y = this.expandToggle(this.openParts, groups, top, `${this.visibleParts().length} części w ${groups.length} grupach  •  rysowane: ${drawn} / ${this.visibleParts().length}`);
    for (const group of groups) {
      const list = this.partsInGroup(group);
      const isOpen = this.openParts.has(group);
      const header = groupHeader(GROUP_LABELS[group] ?? group, list.length, isOpen, this.width, () => {
        if (this.host.scrolling) return;
        if (isOpen) this.openParts.delete(group);
        else this.openParts.add(group);
        this.rebuild();
      }, list.slice(0, 4).map((e) => e.texture));
      header.position.set(0, y);
      content.addChild(header);
      y += GROUP_HEADER_H + GAP;
      if (isOpen) y = this.partGrid(group, list, y) + GAP * 2;
    }
    return y;
  }

  private partGrid(group: string, list: TextureEntry[], top: number): number {
    const { columns, cell } = this.columns();
    const checker = checkerTexture(this.host.engine.textures);
    list.forEach((entry, i) => {
      const card = new Container();
      card.position.set((i % columns) * (cell + GAP), top + Math.floor(i / columns) * (cell + 18 + GAP));
      card.addChild(new TilingSprite({ texture: checker, width: cell, height: cell }), thumbnail(entry.texture, cell - 12, cell / 2, cell / 2));
      card.addChild(new Graphics().rect(0, 0, cell, cell).stroke({ width: 1, color: UI_PALETTE.buttonStroke }));
      const name = new Text({ text: entry.key.split('/').slice(1).join('/') || entry.key, style: { fontFamily: MONO, fontSize: 9, fill: UI_PALETTE.textSoft } });
      name.scale.set(Math.min(1, cell / Math.max(1, name.width)));
      name.position.set(0, cell + 3);
      card.addChild(name);
      card.eventMode = 'static';
      card.cursor = 'pointer';
      card.on('pointertap', () => {
        if (!this.host.scrolling) this.openAsset(group, i);
      });
      this.host.content.addChild(card);
    });
    return top + Math.ceil(list.length / columns) * (cell + 18 + GAP);
  }
}
