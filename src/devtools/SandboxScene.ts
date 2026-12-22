import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { t, type TranslationKey } from '../i18n';
import type { SceneContext } from '../engine/Scene';
import type { ViewMode } from '../engine/viewMode';
import type { LevelDef } from '../game/level/LevelDef';
import { SANDBOX_MAP } from '../levels/sandbox/sandboxMap';
import { GameplayScene } from '../scenes/gameplay/GameplayScene';
import { PillButton } from '../ui/PillButton';

/** A test map the sandbox runs, with its labels and optional blackout section. */
export interface SandboxConfig {
  level: LevelDef;
  /** i18n prefix of the section names (`<prefix><section id>`). */
  sectionPrefix: string;
  keysKey: TranslationKey;
  /** Section to start in (0-based) and the graphic mode, when a test opens the map. */
  startSection?: number;
  viewMode?: ViewMode;
  background?: [number, number];
  /** Section that turns the lights off automatically. */
  blackoutSection?: number;
}

const PHYSICS_SANDBOX_CONFIG: SandboxConfig = { level: SANDBOX_MAP, sectionPrefix: 'sandbox_section_', keysKey: 'sandbox_keys' };

/**
 * Sandbox: a test map for the core mechanics from `designs/physics-main-mechanics.md`
 * (slingshot, attach, bounces, bounce pads, force zones, shrimps, hazards, enemies, camera)
 * with debug tools. Opened from the Playground screen. Every section is a checkpoint.
 * The 'lab' variant is the Level 1 mechanics polygon (jets, membranes, wires, nets, clamps,
 * blackout, mini chase).
 */
export class SandboxScene extends GameplayScene {
  private readonly toolsPanel = new Container();
  private readonly toolsPanelBg = new Graphics();
  private readonly toolsButton: PillButton;
  private readonly toolButtons: { button: PillButton; key: TranslationKey; isOn?: () => boolean; label?: () => string }[] = [];
  private toolsOpen = false;
  /** Blackout toggled by hand (key B / tool), independent of the blackout section. */
  private manualBlackout = false;

  constructor(
    engine: Engine,
    onBack: () => void,
    private readonly variant: SandboxConfig = PHYSICS_SANDBOX_CONFIG,
  ) {
    super(engine, { level: variant.level, sectionPrefix: variant.sectionPrefix, musicTrack: 'level1_lab', onBack, viewMode: variant.viewMode, background: variant.background });

    const runtime = this.runtime;
    const player = runtime.player;
    this.toolsButton = new PillButton('', () => this.toggleTools(), { width: 120, height: 30, fontSize: 11 });

    this.addTool('aimMode_slingshot', () => this.engine.input.toggleAimMode(), undefined, () =>
      `${t('settingAimMode')}: ${t(this.engine.input.getAimMode() === 'slingshot' ? 'aimMode_slingshot' : 'aimMode_direct')}`,
    );
    this.addTool('sandbox_debug', () => this.debug.setVisible(!this.debug.visible), () => this.debug.visible);
    this.addTool('sandbox_infiniteInk', () => (player.infiniteInk = !player.infiniteInk), () => player.infiniteInk);
    this.addTool('sandbox_god', () => (player.godMode = !player.godMode), () => player.godMode);
    this.addTool('sandbox_slow', () => this.toggleSlow(), () => this.engine.time.debugScale < 1);
    this.addTool('sandbox_pause', () => (runtime.paused = !runtime.paused), () => runtime.paused);
    this.addTool('sandbox_nextSection', () => this.teleport((runtime.sectionIndex + 1) % this.level.sections.length));
    this.addTool('sandbox_respawn', () => runtime.respawn());
    if (this.variant.blackoutSection !== undefined) {
      this.addTool('lab_blackout', () => this.toggleBlackout(), () => this.blackout.isActive);
    }
    this.toolsPanel.addChild(this.toolsPanelBg, ...this.toolButtons.map((b) => b.button));
    this.toolsPanel.visible = false;
    this.ui.addChild(this.toolsButton, this.toolsPanel);
  }

  public override onEnter(ctx: SceneContext): void {
    super.onEnter(ctx);
    if (this.variant.startSection) this.teleport(Math.min(this.variant.startSection, this.level.sections.length - 1));
  }

  public override onExit(): void {
    super.onExit();
    gsap.killTweensOf(this.toolsPanel);
  }

  protected override keysHint(): string {
    return t(this.variant.keysKey);
  }

  protected override onSection(index: number): void {
    if (this.variant.blackoutSection === undefined) return;
    this.setBlackout(this.manualBlackout || index === this.variant.blackoutSection);
  }

  protected override handleExtraKey(key: string): boolean {
    if (key === 'b' && this.variant.blackoutSection !== undefined) {
      this.toggleBlackout();
      return true;
    }
    return false;
  }

  private toggleBlackout(): void {
    this.manualBlackout = !this.blackout.isActive;
    this.setBlackout(this.manualBlackout);
  }

  /** Sections are checkpoints here: teleporting makes the section the active checkpoint. */
  protected override teleport(index: number): void {
    this.runtime.restartAtCheckpoint(index);
    if (index === 0) this.runtime.resetRun();
  }

  protected override onLaunch(): void {
    // Starting again from the bottom after reaching the finish begins a new timed run.
    if (this.runtime.finished && this.runtime.sectionIndex === 0) this.runtime.resetRun();
  }

  protected override onScreenPointerDown(): void {
    if (this.toolsOpen) this.toggleTools();
  }

  protected override refreshTexts(): void {
    super.refreshTexts();
    this.toolsButton.setLabel(`${t('sandbox_tools')} ${this.toolsOpen ? '▴' : '▾'}`);
    for (const tool of this.toolButtons) {
      const on = tool.isOn?.();
      tool.button.setLabel(tool.label ? tool.label() : `${t(tool.key)}${on === undefined ? '' : on ? ': ON' : ': OFF'}`);
      tool.button.setActive(on === true);
    }
  }

  protected override layoutExtra(width: number, _height: number, hudBottom: number): void {
    const top = hudBottom - 96;
    this.toolsButton.position.set(width - 72, top + 16);

    const toolW = 180;
    const rowH = 36;
    this.toolsPanelBg
      .clear()
      .roundRect(0, 0, toolW + 16, this.toolButtons.length * rowH + 12, 12)
      .fill({ color: 0x071a2a, alpha: 0.95 })
      .stroke({ width: 1.2, color: 0x3a5f78 });
    this.toolsPanel.position.set(width - toolW - 16 - 8, top + 36);
    this.toolButtons.forEach(({ button }, i) => {
      button.setBox(toolW, 32);
      button.position.set(8 + toolW / 2, 6 + rowH / 2 + i * rowH);
    });
  }

  private addTool(key: TranslationKey, onTap: () => void, isOn?: () => boolean, label?: () => string): void {
    const button = new PillButton('', () => {
      this.engine.audio.playSfx('ui_click');
      onTap();
      this.refreshTexts();
    }, { width: 180, height: 32, fontSize: 11 });
    this.toolButtons.push({ button, key, isOn, label });
  }

  private toggleTools(): void {
    this.toolsOpen = !this.toolsOpen;
    this.toolsPanel.visible = this.toolsOpen;
    if (this.toolsOpen) gsap.fromTo(this.toolsPanel, { alpha: 0 }, { alpha: 1, duration: 0.15 });
    this.refreshTexts();
  }
}
