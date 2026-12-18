import { Container, FederatedPointerEvent, FederatedWheelEvent, Graphics, Rectangle, Text } from 'pixi.js';
import { UI_PALETTE } from '../../../art/palette';
import type { ViewRect } from '../../../levels/types';
import { PillButton } from '../../../ui/PillButton';
import { label, STUDIO_COLORS } from '../studioKit';

/** One line of a toolbox dropdown: an option to tap, or a line of text. */
export type ToolItem = { label: string; active?: boolean; onTap: () => void } | { text: string };

/** A toolbox dropdown above the stage ("Tło ▾", "Skala ▾", ...). */
export interface ToolSpec {
  /** Button caption, e.g. "Tło: Szachownica". */
  caption(): string;
  items(): ToolItem[];
}

/** A button of the bottom bar (speed, replay, zoom). */
export interface BarButton {
  label: string;
  onTap(): void;
  active?: () => boolean;
}

/** Zoom of the stage: fitted to the view, or a fixed scale; times the wheel / +− factor. */
export type ZoomMode = 'fit' | number;

const PAD = 10;
const TOP_BAR = 50;
const TOOL_H = 34;
const BOTTOM_H = 52;
const ROW_H = 38;
/** Fitting never blows a tiny texture up past this. */
const MAX_FIT = 8;

/**
 * The full-screen frame of the studio's viewers: a top bar (back, title, ◀ ▶), a row of toolbox
 * dropdowns, the stage (background + clipped content, drag to pan, wheel to zoom), a footer line and
 * a bottom bar of buttons. The viewer puts its content in `world` (in its own coordinates) and calls
 * `fit(view)` every frame; the frame scales and centres it.
 */
export class ViewerFrame {
  public readonly container = new Container();
  /** Background layer under the content (the viewer fills it). */
  public readonly backdrop = new Container();
  /** Content, in the viewer's own coordinates. */
  public readonly world = new Container();
  /** Screen-space marks over the content (bounds, anchor). */
  public readonly overlay = new Graphics();
  public readonly stage = new Rectangle();
  public zoom: ZoomMode = 'fit';
  /** Wheel / +− factor on top of `zoom`. */
  public zoomFactor = 1;
  private readonly pan = { x: 0, y: 0 };
  private readonly chrome = new Graphics();
  private readonly stageMask = new Graphics();
  private readonly overlayMask = new Graphics();
  private readonly stageHit = new Container();
  private readonly popups = new Container();
  private readonly title: Text;
  private readonly subtitle: Text;
  private readonly footer: Text;
  private readonly back: PillButton;
  private readonly prev: PillButton;
  private readonly next: PillButton;
  private readonly toolButtons: PillButton[] = [];
  private readonly barButtons: PillButton[] = [];
  private openTool: number | null = null;
  private drag: { x: number; y: number; panX: number; panY: number } | null = null;
  private width = 1;
  private height = 1;
  /** Current content → screen transform (after `fit`). */
  public scale = 1;

  constructor(
    backLabel: string,
    onBack: () => void,
    onStep: (delta: number) => void,
    private readonly tools: ToolSpec[],
    private readonly bar: BarButton[],
  ) {
    this.back = new PillButton(backLabel, onBack, { width: 104, height: 34, fontSize: 12 });
    this.prev = new PillButton('◀', () => onStep(-1), { width: 40, height: 34, fontSize: 13 });
    this.next = new PillButton('▶', () => onStep(1), { width: 40, height: 34, fontSize: 13 });
    this.title = label('', 14, UI_PALETTE.text);
    this.subtitle = label('', 10, UI_PALETTE.textMuted);
    this.footer = label('', 10, UI_PALETTE.textSoft);
    this.footer.style.wordWrap = true;
    this.footer.style.lineHeight = 14;
    tools.forEach((_, i) => this.toolButtons.push(new PillButton('', () => this.toggleTool(i), { width: 90, height: TOOL_H - 4, fontSize: 11 })));
    for (const b of bar) {
      this.barButtons.push(
        new PillButton(b.label, () => {
          b.onTap();
          this.refresh();
        }, { width: 60, height: 38, fontSize: 12 }),
      );
    }
    this.world.mask = this.stageMask;
    this.overlay.mask = this.overlayMask;
    this.stageHit.eventMode = 'static';
    this.stageHit.cursor = 'grab';
    this.stageHit.on('pointerdown', this.onDown, this);
    this.stageHit.on('globalpointermove', this.onMove, this);
    this.stageHit.on('pointerup', this.onUp, this);
    this.stageHit.on('pointerupoutside', this.onUp, this);
    this.stageHit.on('wheel', this.onWheel, this);
    this.container.addChild(
      this.chrome,
      this.backdrop,
      this.world,
      this.stageMask,
      this.overlayMask,
      this.overlay,
      this.stageHit,
      this.back,
      this.prev,
      this.next,
      this.title,
      this.subtitle,
      this.footer,
      ...this.toolButtons,
      ...this.barButtons,
      this.popups,
    );
    this.refresh();
  }

  public setTitle(title: string, subtitle: string): void {
    this.title.text = title;
    this.subtitle.text = subtitle;
  }

  public setFooter(text: string): void {
    this.footer.text = text;
    this.layout(this.width, this.height);
  }

  /** Back to the fitted view (after a new item or "Dopasuj"). */
  public resetView(): void {
    this.zoomFactor = 1;
    this.pan.x = 0;
    this.pan.y = 0;
  }

  /** Captions and active states again (after a setting changed). */
  public refresh(): void {
    this.tools.forEach((tool, i) => this.toolButtons[i].setLabel(`${tool.caption()} ▾`));
    this.bar.forEach((b, i) => this.barButtons[i].setActive(b.active?.() ?? false));
    this.toolButtons.forEach((button, i) => button.setActive(i === this.openTool));
  }

  public closeTools(): void {
    this.openTool = null;
    for (const child of this.popups.removeChildren()) child.destroy({ children: true });
    this.refresh();
  }

  public layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    const top = PAD;
    this.back.position.set(PAD + 52, top + 17);
    this.next.position.set(width - PAD - 20, top + 17);
    this.prev.position.set(width - PAD - 64, top + 17);
    const titleX = PAD + 104 + 10;
    const titleW = width - titleX - 100;
    this.title.position.set(titleX, top);
    this.subtitle.position.set(titleX, top + 20);
    this.title.scale.set(Math.min(1, titleW / Math.max(1, this.title.width / this.title.scale.x)));
    this.subtitle.scale.set(Math.min(1, titleW / Math.max(1, this.subtitle.width / this.subtitle.scale.x)));

    const toolsY = top + TOP_BAR;
    const n = Math.max(1, this.toolButtons.length);
    const gap = 6;
    // One row on wide screens; on a phone two columns, so the captions stay readable.
    const columns = width >= 560 ? n : Math.min(n, 2);
    const toolRows = Math.ceil(n / columns);
    const toolW = Math.min(220, (width - 2 * PAD - gap * (columns - 1)) / columns);
    this.toolButtons.forEach((button, i) => {
      button.setBox(toolW, TOOL_H - 4);
      button.position.set(PAD + toolW / 2 + (i % columns) * (toolW + gap), toolsY + TOOL_H / 2 + Math.floor(i / columns) * TOOL_H);
    });

    const barY = height - PAD - BOTTOM_H;
    const m = this.barButtons.length;
    const barW = m > 0 ? Math.min(140, (width - 2 * PAD - gap * (m - 1)) / m) : 0;
    const barLeft = (width - (barW * m + gap * (m - 1))) / 2;
    this.barButtons.forEach((button, i) => {
      button.setBox(barW, 38);
      button.position.set(barLeft + barW / 2 + i * (barW + gap), barY + BOTTOM_H / 2);
    });

    this.footer.style.wordWrapWidth = width - 2 * PAD;
    const footerH = this.footer.text ? this.footer.height + 8 : 0;
    const stageTop = toolsY + TOOL_H * toolRows + 6;
    const stageBottom = (m > 0 ? barY : height - PAD) - footerH;
    this.footer.position.set(PAD, stageBottom + 4);
    this.stage.x = 0;
    this.stage.y = stageTop;
    this.stage.width = width;
    this.stage.height = Math.max(60, stageBottom - stageTop);

    this.chrome.clear().rect(0, 0, width, height).fill({ color: UI_PALETTE.panel });
    this.stageMask.clear().rect(this.stage.x, this.stage.y, this.stage.width, this.stage.height).fill({ color: 0xffffff });
    this.overlayMask.clear().rect(this.stage.x, this.stage.y, this.stage.width, this.stage.height).fill({ color: 0xffffff });
    this.stageHit.hitArea = new Rectangle(this.stage.x, this.stage.y, this.stage.width, this.stage.height);
    if (this.openTool !== null) this.showTool(this.openTool);
  }

  /** Scales and centres the content so `view` fills the stage (or at the fixed zoom). */
  public fit(view: ViewRect): void {
    const s = this.stage;
    const base = this.zoom === 'fit' ? Math.min(MAX_FIT, (s.width - 2 * PAD) / Math.max(1, view.width), (s.height - 2 * PAD) / Math.max(1, view.height)) : this.zoom;
    this.scale = base * this.zoomFactor;
    this.world.scale.set(this.scale);
    this.world.position.set(s.x + s.width / 2 - (view.x + view.width / 2) * this.scale + this.pan.x, s.y + s.height / 2 - (view.y + view.height / 2) * this.scale + this.pan.y);
  }

  /** Screen position of a content point (after `fit`). */
  public toScreen(x: number, y: number): { x: number; y: number } {
    return { x: this.world.x + x * this.scale, y: this.world.y + y * this.scale };
  }

  public zoomBy(factor: number): void {
    this.zoomFactor = Math.max(0.1, Math.min(20, this.zoomFactor * factor));
  }

  public destroy(): void {
    this.world.mask = null;
    this.overlay.mask = null;
    this.container.destroy({ children: true });
  }

  // ---- toolbox dropdowns ----------------------------------------------------------------------

  private toggleTool(index: number): void {
    if (this.openTool === index) {
      this.closeTools();
      return;
    }
    this.showTool(index);
  }

  private showTool(index: number): void {
    for (const child of this.popups.removeChildren()) child.destroy({ children: true });
    this.openTool = index;
    this.refresh();
    const button = this.toolButtons[index];
    const items = this.tools[index].items();
    const width = Math.min(this.width - 2 * PAD, Math.max(230, button.width + 40));
    const panel = new Container();
    let y = 6;
    const rows = new Container();
    for (const item of items) {
      if ('text' in item) {
        const text = label(item.text, 11, UI_PALETTE.textSoft);
        text.style.wordWrap = true;
        text.style.wordWrapWidth = width - 24;
        text.style.lineHeight = 15;
        text.position.set(12, y + 4);
        rows.addChild(text);
        y += text.height + 8;
        continue;
      }
      const row = new Container();
      row.position.set(4, y);
      const bg = new Graphics().roundRect(0, 0, width - 8, ROW_H - 4, 7).fill({ color: item.active ? UI_PALETTE.buttonActive : STUDIO_COLORS.row, alpha: item.active ? 0.35 : 1 });
      const text = label(`${item.active ? '✓' : '  '}  ${item.label}`, 12, item.active ? UI_PALETTE.text : UI_PALETTE.textSoft);
      text.position.set(10, (ROW_H - 4) / 2 - 8);
      row.addChild(bg, text);
      row.eventMode = 'static';
      row.cursor = 'pointer';
      row.on('pointertap', () => {
        item.onTap();
        this.closeTools();
      });
      rows.addChild(row);
      y += ROW_H;
    }
    const h = y + 4;
    panel.addChild(new Graphics().roundRect(0, 0, width, h, 10).fill({ color: STUDIO_COLORS.panel, alpha: 0.97 }).stroke({ width: 1.5, color: UI_PALETTE.buttonStrokeActive, alpha: 0.7 }), rows);
    const left = Math.max(PAD, Math.min(this.width - PAD - width, button.x - width / 2));
    panel.position.set(left, button.y + TOOL_H / 2 + 2);
    // Tapping outside the panel closes it.
    const shade = new Graphics().rect(0, 0, this.width, this.height).fill({ color: 0x000000, alpha: 0.25 });
    shade.eventMode = 'static';
    shade.on('pointertap', () => this.closeTools());
    shade.position.set(0, 0);
    this.popups.addChild(shade, panel);
    // Only the open tool's button stays above the shade (tap it again to close).
    this.container.addChild(this.popups);
    this.container.addChild(button);
  }

  // ---- pan and zoom ---------------------------------------------------------------------------

  private onDown(e: FederatedPointerEvent): void {
    this.drag = { x: e.global.x, y: e.global.y, panX: this.pan.x, panY: this.pan.y };
    this.stageHit.cursor = 'grabbing';
  }

  private onMove(e: FederatedPointerEvent): void {
    if (!this.drag) return;
    this.pan.x = this.drag.panX + (e.global.x - this.drag.x);
    this.pan.y = this.drag.panY + (e.global.y - this.drag.y);
  }

  private onUp(): void {
    this.drag = null;
    this.stageHit.cursor = 'grab';
  }

  private onWheel(e: FederatedWheelEvent): void {
    this.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12);
  }
}
