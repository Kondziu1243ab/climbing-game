import { Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { drawnCount, drawnTexture } from '../../../art/drawnAssets';
import { UI_PALETTE } from '../../../art/palette';
import type { TextureEntry } from '../../../art/TextureFactory';
import { heroPieces } from '../heroAssets';
import { PillButton } from '../../../ui/PillButton';
import type { StudioBackdrop } from '../../../levels/types';
import { GROUP_LABELS, groupOfKey, label, MONO, type StudioTab, type TabHost } from '../studioKit';

const CELL = 92;
const GAP = 6;
const ALL = '*';
/** Colour of the "no drawing yet" placeholder. */
const PLACEHOLDER = 0xf0abfc;

/**
 * Asset browser: every texture the game bakes (read from the factory, so there is no list to keep
 * up to date), on white or on the game's own background of a section, as code-drawn art or as the
 * hand-drawn version (a placeholder until drawings exist, plan 03 stage Q).
 */
export class AssetsTab implements StudioTab {
  private entries: TextureEntry[] = [];
  private group = ALL;
  private backgroundOn = false;
  private drawnMode = false;
  private section = 0;
  private detail: number | null = null;
  private scale = 2;
  private backdrop: StudioBackdrop | null = null;
  private width = 1;

  constructor(private readonly host: TabHost) {
    const factory = host.engine.textures;
    host.level.studio?.bakeAssets(factory);
    heroPieces(factory);
    this.entries = factory.entries().sort((a, b) => a.key.localeCompare(b.key));
  }

  /** Number of assets (smoke check). */
  public get assetCount(): number {
    return this.entries.length;
  }

  public update(dt: number): void {
    this.backdrop?.update(dt);
  }

  public destroy(): void {
    this.backdrop?.destroy();
    this.backdrop = null;
  }

  public build(width: number): number {
    this.width = width;
    this.backdrop?.destroy();
    this.backdrop = null;
    return this.detail === null ? this.buildGrid() : this.buildDetail(this.detail);
  }

  private rebuild(): void {
    for (const child of this.host.content.removeChildren()) child.destroy({ children: true });
    this.host.setContentHeight(this.build(this.width));
  }

  private visible(): TextureEntry[] {
    return this.group === ALL ? this.entries : this.entries.filter((e) => groupOfKey(e.key) === this.group);
  }

  private groups(): string[] {
    return [...new Set(this.entries.map((e) => groupOfKey(e.key)))];
  }

  // ---- toolbar ------------------------------------------------------------------------------

  private toolbar(): number {
    const content = this.host.content;
    let y = 0;
    const chip = (text: string, active: boolean, x: number, yy: number, w: number, onTap: () => void) => {
      const b = new PillButton(text, onTap, { width: w, height: 24, fontSize: 10 });
      b.setActive(active);
      b.position.set(x + w / 2, yy + 12);
      content.addChild(b);
    };
    // Group chips, wrapped.
    const names: [string, string][] = [[ALL, 'Wszystko'], ...this.groups().map((g): [string, string] => [g, GROUP_LABELS[g] ?? g])];
    let x = 0;
    for (const [id, name] of names) {
      const w = Math.max(54, name.length * 7 + 16);
      if (x + w > this.width) {
        x = 0;
        y += 28;
      }
      chip(name, id === this.group, x, y, w, () => {
        this.group = id;
        this.detail = null;
        this.rebuild();
      });
      x += w + 4;
    }
    y += 32;
    // Switches: background, section, code / drawn.
    chip(this.backgroundOn ? 'Tło: gra' : 'Tło: białe', this.backgroundOn, 0, y, 92, () => {
      this.backgroundOn = !this.backgroundOn;
      this.rebuild();
    });
    const sections = this.host.level.studio?.sections ?? [];
    if (sections.length > 0) {
      chip(`Sekcja: ${sections[this.section]?.label ?? '-'}`, false, 96, y, 130, () => {
        this.section = (this.section + 1) % sections.length;
        this.backgroundOn = true;
        this.rebuild();
      });
    }
    chip(this.drawnMode ? 'Rysowane' : 'Kod', this.drawnMode, 230, y, 80, () => {
      this.drawnMode = !this.drawnMode;
      this.rebuild();
    });
    y += 30;
    const drawn = drawnCount(this.entries.map((e) => e.key));
    const info = label(`rysowane: ${drawn} / ${this.entries.length}   •   widoczne: ${this.visible().length}`, 9, UI_PALETTE.textMuted, true);
    info.position.set(0, y);
    content.addChild(info);
    return y + 18;
  }

  /** The background panel behind the assets: white, or the game's background of the section. */
  private addBackground(top: number, height: number): void {
    const content = this.host.content;
    const white = new Graphics().rect(0, top, this.width, height).fill({ color: 0xffffff });
    content.addChildAt(white, 0);
    const studio = this.host.level.studio;
    if (this.backgroundOn && studio) {
      this.backdrop = studio.backdrop(this.host.engine, this.section, this.width, height);
      this.backdrop.container.y = top;
      content.addChildAt(this.backdrop.container, 1);
    }
  }

  // ---- grid ---------------------------------------------------------------------------------

  private buildGrid(): number {
    let y = this.toolbar();
    const top = y;
    const list = this.visible();
    const columns = Math.max(1, Math.floor((this.width + GAP) / (CELL + GAP)));
    const rows = Math.ceil(list.length / columns);
    const height = Math.max(40, rows * (CELL + GAP) + GAP);
    this.addBackground(top, height);
    list.forEach((entry, i) => {
      const x = (i % columns) * (CELL + GAP) + GAP / 2;
      const cy = top + Math.floor(i / columns) * (CELL + GAP) + GAP / 2;
      const cell = this.card(entry, CELL, CELL - 14);
      cell.position.set(x, cy);
      cell.eventMode = 'static';
      cell.cursor = 'pointer';
      cell.on('pointertap', () => {
        this.detail = this.entries.indexOf(entry);
        this.host.scrollToTop();
        this.rebuild();
      });
      this.host.content.addChild(cell);
    });
    y = top + height;
    return y + 8;
  }

  /** A card: the asset scaled into a box, with its name below. */
  private card(entry: TextureEntry, size: number, box: number): Container {
    const card = new Container();
    const frame = new Graphics().roundRect(0, 0, size, size, 6).fill({ color: 0x000000, alpha: 0.06 }).stroke({ width: 1, color: 0x64748b, alpha: 0.5 });
    card.addChild(frame);
    const art = this.art(entry);
    const w = Math.max(1, art.texture.width);
    const h = Math.max(1, art.texture.height);
    const k = Math.min(1, (box - 8) / w, (box - 8) / h);
    art.container.scale.set(k);
    // The container origin is the drawing origin: shift so the texture's box is centred in the cell.
    art.container.position.set(size / 2 + (art.originX - 0.5) * w * k, (box + 4) / 2 + (art.originY - 0.5) * h * k);
    card.addChild(art.container);
    const name = new Text({ text: entry.key.split('/').slice(1).join('/') || entry.key, style: { fontFamily: MONO, fontSize: 7, fill: 0x334155, wordWrap: true, wordWrapWidth: size - 6 } });
    name.position.set(3, size - 13);
    name.style.breakWords = true;
    card.addChild(name);
    return card;
  }

  /** The asset (or its placeholder) as a container whose origin is the drawing's origin. */
  private art(entry: TextureEntry): { container: Container; texture: Texture; originX: number; originY: number } {
    const texture = entry.texture;
    const anchor = texture.defaultAnchor ?? { x: 0, y: 0 };
    const drawn = this.drawnMode ? drawnTexture(entry.key) : null;
    const container = new Container();
    if (this.drawnMode && !drawn) {
      // Placeholder: a dashed outline of the same size and anchor, "brak rysunku".
      const w = texture.width;
      const h = texture.height;
      const g = new Graphics();
      const left = -anchor.x * w;
      const top = -anchor.y * h;
      g.rect(left, top, w, h).fill({ color: PLACEHOLDER, alpha: 0.12 }).stroke({ width: 1, color: PLACEHOLDER });
      g.moveTo(left, top).lineTo(left + w, top + h).moveTo(left + w, top).lineTo(left, top + h).stroke({ width: 1, color: PLACEHOLDER, alpha: 0.5 });
      container.addChild(g);
    } else {
      container.addChild(new Sprite({ texture: drawn ?? texture, anchor }));
    }
    return { container, texture, originX: anchor.x, originY: anchor.y };
  }

  // ---- detail -------------------------------------------------------------------------------

  private buildDetail(index: number): number {
    const content = this.host.content;
    const list = this.visible();
    const entry = this.entries[index];
    let y = 0;
    const button = (text: string, x: number, w: number, onTap: () => void, active = false) => {
      const b = new PillButton(text, onTap, { width: w, height: 26, fontSize: 11 });
      b.setActive(active);
      b.position.set(x + w / 2, y + 13);
      content.addChild(b);
    };
    const step = (delta: number) => {
      const at = list.indexOf(entry);
      const next = list[(at + delta + list.length) % list.length];
      this.detail = this.entries.indexOf(next);
      this.rebuild();
    };
    button('← Lista', 0, 70, () => {
      this.detail = null;
      this.rebuild();
    });
    button('◀', 76, 36, () => step(-1));
    button('▶', 116, 36, () => step(1));
    [1, 2, 4].forEach((s, i) => button(`${s}×`, 160 + i * 44, 40, () => {
      this.scale = s;
      this.rebuild();
    }, this.scale === s));
    button(this.backgroundOn ? 'Tło: gra' : 'Tło: białe', 300, 92, () => {
      this.backgroundOn = !this.backgroundOn;
      this.rebuild();
    }, this.backgroundOn);
    y += 34;
    button(this.drawnMode ? 'Rysowane' : 'Kod', 0, 80, () => {
      this.drawnMode = !this.drawnMode;
      this.rebuild();
    }, this.drawnMode);
    const sections = this.host.level.studio?.sections ?? [];
    if (sections.length > 0) {
      button(`Sekcja: ${sections[this.section]?.label ?? '-'}`, 86, 130, () => {
        this.section = (this.section + 1) % sections.length;
        this.backgroundOn = true;
        this.rebuild();
      });
    }
    y += 34;

    const { texture } = entry;
    const panelH = Math.max(160, Math.ceil(texture.height * this.scale) + 60);
    this.addBackground(y, panelH);
    const art = this.art(entry);
    art.container.scale.set(this.scale);
    // The box centre goes to the panel centre; the container origin (the drawing origin) is marked below.
    art.container.position.set(this.width / 2 + (art.originX - 0.5) * texture.width * this.scale, y + panelH / 2 + (art.originY - 0.5) * texture.height * this.scale);
    content.addChild(art.container);
    const ox = art.container.x;
    const oy = art.container.y;
    const box = new Graphics()
      .rect(ox - art.originX * texture.width * this.scale, oy - art.originY * texture.height * this.scale, texture.width * this.scale, texture.height * this.scale)
      .stroke({ width: 1, color: 0x0ea5e9, alpha: 0.8 });
    const cross = new Graphics().moveTo(ox - 7, oy).lineTo(ox + 7, oy).moveTo(ox, oy - 7).lineTo(ox, oy + 7).stroke({ width: 1.5, color: 0xf0abfc });
    content.addChild(box, cross);
    y += panelH + 8;

    const group = groupOfKey(entry.key);
    const info = label(
      `${entry.key}\n${GROUP_LABELS[group] ?? group}  •  ${texture.width}×${texture.height}px  •  kotwica ${art.originX.toFixed(2)}, ${art.originY.toFixed(2)}  •  ${entry.owner ? `atlas ${entry.owner}` : 'osobna tekstura'}\n${drawnTexture(entry.key) ? 'rysunek: jest' : 'rysunek: brak (gra używa kodu)'}`,
      10,
      UI_PALETTE.text,
      true,
    );
    info.style.wordWrap = true;
    info.style.wordWrapWidth = this.width;
    info.position.set(0, y);
    content.addChild(info);
    return y + info.height + 12;
  }
}
