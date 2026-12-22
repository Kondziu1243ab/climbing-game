import { Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import type { AnimClock } from '../../anim/AnimClock';
import { UI_FONT } from '../../app/fonts';
import { UI_PALETTE } from '../../art/palette';
import type { Engine } from '../../engine/Engine';
import type { LevelModule } from '../../levels/types';

export const MONO = 'ui-monospace, Menlo, Consolas, monospace';

/** A text label of the studio UI (a dev tool: Polish only, no i18n). */
export function label(text: string, size = 11, color: number = UI_PALETTE.textMuted, mono = false): Text {
  return new Text({ text, style: { fontFamily: mono ? MONO : UI_FONT, fontSize: size, fontWeight: '600', fill: color } });
}

/** What a studio tab gets from the scene. */
export interface TabHost {
  readonly engine: Engine;
  /** The level the studio shows (assets, backdrop, animations). */
  readonly level: LevelModule;
  /** Studio world clock: 1× / ¼× / pause. */
  readonly clock: AnimClock;
  /** Scrollable content of the tab. */
  readonly content: Container;
  /** Visible height of the content area (px). */
  readonly viewportHeight: number;
  /** The scene asks the tab to scroll back to its top (e.g. after opening a preview). */
  scrollToTop(): void;
  /** The tab changed its own content height (after a rebuild). */
  setContentHeight(height: number): void;
  /** Pause / slow motion of the studio clock. */
  setSpeed(speed: number): void;
  /** Current speed of the studio clock (0 = paused). */
  readonly speed: number;
  /** True while the finger is scrolling the content (a tap at the end of a scroll is ignored). */
  readonly scrolling: boolean;
  /** Opens a full-screen view over the studio (the tab keeps its state underneath). */
  openScreen(screen: StudioScreen, onClose?: () => void): void;
  /** Closes the full-screen view and shows the tab again (then runs the screen's `onClose`). */
  closeScreen(): void;
}

/** A full-screen view of the studio (asset viewer, animation player). */
export interface StudioScreen {
  readonly container: Container;
  layout(width: number, height: number): void;
  /** World time of the studio clock (already slowed or paused). */
  update(dt: number): void;
  destroy(): void;
}

/** A tab of the studio: builds its content, ticks, and frees what it made. */
export interface StudioTab {
  /** Fills `host.content`; returns the content height. */
  build(width: number): number;
  /** World time of the studio clock (already slowed or paused). */
  update(dt: number): void;
  destroy(): void;
}

/** 1× / ½× / ¼× / pause buttons share this speed list. */
export const CLOCK_SPEEDS: readonly [string, number][] = [['▶ 1×', 1], ['½×', 0.5], ['¼×', 0.25], ['❚❚', 0]];

/** Colours of the studio's own UI (a dev tool, so they are not game palette tokens). */
export const STUDIO_COLORS = {
  checkerA: 0x475569,
  checkerB: 0x64748b,
  white: 0xffffff,
  light: 0xe2e8f0,
  dark: 0x0b1220,
  row: 0x0f1e2e,
  rowOpen: 0x13314a,
  rowStroke: 0x2b4a63,
  panel: 0x071423,
  /** Texture bounds and anchor marks of the asset viewer. */
  bounds: 0x38bdf8,
  anchor: 0xf472b6,
  /** "No drawing yet" placeholder. */
  placeholder: 0xf0abfc,
} as const;

/** The studio's checkerboard tile (texture key under `studio/`, released when the studio closes). */
export function checkerTexture(factory: Engine['textures']): Texture {
  return factory.bake(`${STUDIO_TEX}checker`, () => {
    const g = new Graphics();
    g.rect(0, 0, 16, 16).fill({ color: STUDIO_COLORS.checkerA });
    g.rect(0, 0, 8, 8).fill({ color: STUDIO_COLORS.checkerB });
    g.rect(8, 8, 8, 8).fill({ color: STUDIO_COLORS.checkerB });
    return g;
  });
}

/** A texture scaled into a `size` box (shrunk only), centred on (cx, cy). */
export function thumbnail(texture: Texture, size: number, cx: number, cy: number): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  const k = Math.min(1, size / Math.max(1, texture.width), size / Math.max(1, texture.height));
  sprite.scale.set(k);
  sprite.position.set(cx, cy);
  return sprite;
}

/**
 * A collapsible group header of a catalog: "▸ Name   (count)" on a full-width row, with optional
 * thumbnails on the right. Tapping it toggles the group.
 */
export function groupHeader(text: string, count: number, open: boolean, width: number, onTap: () => void, thumbs: Texture[] = []): Container {
  const row = new Container();
  const h = 46;
  row.addChild(new Graphics().roundRect(0, 0, width, h, 10).fill({ color: open ? STUDIO_COLORS.rowOpen : STUDIO_COLORS.row }).stroke({ width: 1, color: STUDIO_COLORS.rowStroke }));
  const title = label(`${open ? '▾' : '▸'}  ${text}`, 14, UI_PALETTE.text);
  title.position.set(14, 8);
  const sub = label(`${count} ${count === 1 ? 'element' : 'elementów'} • ${open ? 'dotknij, żeby zwinąć' : 'dotknij, żeby rozwinąć'}`, 9, UI_PALETTE.textMuted);
  sub.position.set(32, 28);
  row.addChild(title, sub);
  thumbs.slice(0, 4).forEach((texture, i) => {
    const cx = width - 24 - i * 38;
    if (cx < width * 0.55) return;
    row.addChild(new Graphics().roundRect(cx - 16, 7, 32, 32, 5).fill({ color: STUDIO_COLORS.checkerA }));
    row.addChild(thumbnail(texture, 28, cx, 23));
  });
  row.eventMode = 'static';
  row.cursor = 'pointer';
  row.on('pointertap', onTap);
  return row;
}

/** Height of `groupHeader`. */
export const GROUP_HEADER_H = 46;

/** Key prefix of the textures the studio bakes itself (released when it closes). */
export const STUDIO_TEX = 'studio/';

/** The group of a texture key: its first path segment (`hazard/jet/nozzle` → `hazard`). */
export function groupOfKey(key: string): string {
  const slash = key.indexOf('/');
  return slash < 0 ? key : key.slice(0, slash);
}

/** Human names of the texture groups (unknown groups show their id). */
export const GROUP_LABELS: Readonly<Record<string, string>> = {
  hero: 'Bohater',
  surface: 'Powierzchnie',
  hazard: 'Przeszkody',
  platform: 'Platformy, szkło, taśmy',
  sensor: 'Czujnik',
  wire: 'Kable',
  fauna: 'Fauna i prądy',
  backdrop: 'Tło',
  shaft: 'Szyb',
  frame: 'Ramy szybu',
  window: 'Okna',
  scientist: 'Naukowcy',
  door: 'Drzwi',
  tank: 'Zbiornik',
  finale: 'Finał',
  light: 'Światło',
  trench: 'Rów: tło, powierzchnie i światła w tle',
  reef: 'Rafa: skały, ukwiały, jeżowce',
  reefbg: 'Rafa: tło',
  creature: 'Rafa: rozdymki, murena, nory',
  abyss: 'Otchłań: meduzy, kontenery, ryby, drabina',
  wreck: 'Wrak: lampy, haki, koła, równonogi, maszt, pomieszczenia, burty',
  vfx: 'Cząsteczki',
  ui: 'UI',
  fx: 'Efekty ekranu',
};
