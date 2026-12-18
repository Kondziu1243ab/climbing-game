import { Container, Graphics, Sprite } from 'pixi.js';
import { DRAWN_ASSETS } from '../../../art/drawnAssets';
import type { TextureEntry } from '../../../art/TextureFactory';
import { GROUP_LABELS, groupOfKey, STUDIO_COLORS, type StudioScreen, type TabHost } from '../studioKit';
import { BACKGROUND_NAMES, StageBackground, type BackgroundMode } from './StageBackground';
import { ViewerFrame, type ToolSpec, type ZoomMode } from './ViewerFrame';

/** Settings of the asset viewer, kept between openings (owned by the assets tab). */
export interface AssetViewSettings {
  background: BackgroundMode;
  section: number;
  drawn: boolean;
  zoom: ZoomMode;
  bounds: boolean;
  anchor: boolean;
}

export const DEFAULT_ASSET_VIEW: AssetViewSettings = { background: 'checker', section: 0, drawn: false, zoom: 'fit', bounds: true, anchor: true };

const ZOOMS: [ZoomMode, string][] = [['fit', 'Dopasuj do ekranu'], [1, '1× (jak w grze)'], [2, '2×'], [4, '4×'], [8, '8×']];

/**
 * Full-screen viewer of one texture: the asset in the middle of the screen on a chosen background,
 * as code-drawn art or as the hand-drawn version (placeholder until it exists), with its bounds and
 * anchor marked. ◀ ▶ step through the group it was opened from; drag pans, the wheel zooms.
 */
export class AssetViewer implements StudioScreen {
  public readonly container: Container;
  private readonly frame: ViewerFrame;
  private readonly background: StageBackground;
  private art: { container: Container; width: number; height: number; ax: number; ay: number } | null = null;

  constructor(
    private readonly host: TabHost,
    private readonly list: TextureEntry[],
    private index: number,
    private readonly settings: AssetViewSettings,
    private readonly groupName: string,
  ) {
    this.background = new StageBackground(host.engine, host.level);
    this.frame = new ViewerFrame('← Katalog', () => host.closeScreen(), (d) => this.step(d), this.tools(), [
      { label: '−', onTap: () => this.frame.zoomBy(1 / 1.5) },
      { label: 'Dopasuj', onTap: () => this.setZoom('fit'), active: () => this.settings.zoom === 'fit' && (this.frame?.zoomFactor ?? 1) === 1 },
      { label: '+', onTap: () => this.frame.zoomBy(1.5) },
    ]);
    this.frame.backdrop.addChild(this.background.container);
    this.container = this.frame.container;
    this.show();
  }

  /** The texture on screen (smoke check). */
  public get currentKey(): string {
    return this.list[this.index].key;
  }

  public layout(width: number, height: number): void {
    this.frame.layout(width, height);
    const s = this.frame.stage;
    this.background.layout(s.x, s.y, s.width, s.height);
  }

  public update(dt: number): void {
    this.background.update(dt);
    if (!this.art) return;
    const { width, height, ax, ay } = this.art;
    this.frame.fit({ x: -ax * width, y: -ay * height, width, height });
    this.drawMarks();
  }

  public destroy(): void {
    this.background.destroy();
    this.frame.destroy();
  }

  // ---------------------------------------------------------------------------

  private tools(): ToolSpec[] {
    const s = this.settings;
    const sections = this.host.level.studio?.sections ?? [];
    return [
      {
        caption: () => `Tło: ${s.background === 'game' ? sections[s.section]?.label ?? 'gra' : BACKGROUND_NAMES[s.background]}`,
        items: () => [
          { text: 'Na czym leży element. Szachownica dobrze pokazuje i jasne, i ciemne kształty.' },
          ...(['checker', 'white', 'dark'] as BackgroundMode[]).map((mode) => ({
            label: BACKGROUND_NAMES[mode],
            active: s.background === mode,
            onTap: () => this.setBackground(mode, s.section),
          })),
          ...sections.map((section, i) => ({
            label: `Tło gry: ${section.label}`,
            active: s.background === 'game' && s.section === i,
            onTap: () => this.setBackground('game', i),
          })),
        ],
      },
      {
        caption: () => (s.drawn ? 'Wersja: rysunek' : 'Wersja: kod'),
        items: () => [
          { text: 'Kod: grafika rysowana kodem. Rysunek: podmiana z pliku assets/drawn/<klucz>.svg (różowy zarys „brak rysunku”, jeśli go nie ma). Gra używa rysunku, gdy plik istnieje.' },
          { label: 'Kod', active: !s.drawn, onTap: () => this.setDrawn(false) },
          { label: 'Rysunek (podmiana)', active: s.drawn, onTap: () => this.setDrawn(true) },
        ],
      },
      {
        caption: () => `Skala: ${s.zoom === 'fit' ? 'dopasuj' : `${s.zoom}×`}`,
        items: () => [
          ...ZOOMS.map(([zoom, name]) => ({ label: name, active: s.zoom === zoom, onTap: () => this.setZoom(zoom) })),
          { label: 'Niebieska ramka: granice tekstury', active: s.bounds, onTap: () => (s.bounds = !s.bounds) },
          { label: 'Różowy krzyżyk: kotwica', active: s.anchor, onTap: () => (s.anchor = !s.anchor) },
        ],
      },
      {
        caption: () => 'Info',
        items: () => {
          const entry = this.list[this.index];
          const t = entry.texture;
          const anchor = t.defaultAnchor ?? { x: 0, y: 0 };
          const group = groupOfKey(entry.key);
          return [
            { text: `Klucz: ${entry.key}` },
            { text: `Grupa: ${GROUP_LABELS[group] ?? group}` },
            { text: `Rozmiar: ${Math.round(t.width)} × ${Math.round(t.height)} px` },
            { text: `Kotwica (punkt zaczepienia): ${anchor.x.toFixed(2)}, ${anchor.y.toFixed(2)} — tu gra przykłada element, rysunek musi mieć ją w tym samym miejscu.` },
            { text: entry.owner ? `Zapisany w atlasie „${entry.owner}”.` : 'Osobna tekstura (poza atlasem).' },
            { text: entry.key in DRAWN_ASSETS ? `Rysunek: jest (assets/drawn/${DRAWN_ASSETS[entry.key]}) — gra używa rysunku.` : 'Rysunek: brak (gra używa grafiki z kodu).' },
          ];
        },
      },
    ];
  }

  private setBackground(mode: BackgroundMode, section: number): void {
    this.settings.background = mode;
    this.settings.section = section;
    this.background.set(mode, section);
  }

  private setDrawn(drawn: boolean): void {
    this.settings.drawn = drawn;
    this.show();
  }

  private setZoom(zoom: ZoomMode): void {
    this.settings.zoom = zoom;
    this.frame.zoom = zoom;
    this.frame.resetView();
  }

  private step(delta: number): void {
    this.index = (this.index + delta + this.list.length) % this.list.length;
    this.frame.resetView();
    this.show();
  }

  private show(): void {
    const entry = this.list[this.index];
    const texture = entry.texture;
    if (this.art) this.art.container.destroy({ children: true });
    const anchor = texture.defaultAnchor ?? { x: 0, y: 0 };
    const container = new Container();
    const textures = this.host.engine.textures;
    const drawn = this.settings.drawn ? textures.version(entry.key, 'drawn') : null;
    const code = this.settings.drawn ? null : textures.version(entry.key, 'code');
    const w = texture.width;
    const h = texture.height;
    if (this.settings.drawn && !drawn) {
      // Placeholder: an outline of the same size and anchor, "brak rysunku".
      const left = -anchor.x * w;
      const top = -anchor.y * h;
      const g = new Graphics()
        .rect(left, top, w, h)
        .fill({ color: STUDIO_COLORS.placeholder, alpha: 0.15 })
        .stroke({ width: 1, color: STUDIO_COLORS.placeholder })
        .moveTo(left, top)
        .lineTo(left + w, top + h)
        .moveTo(left + w, top)
        .lineTo(left, top + h)
        .stroke({ width: 1, color: STUDIO_COLORS.placeholder, alpha: 0.5 });
      container.addChild(g);
    } else {
      // A sprite of the shared texture: destroyed with `children: true` only, never `destroy(true)`.
      container.addChild(new Sprite({ texture: drawn ?? code ?? texture, anchor }));
    }
    this.frame.world.addChild(container);
    this.art = { container, width: w, height: h, ax: anchor.x, ay: anchor.y };
    this.frame.zoom = this.settings.zoom;
    this.background.set(this.settings.background, this.settings.section);
    const group = groupOfKey(entry.key);
    this.frame.setTitle(entry.key.split('/').slice(1).join('/') || entry.key, `${GROUP_LABELS[group] ?? this.groupName} • ${this.index + 1} / ${this.list.length}`);
    this.frame.setFooter(`${entry.key}  •  ${Math.round(w)}×${Math.round(h)} px${this.settings.drawn ? (drawn ? '  •  rysunek' : '  •  brak rysunku') : ''}\nPrzeciągnij, żeby przesunąć; kółko myszy lub − / + powiększa. ◀ ▶ — poprzedni / następny element grupy.`);
    this.frame.refresh();
  }

  private drawMarks(): void {
    const g = this.frame.overlay.clear();
    if (!this.art) return;
    const { width, height, ax, ay } = this.art;
    const k = this.frame.scale;
    const o = this.frame.toScreen(0, 0);
    if (this.settings.bounds) {
      g.rect(o.x - ax * width * k, o.y - ay * height * k, width * k, height * k).stroke({ width: 1.5, color: STUDIO_COLORS.bounds, alpha: 0.9 });
    }
    if (this.settings.anchor) {
      g.moveTo(o.x - 10, o.y).lineTo(o.x + 10, o.y).moveTo(o.x, o.y - 10).lineTo(o.x, o.y + 10).stroke({ width: 2, color: STUDIO_COLORS.anchor });
      g.circle(o.x, o.y, 4).stroke({ width: 1.5, color: STUDIO_COLORS.anchor });
    }
  }
}
