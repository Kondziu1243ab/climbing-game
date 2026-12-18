import { Container, Text } from 'pixi.js';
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
}

/** A tab of the studio: builds its content, ticks, and frees what it made. */
export interface StudioTab {
  /** Fills `host.content`; returns the content height. */
  build(width: number): number;
  /** World time of the studio clock (already slowed or paused). */
  update(dt: number): void;
  destroy(): void;
}

/** 1× / ¼× / pause buttons share this speed list. */
export const CLOCK_SPEEDS: readonly [string, number][] = [['▶ 1×', 1], ['¼×', 0.25], ['❚❚', 0]];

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
  vfx: 'Cząsteczki',
  ui: 'UI',
  fx: 'Efekty ekranu',
};
