import gsap from 'gsap';
import { Container, FederatedPointerEvent, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import { PatrolEnemy } from '../entities/enemies/PatrolEnemy';
import { PulsingHazard } from '../entities/enemies/PulsingHazard';
import { Player } from '../entities/Player';
import { PlayerView } from '../entities/PlayerView';
import { Shrimp } from '../entities/Shrimp';
import { t, type TranslationKey } from '../i18n';
import { SANDBOX_MAP, type SandboxMapDef } from '../levels/sandbox/sandboxMap';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { evaluateShot, maxDragPx } from '../physics/slingshot';
import type { Collider, ContactEvent, Vec2 } from '../physics/types';
import { Hud } from './Hud';
import { PillButton } from './PillButton';
import { DebugOverlay } from './sandbox/DebugOverlay';
import { SandboxWorldView } from './sandbox/SandboxWorldView';
import { TrajectoryDots } from './TrajectoryDots';

const FONT_FAMILY = 'system-ui, -apple-system, sans-serif';
/** World pixels per metre of the depth counter (sandbox only). */
const PX_PER_METER = 10;
const START_DEPTH_M = 3000;
const DEATH_RESPAWN_DELAY_S = 1.1;
const FALL_OUT_MARGIN = 400;
/** Extra world pixels shown on each side so the side walls are visible. */
const SIDE_MARGIN = 16;

interface PendingRelease {
  pull: Vec2;
  maxDrag: number;
}

/**
 * Physics sandbox: a test map for the core mechanics from `designs/physics-main-mechanics.md`
 * (slingshot, attach, bounces, bounce pads, force zones, shrimps, hazards, enemies, camera)
 * with debug tools. Opened from the Playground screen.
 */
export class PhysicsSandboxScene extends Scene {
  private readonly engine: Engine;
  private readonly onBack: () => void;
  private readonly map: SandboxMapDef = SANDBOX_MAP;

  private readonly physics = new PhysicsWorld();
  private readonly player: Player;
  private readonly enemies: PatrolEnemy[] = [];
  private readonly pulsing: PulsingHazard[] = [];
  private readonly shrimps: Shrimp[] = [];
  private finishCollider: Collider | null = null;

  // Display
  private readonly bg = new Graphics();
  private readonly hudBg = new Graphics();
  private hintVisible = true;
  private readonly world = new Container();
  private readonly worldView: SandboxWorldView;
  private readonly trajectory = new TrajectoryDots();
  private readonly playerView = new PlayerView();
  private readonly pullIndicator = new Graphics();
  private readonly hud: Hud;
  private readonly debug = new DebugOverlay();
  private readonly hintText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '600', fill: 0x94a3b8, align: 'center', wordWrap: true, wordWrapWidth: 340 },
  });
  private readonly messageText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 20, fontWeight: '800', fill: 0xf0f9ff, align: 'center', stroke: { color: 0x020617, width: 4 } },
  });
  private readonly toolsPanel = new Container();
  private readonly toolsPanelBg = new Graphics();
  private readonly backButton: PillButton;
  private readonly toolsButton: PillButton;
  private readonly toolButtons: { button: PillButton; key: TranslationKey; isOn?: () => boolean; label?: () => string }[] = [];
  private readonly hitRect = new Rectangle(0, 0, 1, 1);

  // State
  private viewWidth = 1;
  private viewHeight = 1;
  private worldScale = 1;
  private sectionIndex = 0;
  private reachedSection = 0;
  private pendingRelease: PendingRelease | null = null;
  private paused = false;
  private stepOnce = false;
  private deathTimer = 0;
  private runTime = 0;
  private runFinished = false;
  private toolsOpen = false;
  private lastNoInkAt = -1;

  constructor(engine: Engine, onBack: () => void) {
    super();
    this.engine = engine;
    this.onBack = onBack;

    const difficulty = engine.getDifficultyConfig();
    this.player = new Player({ maxHp: difficulty.maxHp, inkRestoreMultiplier: difficulty.inkRestoreMultiplier });
    this.hud = new Hud(this.player.maxHp);

    const padColliders: Collider[] = [];
    for (const solid of this.map.solids) {
      const collider = this.physics.addCollider({
        id: `solid-${this.physics.colliders.length}`,
        shape: solid.shape,
        surface: solid.surface,
        enabled: true,
        bounceSpeed: solid.bounceSpeed,
      });
      if (solid.surface === 'BOUNCE_PAD') padColliders.push(collider);
      if (solid.shape === this.map.finish) this.finishCollider = collider;
    }

    for (const zone of this.map.zones) {
      if (zone.kind === 'directional') {
        const r = zone.rect;
        this.physics.addForceZone({
          kind: 'directional',
          id: `zone-${this.physics.forceZones.length}`,
          force: zone.force,
          contains: (p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h,
        });
      } else {
        this.physics.addForceZone({ ...zone, id: `zone-${this.physics.forceZones.length}` });
      }
    }

    this.map.enemies.forEach((def, i) => {
      const enemy = new PatrolEnemy(`enemy-${i}`, def.path, def.radius);
      this.enemies.push(enemy);
      this.physics.addCollider(enemy.collider);
    });
    this.map.pulsing.forEach((def, i) => {
      const hazard = new PulsingHazard(`pulse-${i}`, def.shape, def.timing);
      this.pulsing.push(hazard);
      this.physics.addCollider(hazard.collider);
    });
    for (const position of this.map.shrimps) this.shrimps.push(new Shrimp(position));

    this.worldView = new SandboxWorldView(
      this.map,
      padColliders,
      this.pulsing,
      this.shrimps,
      this.enemies,
      (id, index) => `${(index + 1) % 10} · ${t(`sandbox_section_${id}` as TranslationKey)}`,
    );

    this.backButton = new PillButton(t('playgroundBack'), () => this.handleBack(), { width: 84, height: 30, fontSize: 11 });
    this.toolsButton = new PillButton('', () => this.toggleTools(), { width: 120, height: 30, fontSize: 11 });

    this.addTool('aimMode_slingshot', () => this.engine.input.toggleAimMode(), undefined, () =>
      `${t('settingAimMode')}: ${t(this.engine.input.getAimMode() === 'slingshot' ? 'aimMode_slingshot' : 'aimMode_direct')}`,
    );
    this.addTool('sandbox_debug', () => this.debug.setVisible(!this.debug.visible), () => this.debug.visible);
    this.addTool('sandbox_infiniteInk', () => (this.player.infiniteInk = !this.player.infiniteInk), () => this.player.infiniteInk);
    this.addTool('sandbox_god', () => (this.player.godMode = !this.player.godMode), () => this.player.godMode);
    this.addTool('sandbox_slow', () => this.toggleSlow(), () => this.engine.time.debugScale < 1);
    this.addTool('sandbox_pause', () => (this.paused = !this.paused), () => this.paused);
    this.addTool('sandbox_nextSection', () => this.teleport((this.sectionIndex + 1) % this.map.sections.length));
    this.addTool('sandbox_respawn', () => this.respawn());
    this.toolsPanel.addChild(this.toolsPanelBg, ...this.toolButtons.map((b) => b.button));
    this.toolsPanel.visible = false;
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('level1_lab');
    this.engine.time.reset();

    this.world.addChild(this.worldView, this.trajectory, this.playerView, this.debug.world);
    this.messageText.anchor.set(0.5);
    this.messageText.alpha = 0;
    this.hintText.anchor.set(0.5, 1);
    this.container.addChild(
      this.bg,
      this.world,
      this.pullIndicator,
      this.hudBg,
      this.hud,
      this.debug.screen,
      this.hintText,
      this.messageText,
      this.backButton,
      this.toolsButton,
      this.toolsPanel,
    );

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handlePointerDown, this);
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerup', this.handlePointerUp, this);
    this.container.on('pointerupoutside', this.handlePointerUp, this);
    this.container.on('pointercancel', this.handlePointerCancel, this);
    window.addEventListener('keydown', this.handleKeyDown);

    this.hud.setDepthLabel(t('sandbox_height'));
    this.refreshTexts();
    this.layout(ctx.width, ctx.height);
    this.respawnAt(0);
    this.engine.camera.snapTo(this.player.body.position.y);
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    this.container.off('pointerdown', this.handlePointerDown, this);
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerup', this.handlePointerUp, this);
    this.container.off('pointerupoutside', this.handlePointerUp, this);
    this.container.off('pointercancel', this.handlePointerCancel, this);
    this.engine.input.cancelDrag();
    this.engine.time.reset();
    this.engine.time.debugScale = 1;
    gsap.killTweensOf([this.messageText, this.toolsPanel, this.hintText]);
  }

  public override destroy(): void {
    this.playerView.destroy();
    this.worldView.destroy();
    this.hud.destroy();
    this.debug.destroy();
    super.destroy();
  }

  // ---------------------------------------------------------------------------
  // Simulation (fixed 60 Hz)
  // ---------------------------------------------------------------------------

  public onFixedUpdate(dt: number): void {
    if (this.paused && !this.stepOnce) return;
    this.stepOnce = false;

    const time = this.engine.time;
    const player = this.player;

    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) this.respawn();
      return;
    }

    // Aim slow-motion (§5.3): only while pulling a valid shot in water, limited per flight.
    const aiming = this.currentAimPreview() !== null;
    if (aiming && player.state !== 'ATTACHED' && player.consumeSlowmo(dt)) {
      time.target = C.AIM_TIME_SCALE;
    } else {
      time.target = 1;
    }

    const worldDt = time.advance(dt);

    // Apply a release queued by the pointer handler (keeps the simulation deterministic).
    if (this.pendingRelease) {
      this.applyRelease(this.pendingRelease);
      this.pendingRelease = null;
    }

    if (worldDt <= 0) return;
    if (!this.runFinished) this.runTime += worldDt;

    for (const enemy of this.enemies) enemy.update(worldDt * this.engine.getDifficultyConfig().hazardSpeedMultiplier);
    for (const hazard of this.pulsing) hazard.update(worldDt);
    for (const shrimp of this.shrimps) shrimp.update(worldDt);

    player.update(worldDt);
    const result = this.physics.step(player.body, worldDt);
    for (const contact of result.contacts) this.onContact(contact);
    if (result.attached) this.onAttached(result.attached);

    // Damage uses the small hurtbox (§7.1); hazards are not solid.
    if (player.invulnerabilityTimer <= 0) {
      const hit = this.physics.findHazardOverlap(player.body.position, C.PLAYER_HURTBOX_R);
      if (hit && player.takeHit(hit.contact.normal)) this.onHit();
    }

    for (const shrimp of this.shrimps) {
      if (shrimp.overlaps(player.body.position, C.PLAYER_PICKUP_R)) {
        shrimp.collect();
        player.collectShrimp();
        this.engine.audio.playSfx('shrimp_pickup');
      }
    }

    this.updateSection();

    if (player.isDead) {
      this.deathTimer = DEATH_RESPAWN_DELAY_S;
      this.showMessage(t('sandbox_dead'), 0xfca5a5);
    } else if (player.body.position.y > this.map.floorY + FALL_OUT_MARGIN) {
      this.respawn();
    }
  }

  private applyRelease(release: PendingRelease): void {
    const player = this.player;
    const outcome = player.tryLaunch(release.pull, release.maxDrag);
    if (outcome.kind === 'launch') {
      this.playerView.playLaunch();
      this.hideHint();
      this.engine.audio.playSfx('slingshot_release');
      if (this.runFinished && this.sectionIndex === 0) this.resetRun();
    } else if (outcome.kind === 'no-ink') {
      this.onNoInk();
    }
  }

  private onContact(contact: ContactEvent): void {
    if (contact.collider.surface === 'BOUNCE_PAD') {
      this.worldView.pulsePad(contact.collider);
      this.engine.camera.addShake(2);
    }
  }

  private onAttached(contact: ContactEvent): void {
    this.player.onAttached();
    this.playerView.playAttach(contact.impactSpeed);
    this.engine.audio.playSfx('attach_suction');

    // The section you stand in becomes your checkpoint.
    this.reachedSection = Math.max(this.reachedSection, this.sectionIndex);

    if (contact.collider === this.finishCollider && !this.runFinished) {
      this.runFinished = true;
      const s = this.player.stats;
      this.showMessage(
        `${t('sandbox_finish')}\n${this.runTime.toFixed(1)} s • ${s.jumps}× ↑ • ${s.shrimps}× 🦐 • ${s.hits}× ✖`,
        0xfde68a,
        3.5,
      );
    }
  }

  private onHit(): void {
    this.engine.time.triggerHitstop(C.HITSTOP_S);
    this.engine.camera.addShake(9);
    this.playerView.playHit();
    this.engine.audio.playSfx('hurt');
  }

  private onNoInk(): void {
    if (this.runTime - this.lastNoInkAt < 0.3) return;
    this.lastNoInkAt = this.runTime;
    this.hud.flashNoInk();
    this.playerView.playNoInk();
    this.engine.audio.playSfx('ink_empty');
  }

  private updateSection(): void {
    const y = this.player.body.position.y;
    const index = this.map.sections.findIndex((s) => y <= s.bottom && y > s.top);
    if (index >= 0 && index !== this.sectionIndex) {
      this.sectionIndex = index;
      this.hud.setSection(this.sectionLabel(index));
    }
  }

  // ---------------------------------------------------------------------------
  // Frame update (rendering)
  // ---------------------------------------------------------------------------

  public onUpdate(dt: number): void {
    const player = this.player;
    const preview = this.currentAimPreview();
    const camera = this.engine.camera;

    // Trajectory dots
    if (preview && preview.outcome.kind === 'launch') {
      const dots = this.physics.predict(
        player.body.position,
        preview.outcome.velocity,
        player.body.radius,
        C.TRAJECTORY_TIME_S,
        C.TRAJECTORY_DOTS,
        player.body.speedMultiplier,
      );
      this.trajectory.show(dots, preview.outcome.weakened ? 0xfbbf24 : 0x67e8f9);
    } else {
      this.trajectory.hide();
    }
    this.drawPullIndicator(preview);

    // Camera: player at ~70% of the screen, look-ahead while aiming upward.
    let lookAhead = 0;
    if (preview && preview.outcome.kind === 'launch' && preview.outcome.direction.y < 0) {
      lookAhead = -C.AIM_LOOK_AHEAD_PX * preview.outcome.power * -preview.outcome.direction.y;
    }
    camera.maxY = this.map.floorY - ((1 - C.CAMERA_PLAYER_SCREEN_Y) * this.viewHeight) / this.worldScale;
    camera.follow(player.body.position.y, dt, lookAhead);
    const shake = camera.updateShake(dt);
    this.world.position.set(
      (this.viewWidth - C.WORLD_WIDTH * this.worldScale) / 2 + shake.offsetX,
      this.viewHeight * C.CAMERA_PLAYER_SCREEN_Y - camera.y * this.worldScale + shake.offsetY,
    );

    // Views
    this.worldView.update(dt);
    const lookTarget = preview && preview.outcome.kind === 'launch'
      ? this.world.toGlobal({
          x: player.body.position.x + preview.outcome.direction.x * 120,
          y: player.body.position.y + preview.outcome.direction.y * 120,
        })
      : null;
    this.playerView.sync(player, dt, lookTarget);

    const depth = START_DEPTH_M + Math.min(0, player.body.position.y) / PX_PER_METER;
    this.hud.update(
      player.hp,
      player.ink,
      depth,
      preview && preview.outcome.kind === 'launch' ? preview.outcome.inkCost : null,
      player.infiniteInk,
    );

    this.debug.update(
      player,
      dt,
      this.engine.time.scale * this.engine.time.debugScale,
      `section   ${this.sectionIndex + 1}  checkpoint ${this.reachedSection + 1}  run ${this.runTime.toFixed(1)} s${this.paused ? '  [PAUSED]' : ''}`,
    );
  }

  /** Evaluates the shot the current drag would fire, without changing any state. */
  private currentAimPreview(): { outcome: ReturnType<typeof evaluateShot>; pull: Vec2 } | null {
    const pull = this.engine.input.getPull();
    if (!pull || !this.player.canAim || this.deathTimer > 0) return null;
    const body = this.player.body;
    const outcome = evaluateShot({
      pull,
      maxDrag: maxDragPx(this.viewWidth),
      ink: this.player.ink,
      attachedNormal: body.state === 'ATTACHED' ? body.surfaceNormal : null,
      impulseMultiplier: body.impulseMultiplier,
      infiniteInk: this.player.infiniteInk,
    });
    if (outcome.kind === 'cancelled') return null;
    return { outcome, pull };
  }

  private drawPullIndicator(preview: ReturnType<PhysicsSandboxScene['currentAimPreview']>): void {
    const g = this.pullIndicator.clear();
    const sling = this.engine.input.slingshot;
    if (!sling.isDragging) return;

    const { dragStart, dragCurrent } = sling;
    const maxDrag = maxDragPx(this.viewWidth);
    g.circle(dragStart.x, dragStart.y, C.MIN_DRAG_PX).stroke({ width: 1.5, color: 0xffffff, alpha: 0.35 });
    g.circle(dragStart.x, dragStart.y, maxDrag).stroke({ width: 1, color: 0xffffff, alpha: 0.08 });

    let color = 0x94a3b8;
    let power = 0;
    if (preview) {
      if (preview.outcome.kind === 'launch') {
        power = preview.outcome.power;
        color = preview.outcome.weakened ? 0xfbbf24 : power > 0.85 ? 0xf472b6 : 0x67e8f9;
      } else {
        color = 0xf87171;
      }
    }
    g.moveTo(dragStart.x, dragStart.y)
      .lineTo(dragCurrent.x, dragCurrent.y)
      .stroke({ width: 3 + power * 3, color, alpha: 0.75, cap: 'round' });
    g.circle(dragCurrent.x, dragCurrent.y, 7 + power * 6).fill({ color, alpha: 0.8 });
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private handlePointerDown(e: FederatedPointerEvent): void {
    // Buttons bubble their presses up to the scene container: ignore those.
    if (e.target !== this.container) return;
    if (this.toolsOpen) this.toggleTools();
    this.engine.input.beginDrag(e.global.x, e.global.y, e.pointerId);
    this.engine.audio.playSfx('slingshot_pull');
  }

  private handlePointerMove(e: FederatedPointerEvent): void {
    this.engine.input.updateDrag(e.global.x, e.global.y, e.pointerId);
  }

  private handlePointerUp(e: FederatedPointerEvent): void {
    const pull = this.engine.input.endDrag(e.pointerId);
    if (!pull) return;
    this.pendingRelease = { pull, maxDrag: maxDragPx(this.viewWidth) };
    if (this.paused) this.stepOnce = true;
  }

  private handlePointerCancel(): void {
    this.engine.input.cancelDrag();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    if (key >= '0' && key <= '9') {
      const index = key === '0' ? 9 : Number(key) - 1;
      if (index < this.map.sections.length) this.teleport(index);
      return;
    }
    switch (key) {
      case 'd':
        this.debug.setVisible(!this.debug.visible);
        break;
      case 'r':
        this.respawn();
        break;
      case 'i':
        this.player.infiniteInk = !this.player.infiniteInk;
        break;
      case 'g':
        this.player.godMode = !this.player.godMode;
        break;
      case 't':
        this.toggleSlow();
        break;
      case 'p':
        this.paused = !this.paused;
        break;
      case '.':
        this.stepOnce = true;
        break;
      case 'm':
        this.engine.input.toggleAimMode();
        break;
      case 'escape':
        this.handleBack();
        return;
      default:
        return;
    }
    this.refreshTexts();
  };

  // ---------------------------------------------------------------------------
  // Respawn / sections / UI
  // ---------------------------------------------------------------------------

  private respawn(): void {
    this.respawnAt(this.reachedSection);
  }

  private teleport(index: number): void {
    this.reachedSection = index;
    this.respawnAt(index);
    this.engine.camera.snapTo(this.player.body.position.y);
    if (index === 0) this.resetRun();
  }

  private respawnAt(index: number): void {
    const section = this.map.sections[index];
    this.player.respawn(section.spawn, section.spawnNormal);
    this.sectionIndex = index;
    this.deathTimer = 0;
    this.pendingRelease = null;
    this.engine.input.cancelDrag();
    this.engine.time.reset();
    this.hud.setSection(this.sectionLabel(index));
  }

  private resetRun(): void {
    this.runTime = 0;
    this.runFinished = false;
    this.player.stats.jumps = 0;
    this.player.stats.shrimps = 0;
    this.player.stats.hits = 0;
  }

  private sectionLabel(index: number): string {
    const section = this.map.sections[index];
    return `${index + 1}/${this.map.sections.length} · ${t(`sandbox_section_${section.id}` as TranslationKey)}`;
  }

  private toggleSlow(): void {
    this.engine.time.debugScale = this.engine.time.debugScale < 1 ? 1 : 0.25;
  }

  private showHint(): void {
    this.hintVisible = true;
    gsap.killTweensOf(this.hintText);
    this.hintText.alpha = 1;
  }

  private hideHint(): void {
    if (!this.hintVisible) return;
    this.hintVisible = false;
    gsap.to(this.hintText, { alpha: 0, duration: 0.6, delay: 1.5 });
  }

  private showMessage(text: string, color: number, duration = 1.2): void {
    this.messageText.text = text;
    this.messageText.style.fill = color;
    gsap.killTweensOf(this.messageText);
    gsap.fromTo(this.messageText, { alpha: 0 }, { alpha: 1, duration: 0.15 });
    gsap.to(this.messageText, { alpha: 0, duration: 0.4, delay: duration });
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

  private refreshTexts(): void {
    this.toolsButton.setLabel(`${t('sandbox_tools')} ${this.toolsOpen ? '▴' : '▾'}`);
    for (const tool of this.toolButtons) {
      const on = tool.isOn?.();
      tool.button.setLabel(tool.label ? tool.label() : `${t(tool.key)}${on === undefined ? '' : on ? ': ON' : ': OFF'}`);
      tool.button.setActive(on === true);
    }
    const mode = this.engine.input.getAimMode();
    const keys = this.viewWidth >= 600 ? `\n${t('sandbox_keys')}` : '';
    const hint = `${t(mode === 'slingshot' ? 'sandbox_hint_slingshot' : 'sandbox_hint_direct')}${keys}`;
    if (hint !== this.hintText.text) {
      this.hintText.text = hint;
      this.showHint();
    }
  }

  private layout(width: number, height: number): void {
    this.viewWidth = width;
    this.viewHeight = height;
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.worldScale = Math.min(width / (C.WORLD_WIDTH + SIDE_MARGIN * 2), height / 760);
    this.world.scale.set(this.worldScale);

    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: 0x03111f },
        { offset: 1, color: 0x010810 },
      ],
    });
    this.bg.clear().rect(0, 0, width, height).fill(gradient);

    const top = Math.max(10, height * 0.015);
    this.hudBg
      .clear()
      .rect(0, 0, width, top + 96)
      .fill({ color: 0x020617, alpha: 0.6 });
    this.hud.layout(width, top + 36);
    this.backButton.position.set(52, top + 16);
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

    this.debug.screen.position.set(8, top + 100);
    this.hintText.style.wordWrapWidth = Math.min(width - 24, 520);
    this.refreshTexts();
    this.hintText.position.set(width / 2, height - 10);
    this.messageText.position.set(width / 2, height * 0.38);
  }

  private handleBack(): void {
    this.engine.audio.playSfx('ui_click');
    this.onBack();
  }
}
