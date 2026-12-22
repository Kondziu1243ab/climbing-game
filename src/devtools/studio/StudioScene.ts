import { Container, FederatedPointerEvent, Graphics, Rectangle } from 'pixi.js';
import { AnimClock } from '../../anim/AnimClock';
import { UI_PALETTE } from '../../art/palette';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { getLevel, LEVELS } from '../../levels/registry';
import type { LevelId, LevelModule } from '../../levels/types';
import { PillButton } from '../../ui/PillButton';
import { AnimationsTab } from './tabs/AnimationsTab';
import { AssetsTab } from './tabs/AssetsTab';
import { HeroTab } from './tabs/HeroTab';
import { PaletteTab } from './tabs/PaletteTab';
import { label, STUDIO_TEX, type StudioScreen, type StudioTab, type TabHost } from './studioKit';

const MARGIN = 14;
/** Narrow column of the hero and palette tabs; the catalogs use the whole width. */
const MAX_WIDTH = 460;
const MAX_CATALOG_WIDTH = 1200;
/** A finger that moved more than this is scrolling, not tapping. */
const TAP_SLOP = 8;

export type StudioTabId = 'assets' | 'animations' | 'hero' | 'palette';
const STUDIO_TABS: readonly { id: StudioTabId; label: string }[] = [
  { id: 'assets', label: 'Assety' },
  { id: 'animations', label: 'Animacje' },
  { id: 'hero', label: 'Bohater' },
  { id: 'palette', label: 'Paleta' },
];

/**
 * Art studio (plan 04, D), the successor of the art gallery. Everything the level's art consists of,
 * in isolation: the asset browser (white or the game's own background, code or hand-drawn), the
 * animation browser, the hero and the colour tokens. Opened from the Playground or with
 * `#studio` / `#studio-<tab>`. The level (assets, backdrop, animations) comes from the registry.
 */
export class StudioScene extends Scene implements TabHost {
  public readonly clock = new AnimClock();
  public readonly content = new Container();
  private readonly bg = new Graphics();
  private readonly header = new Container();
  private readonly title = label('STUDIO OPRAWY', 16, UI_PALETTE.text);
  private readonly backButton: PillButton;
  private readonly levelButton: PillButton;
  private readonly levelName = label('', 10, UI_PALETTE.textMuted);
  private readonly tabButtons = new Map<StudioTabId, PillButton>();
  private readonly contentMask = new Graphics();
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  public level: LevelModule;
  private tab: StudioTabId;
  private current: StudioTab | null = null;
  private screen: StudioScreen | null = null;
  private screenBack: (() => void) | null = null;
  private clockSpeed = 1;
  private width = 1;
  private height = 1;
  private contentTop = 0;
  private contentHeight = 0;
  private scroll = 0;
  private drag: { y: number; scroll: number; moved: boolean } | null = null;
  private scrolled = false;

  constructor(
    public readonly engine: Engine,
    private readonly onBack: () => void,
    initialTab: StudioTabId = 'assets',
    levelId: LevelId = 'level1-laboratorium',
  ) {
    super();
    this.tab = initialTab;
    this.level = getLevel(levelId);
    this.backButton = new PillButton('← Wróć', () => this.onBack(), { width: 84, height: 30, fontSize: 11 });
    this.levelButton = new PillButton(this.level.metadata.name, () => this.nextLevel(), { width: 150, height: 28, fontSize: 10 });
    for (const { id, label: text } of STUDIO_TABS) {
      this.tabButtons.set(id, new PillButton(text, () => this.showTab(id), { width: 96, height: 28, fontSize: 11 }));
    }
  }

  // ---- TabHost ------------------------------------------------------------------------------

  public get viewportHeight(): number {
    return this.height - this.contentTop;
  }

  public scrollToTop(): void {
    this.scroll = 0;
    this.applyScroll();
  }

  public setContentHeight(height: number): void {
    this.contentHeight = height;
    this.applyScroll();
  }

  public setSpeed(speed: number): void {
    this.clockSpeed = speed;
    this.clock.setPaused(speed === 0);
  }

  public get speed(): number {
    return this.clockSpeed;
  }

  public get scrolling(): boolean {
    return this.scrolled;
  }

  public openScreen(screen: StudioScreen, onClose?: () => void): void {
    this.dismissScreen();
    this.screen = screen;
    this.screenBack = onClose ?? null;
    this.setSpeed(1);
    this.header.visible = false;
    this.content.visible = false;
    this.container.addChild(screen.container);
    screen.layout(this.width, this.height);
  }

  public closeScreen(): void {
    const back = this.screenBack;
    if (this.dismissScreen()) back?.();
  }

  /** Removes the full-screen view without running its `onClose`. */
  private dismissScreen(): boolean {
    if (!this.screen) return false;
    const screen = this.screen;
    this.screen = null;
    this.screenBack = null;
    screen.destroy();
    this.clock.clear();
    this.setSpeed(1);
    this.header.visible = true;
    this.content.visible = true;
    return true;
  }

  // ---- smoke hooks --------------------------------------------------------------------------

  public get currentTab(): StudioTabId {
    return this.tab;
  }

  public get activeTab(): StudioTab | null {
    return this.current;
  }

  /** The full-screen viewer, if one is open. */
  public get activeScreen(): StudioScreen | null {
    return this.screen;
  }

  public get levelModule(): LevelModule {
    return this.level;
  }

  /** Opens a tab (also used by the smoke test). */
  public open(tab: StudioTabId): void {
    this.showTab(tab);
  }

  // ---- scene --------------------------------------------------------------------------------

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('menu');
    this.title.anchor.set(0.5);
    this.header.addChild(this.title, this.backButton, this.levelButton, this.levelName, ...this.tabButtons.values());
    // A button only when there is something to switch to; with one level it is a plain caption.
    const several = LEVELS.filter((l) => l.studio).length > 1;
    this.levelButton.visible = several;
    this.levelName.visible = !several;
    this.levelName.text = this.level.metadata.name;
    this.content.mask = this.contentMask;
    this.container.addChild(this.bg, this.content, this.contentMask, this.header);
    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handleDown, this);
    this.container.on('globalpointermove', this.handleMove, this);
    this.container.on('pointerup', this.handleUp, this);
    this.container.on('pointerupoutside', this.handleUp, this);
    this.container.on('wheel', this.handleWheel, this);
    this.layout(ctx.width, ctx.height);
    this.showTab(this.tab);
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
    if (this.screen) this.screen.layout(width, height);
    else this.showTab(this.tab);
  }

  public onUpdate(dt: number): void {
    const worldDt = dt * this.clockSpeed;
    this.clock.advance(worldDt);
    if (this.screen) this.screen.update(worldDt);
    else this.current?.update(worldDt);
  }

  public onExit(): void {
    this.container.removeAllListeners();
    this.clock.clear();
  }

  public override destroy(): void {
    this.dismissScreen();
    this.clearContent();
    this.clock.destroy();
    super.destroy();
    // The factory owns the textures; free the studio's own once no sprite shows them.
    this.engine.textures.releaseAll(STUDIO_TEX);
  }

  // ---------------------------------------------------------------------------

  public override onBackButton(): boolean {
    this.onBack();
    return true;
  }

  private nextLevel(): void {
    const available = LEVELS.filter((l) => l.studio);
    if (available.length < 2) return;
    const next = available[(available.indexOf(this.level) + 1) % available.length];
    this.level = next;
    this.levelButton.setLabel(next.metadata.name);
    this.levelName.text = next.metadata.name;
    this.showTab(this.tab);
  }

  private showTab(tab: StudioTabId): void {
    this.dismissScreen();
    this.tab = tab;
    for (const [id, button] of this.tabButtons) button.setActive(id === tab);
    this.clearContent();
    this.scroll = 0;
    this.setSpeed(1);
    const width = this.columnWidth(tab);
    this.content.x = (this.width - width) / 2;
    switch (tab) {
      case 'assets':
        this.current = new AssetsTab(this);
        break;
      case 'animations':
        this.current = new AnimationsTab(this);
        break;
      case 'hero':
        this.current = new HeroTab(this);
        break;
      default:
        this.current = new PaletteTab(this);
    }
    this.setContentHeight(this.current.build(width));
  }

  private clearContent(): void {
    this.current?.destroy();
    this.current = null;
    this.clock.clear();
    // Sprites only: the textures belong to the factory, so never `destroy(true)` here.
    for (const child of this.content.removeChildren()) child.destroy({ children: true });
  }

  private columnWidth(tab: StudioTabId): number {
    const max = tab === 'assets' || tab === 'animations' ? MAX_CATALOG_WIDTH : MAX_WIDTH;
    return Math.min(this.width - MARGIN * 2, max);
  }

  private layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.bg.clear().rect(0, 0, width, height).fill({ color: UI_PALETTE.panel });
    const top = Math.max(12, height * 0.02);
    this.backButton.position.set(MARGIN + 42, top + 15);
    this.title.position.set(width / 2 + 30, top + 15);
    const contentWidth = Math.min(width - MARGIN * 2, MAX_WIDTH);
    const left = (width - contentWidth) / 2;
    const gap = 6;
    const buttonW = (contentWidth - gap * (STUDIO_TABS.length - 1)) / STUDIO_TABS.length;
    STUDIO_TABS.forEach(({ id }, i) => {
      const button = this.tabButtons.get(id)!;
      button.setBox(buttonW, 28);
      button.position.set(left + buttonW / 2 + i * (buttonW + gap), top + 52);
    });
    this.levelButton.position.set(left + 75, top + 88);
    this.levelName.position.set(left, top + 80);
    this.contentTop = top + 106;
    this.content.x = (width - this.columnWidth(this.tab)) / 2;
    this.contentMask.clear().rect(0, this.contentTop, width, height - this.contentTop).fill({ color: 0xffffff });
    this.applyScroll();
  }

  private applyScroll(): void {
    const visible = this.height - this.contentTop - 12;
    const min = Math.min(0, visible - this.contentHeight);
    this.scroll = Math.max(min, Math.min(0, this.scroll));
    this.content.y = this.contentTop + 6 + this.scroll;
  }

  private handleDown(e: FederatedPointerEvent): void {
    this.scrolled = false;
    if (this.screen || e.global.y < this.contentTop) return;
    this.drag = { y: e.global.y, scroll: this.scroll, moved: false };
  }

  private handleMove(e: FederatedPointerEvent): void {
    if (!this.drag) return;
    const dy = e.global.y - this.drag.y;
    if (Math.abs(dy) > TAP_SLOP) this.drag.moved = this.scrolled = true;
    if (!this.drag.moved) return;
    this.scroll = this.drag.scroll + dy;
    this.applyScroll();
  }

  private handleUp(): void {
    this.drag = null;
    // `scrolled` stays set until the next press, so the tap that ends a scroll is ignored.
  }

  private handleWheel(e: { deltaY: number }): void {
    if (this.screen) return;
    this.scroll -= e.deltaY;
    this.applyScroll();
  }
}
