import { Container } from 'pixi.js';
import type { AnimationEntry, AnimationRun } from '../../../levels/types';
import { CLOCK_SPEEDS, type StudioScreen, type TabHost } from '../studioKit';
import { BACKGROUND_NAMES, StageBackground, type BackgroundMode } from './StageBackground';
import { ViewerFrame, type ToolSpec, type ZoomMode } from './ViewerFrame';

/** Settings of the animation player, kept between openings (owned by the animations tab). */
export interface AnimationViewSettings {
  /** 'game' follows the section the animation lives in. */
  background: BackgroundMode;
  zoom: ZoomMode;
}

/** Extra behaviour when the player shows a finished item instead of a plain animation. */
export interface ItemMode {
  /** How many textures the item is assembled from. */
  partsCount(entry: AnimationEntry): number;
  /** Shows the item's parts in the asset catalog. */
  showParts(entry: AnimationEntry): void;
}

export const DEFAULT_ANIMATION_VIEW: AnimationViewSettings = { background: 'checker', zoom: 'fit' };

const ZOOMS: [ZoomMode, string][] = [['fit', 'Dopasuj (cały ruch na ekranie)'], [0.5, '½×'], [1, '1× (jak w grze)'], [2, '2×']];

/**
 * Full-screen animation player: one animation of the level on the whole screen, framed so its whole
 * motion stays in the picture (`AnimationRun.view`), on the game's background of its section or a
 * plain one. Speed and replay at the bottom; ◀ ▶ step through every animation of the catalog.
 */
export class AnimationPlayer implements StudioScreen {
  public readonly container: Container;
  private readonly frame: ViewerFrame;
  private readonly background: StageBackground;
  private run: AnimationRun | null = null;

  constructor(
    private readonly host: TabHost,
    private readonly list: AnimationEntry[],
    private index: number,
    private readonly settings: AnimationViewSettings,
    private readonly item?: ItemMode,
  ) {
    this.background = new StageBackground(host.engine, host.level);
    const bar = [
      ...CLOCK_SPEEDS.map(([text, speed]) => ({ label: text, onTap: () => host.setSpeed(speed), active: () => host.speed === speed })),
      { label: '↻ Od nowa', onTap: () => this.replay() },
    ];
    this.frame = new ViewerFrame('← Katalog', () => host.closeScreen(), (d) => this.step(d), this.tools(), bar);
    this.frame.backdrop.addChild(this.background.container);
    this.container = this.frame.container;
    this.mount();
  }

  /** The animation on screen (smoke check). */
  public get current(): AnimationEntry {
    return this.list[this.index];
  }

  /** The running preview (smoke check). */
  public get running(): AnimationRun | null {
    return this.run;
  }

  /** Opens another animation by its index in the catalog. */
  public show(index: number): void {
    this.index = index;
    this.frame.resetView();
    this.mount();
  }

  public layout(width: number, height: number): void {
    this.frame.layout(width, height);
    const s = this.frame.stage;
    this.background.layout(s.x, s.y, s.width, s.height);
  }

  public update(dt: number): void {
    this.background.update(dt);
    if (!this.run) return;
    this.run.update(dt);
    this.frame.fit(this.run.view);
  }

  public destroy(): void {
    this.unmount();
    this.background.destroy();
    this.frame.destroy();
  }

  // ---------------------------------------------------------------------------

  private tools(): ToolSpec[] {
    const s = this.settings;
    const sections = this.host.level.studio?.sections ?? [];
    const parts: ToolSpec[] = this.item
      ? [
          {
            caption: () => `Części (${this.item!.partsCount(this.list[this.index])})`,
            items: () => [
              { text: 'Z czego ten element jest złożony. Pokażę je w katalogu osobno, każdą część można obejrzeć z bliska.' },
              { label: 'Pokaż części w katalogu', onTap: () => this.item!.showParts(this.list[this.index]) },
            ],
          },
        ]
      : [];
    return [
      ...parts,
      {
        caption: () => `Tło: ${BACKGROUND_NAMES[s.background]}`,
        items: () => [
          { text: 'Szachownica pokazuje i jasne, i świecące elementy. Gra: prawdziwe tło tej części poziomu, w której animacja występuje.' },
          ...(['checker', 'light', 'game', 'dark'] as BackgroundMode[]).map((mode) => ({
            label: mode === 'game' ? `Gra (${sections[this.run?.section ?? 0]?.label ?? 'sekcja'})` : BACKGROUND_NAMES[mode],
            active: s.background === mode,
            onTap: () => {
              s.background = mode;
              this.applyBackground();
            },
          })),
        ],
      },
      {
        caption: () => `Widok: ${s.zoom === 'fit' ? 'cały' : `${s.zoom}×`}`,
        items: () => [
          { text: 'Przeciągnij palcem, żeby przesunąć; kółkiem myszy powiększysz.' },
          ...ZOOMS.map(([zoom, name]) => ({
            label: name,
            active: s.zoom === zoom,
            onTap: () => {
              s.zoom = zoom;
              this.frame.zoom = zoom;
              this.frame.resetView();
            },
          })),
        ],
      },
      {
        caption: () => 'Opis',
        items: () => {
          const entry = this.list[this.index];
          return [{ text: entry.label }, { text: `Grupa: ${entry.group}` }, { text: entry.hint ?? 'Brak opisu.' }, { text: 'Animacja działa na prawdziwej logice i widokach gry, na zegarze Studia (prędkość na dole).' }];
        },
      },
    ];
  }

  private replay(): void {
    this.host.clock.clear();
    this.run?.replay();
  }

  private step(delta: number): void {
    this.show((this.index + delta + this.list.length) % this.list.length);
  }

  private unmount(): void {
    // Tweens the preview queued on the shared studio clock must not outlive its views.
    this.host.clock.clear();
    this.run?.destroy();
    this.run = null;
  }

  private mount(): void {
    this.unmount();
    const entry = this.list[this.index];
    const container = new Container();
    this.frame.world.addChild(container);
    this.run = entry.mount({ engine: this.host.engine, clock: this.host.clock, container });
    // A finished item is shown assembled: one tick so every view sits where it belongs.
    if (this.item) this.run.update(1 / 30);
    this.frame.zoom = this.settings.zoom;
    this.applyBackground();
    this.frame.setTitle(entry.label, `${entry.group} • ${this.index + 1} / ${this.list.length}`);
    this.frame.setFooter(entry.hint ?? '');
    this.frame.fit(this.run.view);
    this.frame.refresh();
  }

  private applyBackground(): void {
    this.background.set(this.settings.background, this.run?.section ?? 0);
  }
}
