import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { t, type TranslationKey } from '../i18n';
import type { LevelDef } from '../game/LevelDef';
import { LAB_BLACKOUT_SECTION, LAB_MACHINES_GROUP, LAB_MECHANICS_MAP } from '../levels/sandbox/labMechanicsMap';
import { SANDBOX_MAP } from '../levels/sandbox/sandboxMap';
import { LabSurfacesView } from '../levels/level1-laboratorium/view/LabSurfacesView';
import { JetView } from '../levels/level1-laboratorium/view/hazards/JetView';
import { NetArmView } from '../levels/level1-laboratorium/view/hazards/NetArmView';
import { InkCloudView } from '../levels/level1-laboratorium/view/hazards/InkCloudView';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { GameplayScene } from './gameplay/GameplayScene';
import { PillButton } from './PillButton';
import { FaunaView } from '../levels/level1-laboratorium/view/FaunaView';
import { SensorView } from '../levels/level1-laboratorium/view/hazards/SensorView';
import { WireView } from '../levels/level1-laboratorium/view/hazards/WireView';
import { ClampView } from '../levels/level1-laboratorium/view/hazards/ClampView';

/** Which test map the sandbox runs. */
export type SandboxVariant = 'physics' | 'lab';

interface VariantConfig {
  level: LevelDef;
  /** i18n prefix of the section names (`<prefix><section id>`). */
  sectionPrefix: string;
  keysKey: TranslationKey;
  /** Section that turns the lights off automatically. */
  blackoutSection?: number;
}

const VARIANTS: Record<SandboxVariant, VariantConfig> = {
  physics: { level: SANDBOX_MAP, sectionPrefix: 'sandbox_section_', keysKey: 'sandbox_keys' },
  lab: { level: LAB_MECHANICS_MAP, sectionPrefix: 'lab_section_', keysKey: 'lab_keys', blackoutSection: LAB_BLACKOUT_SECTION },
};

/**
 * Physics sandbox: a test map for the core mechanics from `designs/physics-main-mechanics.md`
 * (slingshot, attach, bounces, bounce pads, force zones, shrimps, hazards, enemies, camera)
 * with debug tools. Opened from the Playground screen. Every section is a checkpoint.
 * The 'lab' variant is the Level 1 mechanics polygon (jets, membranes, wires, nets, clamps,
 * blackout, mini chase).
 */
export class PhysicsSandboxScene extends GameplayScene {
  private readonly toolsPanel = new Container();
  private readonly toolsPanelBg = new Graphics();
  private readonly toolsButton: PillButton;
  private readonly toolButtons: { button: PillButton; key: TranslationKey; isOn?: () => boolean; label?: () => string }[] = [];
  private toolsOpen = false;
  /** Blackout toggled by hand (key B / tool), independent of the blackout section. */
  private manualBlackout = false;

  constructor(engine: Engine, onBack: () => void, variant: SandboxVariant = 'physics') {
    const config = VARIANTS[variant];
    super(engine, { level: config.level, musicTrack: 'level1_lab', onBack });
    // The lab polygon shows the Level 1 surfaces (the physics sandbox stays greybox).
    if (variant === 'lab') {
      this.useSurfacesArt(new LabSurfacesView(config.level, engine.textures, this.worldClock, C.WORLD_WIDTH));
      this.useHazardArt(new JetView(this.runtime.jets, engine.textures, this.vfx));
      this.useHazardArt(new NetArmView(this.runtime.nets, engine.textures, this.worldClock, this.vfx, LAB_MACHINES_GROUP));
      this.useHazardArt(new InkCloudView(this.runtime.inkClouds, engine.textures));
      this.useHazardArt(new ClampView(this.runtime.clamps, engine.textures, this.vfx));
      this.useHazardArt(new WireView(this.runtime.wires, engine.textures, this.vfx));
      this.useHazardArt(new SensorView(this.runtime.sensors, this.runtime.nets, engine.textures, this.vfx, C.WORLD_WIDTH / 2));
      this.useHazardArt(new FaunaView(config.level.zones, this.runtime.shrimps, [], engine.textures, this.vfx, (g) => !this.runtime.isGroupOffline(g)));
    }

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
    if (config.blackoutSection !== undefined) {
      this.addTool('lab_blackout', () => this.toggleBlackout(), () => this.blackout.isActive);
    }
    this.toolsPanel.addChild(this.toolsPanelBg, ...this.toolButtons.map((b) => b.button));
    this.toolsPanel.visible = false;
    this.ui.addChild(this.toolsButton, this.toolsPanel);
  }

  public override onExit(): void {
    super.onExit();
    gsap.killTweensOf(this.toolsPanel);
  }

  protected sectionName(index: number): string {
    return t(`${this.variant.sectionPrefix}${this.level.sections[index].id}` as TranslationKey);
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

  /** Looked up from the level: the base constructor already asks for section names. */
  private get variant(): VariantConfig {
    return Object.values(VARIANTS).find((v) => v.level === this.level) ?? VARIANTS.physics;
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
