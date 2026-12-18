import { Container, Graphics, Text, TilingSprite } from 'pixi.js';
import { drawnCount } from '../../../art/drawnAssets';
import { UI_PALETTE } from '../../../art/palette';
import type { TextureEntry } from '../../../art/TextureFactory';
import { PillButton } from '../../../ui/PillButton';
import { heroPieces } from '../heroAssets';
import { AssetViewer, DEFAULT_ASSET_VIEW, type AssetViewSettings } from '../screens/AssetViewer';
import { checkerTexture, GROUP_HEADER_H, GROUP_LABELS, groupHeader, groupOfKey, label, MONO, STUDIO_TEX, thumbnail, type StudioTab, type TabHost } from '../studioKit';

const CELL = 96;
const GAP = 6;

/**
 * Asset catalog: every texture the game bakes (read from the factory, so there is no list to keep
 * up to date), in collapsible groups. Tapping an asset opens it full screen (`AssetViewer`) with the
 * toolboxes: background (checkerboard, white, dark, the game's own), code / hand-drawn, scale, info.
 */
export class AssetsTab implements StudioTab {
  private readonly entries: TextureEntry[];
  private readonly open = new Set<string>();
  private readonly settings: AssetViewSettings = { ...DEFAULT_ASSET_VIEW };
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
  }

  /** Number of assets (smoke check). */
  public get assetCount(): number {
    return this.entries.length;
  }

  /** Texture groups in catalog order (smoke check). */
  public groups(): string[] {
    return [...new Set(this.entries.map((e) => groupOfKey(e.key)))];
  }

  /** Opens the viewer on the `index`-th asset of a group (smoke check and taps). */
  public openAsset(group: string, index = 0): AssetViewer {
    const list = this.inGroup(group);
    const viewer = new AssetViewer(this.host, list, Math.min(index, list.length - 1), this.settings, GROUP_LABELS[group] ?? group);
    this.host.openScreen(viewer);
    return viewer;
  }

  /** Shared viewer settings (smoke check: background, drawn mode). */
  public get viewSettings(): AssetViewSettings {
    return this.settings;
  }

  public update(): void {}

  public destroy(): void {}

  public build(width: number): number {
    this.width = width;
    const content = this.host.content;
    let y = 0;
    const intro = label('Dotknij grupy, żeby ją rozwinąć, a potem elementu, żeby otworzyć go na całym ekranie (tło, skala, wersja rysowana i opis są tam w przybornikach u góry).', 11, UI_PALETTE.textSoft);
    intro.style.wordWrap = true;
    intro.style.wordWrapWidth = width;
    intro.style.lineHeight = 15;
    content.addChild(intro);
    y += intro.height + 6;
    const drawn = drawnCount(this.entries.map((e) => e.key));
    const stats = label(`${this.entries.length} elementów w ${this.groups().length} grupach  •  rysowane: ${drawn} / ${this.entries.length}`, 10, UI_PALETTE.textMuted);
    stats.position.set(0, y);
    content.addChild(stats);
    const all = this.open.size === this.groups().length;
    const toggle = new PillButton(all ? 'Zwiń wszystko' : 'Rozwiń wszystko', () => {
      if (all) this.open.clear();
      else for (const g of this.groups()) this.open.add(g);
      this.rebuild();
    }, { width: 120, height: 26, fontSize: 10 });
    toggle.position.set(width - 60, y + 6);
    content.addChild(toggle);
    y += 28;

    for (const group of this.groups()) {
      const list = this.inGroup(group);
      const isOpen = this.open.has(group);
      const header = groupHeader(GROUP_LABELS[group] ?? group, list.length, isOpen, width, () => {
        if (this.host.scrolling) return;
        if (isOpen) this.open.delete(group);
        else this.open.add(group);
        this.rebuild();
      }, list.slice(0, 4).map((e) => e.texture));
      header.position.set(0, y);
      content.addChild(header);
      y += GROUP_HEADER_H + GAP;
      if (isOpen) y = this.grid(group, list, y) + GAP * 2;
    }
    return y + 12;
  }

  // ---------------------------------------------------------------------------

  private inGroup(group: string): TextureEntry[] {
    return this.entries.filter((e) => groupOfKey(e.key) === group);
  }

  private rebuild(): void {
    for (const child of this.host.content.removeChildren()) child.destroy({ children: true });
    this.host.setContentHeight(this.build(this.width));
  }

  private grid(group: string, list: TextureEntry[], top: number): number {
    const columns = Math.max(2, Math.floor((this.width + GAP) / (CELL + GAP)));
    const cell = (this.width - GAP * (columns - 1)) / columns;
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
    const rows = Math.ceil(list.length / columns);
    return top + rows * (cell + 18 + GAP);
  }
}
