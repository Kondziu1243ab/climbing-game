import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import {
  DIFFICULTY_ORDER,
  type DifficultyId,
} from '../engine/difficulty';
import {
  getDifficultyDescription,
  getDifficultyLabel,
  getLanguage,
  t,
  toggleLanguage,
} from '../i18n';
import { PHYSICS_CONSTANTS } from '../physics/constants';
import { HeroPlaygroundScene } from './HeroPlaygroundScene';
import { OctopusPreview } from './OctopusPreview';

interface Bubble {
  gfx: Graphics;
  x: number;
  y: number;
  speed: number;
  swayPhase: number;
  swayAmp: number;
  minY: number;
  maxY: number;
  baseX: number;
}

interface DifficultyPill {
  id: DifficultyId;
  container: Container;
  bg: Graphics;
  label: Text;
}

const LOGICAL_WIDTH: number = PHYSICS_CONSTANTS.WORLD_WIDTH;
const PILL_WIDTH = 112;
const PILL_HEIGHT = 40;
const PILL_GAP = 10;

/**
 * Living title screen set inside the ABYSS underwater laboratory at 3000 m depth.
 * Features Oktuś in the quarantine tank, pointer-tracking eyes, difficulty selection,
 * and a seamless GSAP alarm-and-escape transition into Level 1.
 */
export class StartScreenScene extends Scene {
  private readonly engine: Engine;

  // Layout containers
  private readonly bgLayer = new Container();
  private readonly stageColumn = new Container();
  private readonly labLayer = new Container();
  private readonly tankLayer = new Container();
  private readonly bubblesLayer = new Container();
  private readonly uiLayer = new Container();
  private readonly alarmOverlay = new Graphics();

  // Dynamic background & pillars
  private readonly bgRect = new Graphics();
  private readonly leftPillar = new Graphics();
  private readonly rightPillar = new Graphics();
  private readonly observationWindow = new Container();
  private readonly scientist = new Graphics();

  // Tank elements
  private readonly tankBody = new Graphics();
  private readonly tankLid = new Container();
  private readonly statusLed = new Graphics();
  private readonly tankLabel!: Text;
  private readonly octopus = new OctopusPreview();

  // UI elements
  private readonly topHeader = new Container();
  private readonly bottomControls = new Container();
  private readonly muteButton = new Container();
  private readonly muteIcon = new Graphics();
  private readonly langButton = new Container();
  private langLabel!: Text;
  private readonly testHeroButton = new Container();
  private readonly ctaContainer = new Container();
  private readonly ctaBg = new Graphics();
  private readonly ctaGlow = new Graphics();
  private titleText!: Text;
  private subtitleText!: Text;
  private difficultyHeadingText!: Text;
  private ctaLabel!: Text;
  private controlHintText!: Text;
  private readonly difficultyDescription!: Text;
  private readonly difficultyPills: DifficultyPill[] = [];

  // State
  private readonly bubbles: Bubble[] = [];
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  private stageX = 0;
  private stageWidth: number = LOGICAL_WIDTH;
  private tankCenterX = LOGICAL_WIDTH / 2;
  private tankCenterY = 360;
  private elapsed = 0;
  private isLaunching = false;

  // GSAP references for clean teardown
  private introTimeline: gsap.core.Timeline | null = null;
  private ctaPulseTween: gsap.core.Tween | null = null;
  private launchTimeline: gsap.core.Timeline | null = null;

  constructor(engine: Engine) {
    super();
    this.engine = engine;

    this.tankLabel = new Text({
      text: 'ABYSS // 08',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fontWeight: '700',
        fill: 0x7dd3fc,
        letterSpacing: 2.5,
      },
    });
    this.tankLabel.anchor.set(0.5);

    this.difficultyDescription = new Text({
      text: getDifficultyDescription(this.engine.getDifficultyConfig().id),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 12.5,
        fontWeight: '500',
        fill: 0x94a3b8,
      },
    });
    this.difficultyDescription.anchor.set(0.5);
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic('menu');

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerdown', this.handlePointerMove, this);

    this.bgLayer.eventMode = 'none';
    this.labLayer.eventMode = 'none';
    this.tankLayer.eventMode = 'none';
    this.bubblesLayer.eventMode = 'none';
    this.leftPillar.eventMode = 'none';
    this.rightPillar.eventMode = 'none';
    this.alarmOverlay.eventMode = 'none';

    this.buildBackground();
    this.buildObservationWindow();
    this.buildTank();
    this.buildBubbles();
    this.buildTopHeader();
    this.buildBottomControls();

    this.stageColumn.addChild(
      this.labLayer,
      this.tankLayer,
      this.bubblesLayer,
      this.uiLayer,
    );

    this.container.addChild(
      this.bgLayer,
      this.stageColumn,
      this.leftPillar,
      this.rightPillar,
      this.alarmOverlay,
    );

    this.layout(ctx.width, ctx.height);
    this.refreshDifficultyUI(false);
    this.playIntroAnimations();
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onUpdate(dt: number): void {
    this.elapsed += dt;

    // Octopus gentle floating & eye tracking inside the tank
    if (!this.isLaunching) {
      const bobY = Math.sin(this.elapsed * 2.1) * 7;
      const swayX = Math.cos(this.elapsed * 1.3) * 3;
      this.octopus.position.set(this.tankCenterX + swayX, this.tankCenterY + bobY);
    }
    this.octopus.update(dt);

    // Subtle scientist observation movement behind armored glass
    this.scientist.x = Math.sin(this.elapsed * 0.45) * 18;
    this.scientist.y = Math.sin(this.elapsed * 1.4) * 1.5;

    // Rising bubbles
    for (const bubble of this.bubbles) {
      bubble.y -= bubble.speed * dt;
      bubble.x =
        bubble.baseX + Math.sin(this.elapsed * 2.4 + bubble.swayPhase) * bubble.swayAmp;
      if (bubble.y < bubble.minY) {
        bubble.y = bubble.maxY;
      }
      bubble.gfx.position.set(bubble.x, bubble.y);
    }
  }

  public onExit(): void {
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerdown', this.handlePointerMove, this);

    this.introTimeline?.kill();
    this.ctaPulseTween?.kill();
    this.launchTimeline?.kill();
    gsap.killTweensOf([
      this.topHeader,
      this.bottomControls,
      this.tankLid,
      this.octopus,
      this.octopus.scale,
      this.alarmOverlay,
      this.muteButton,
      this.testHeroButton,
      this.testHeroButton.scale,
      this.ctaContainer,
      this.ctaGlow,
    ]);
  }

  private handlePointerMove = (e: { global: { x: number; y: number } }): void => {
    if (this.isLaunching) return;
    this.octopus.lookAt(e.global.x, e.global.y);
  };

  private buildBackground(): void {
    this.bgLayer.addChild(this.bgRect);
  }

  private buildObservationWindow(): void {
    const windowFrame = new Graphics()
      .roundRect(-155, -75, 310, 150, 10)
      .fill({ color: 0x0b2236, alpha: 0.78 })
      .stroke({ width: 3, color: 0x26394a });

    // Subtle interior lab desk / monitor glow
    const monitorGlow = new Graphics()
      .roundRect(-130, 10, 68, 36, 4)
      .fill({ color: 0x164e63, alpha: 0.55 })
      .rect(-122, 18, 52, 20)
      .fill({ color: 0x22d3ee, alpha: 0.25 });

    // Scientist silhouette behind armored glass (#DCEAF2 dimmed)
    this.scientist
      .circle(0, -24, 13)
      .fill({ color: 0xdceaf2, alpha: 0.28 })
      .roundRect(-16, -9, 32, 62, 10)
      .fill({ color: 0xdceaf2, alpha: 0.24 });
    this.scientist.position.set(24, 12);

    // Diagonal glass reflections
    const reflections = new Graphics()
      .poly([-120, -70, -75, -70, -135, 70, -150, 70])
      .fill({ color: 0x7dd3fc, alpha: 0.08 })
      .poly([30, -70, 58, -70, -5, 70, -33, 70])
      .fill({ color: 0x7dd3fc, alpha: 0.06 });

    // Vertical structural pipes
    const pipes = new Graphics()
      .rect(-195, -240, 12, 540)
      .fill({ color: 0x1c2c3b })
      .rect(183, -240, 12, 540)
      .fill({ color: 0x1c2c3b });

    this.observationWindow.addChild(
      pipes,
      windowFrame,
      monitorGlow,
      this.scientist,
      reflections,
    );
    this.labLayer.addChild(this.observationWindow);
  }

  private buildTank(): void {
    // Glass containment cylinder
    this.tankBody
      // Outer glass shell
      .roundRect(-86, -120, 172, 230, 22)
      .fill({ color: 0x0e334d, alpha: 0.36 })
      .stroke({ width: 3, color: 0x7bdff2, alpha: 0.55 })
      // Glass highlight streak
      .roundRect(-72, -104, 12, 194, 6)
      .fill({ color: 0xddf7ff, alpha: 0.14 })
      // Metallic base pedestal
      .roundRect(-96, 102, 192, 34, 8)
      .fill({ color: 0x26394a })
      .stroke({ width: 2, color: 0x3a5f78 })
      // Oxygen intake pipes
      .rect(-116, 112, 20, 14)
      .fill({ color: 0x354754 })
      .rect(96, 112, 20, 14)
      .fill({ color: 0x354754 });

    this.tankLabel.position.set(0, 119);

    // Status LED (cyan -> alarm red on launch)
    this.drawStatusLed(0x3ae8ff);
    this.statusLed.position.set(70, 119);

    // Top hatch lid (rotates/lifts open on launch)
    const lidShape = new Graphics()
      .roundRect(-92, -14, 184, 24, 7)
      .fill({ color: 0x26394a })
      .stroke({ width: 2, color: 0x47657d })
      .roundRect(-34, -20, 68, 8, 4)
      .fill({ color: 0x3a5f78 });
    this.tankLid.addChild(lidShape);
    this.tankLid.pivot.set(-92, 0);

    this.tankLayer.addChild(
      this.tankBody,
      this.tankLabel,
      this.statusLed,
      this.tankLid,
      this.octopus,
    );
  }

  private drawStatusLed(color: number): void {
    this.statusLed
      .clear()
      .circle(0, 0, 8)
      .fill({ color, alpha: 0.25 })
      .circle(0, 0, 4)
      .fill({ color });
  }

  private buildBubbles(): void {
    for (let i = 0; i < 14; i++) {
      const radius = 2 + (i % 4) * 1.3;
      const gfx = new Graphics()
        .circle(0, 0, radius)
        .fill({ color: 0x7dd3fc, alpha: 0.22 })
        .stroke({ width: 1, color: 0xddf7ff, alpha: 0.45 });

      const baseX = -62 + ((i * 37) % 124);
      const minY = -105;
      const maxY = 92;
      const y = minY + ((i * 29) % (maxY - minY));

      this.bubblesLayer.addChild(gfx);
      this.bubbles.push({
        gfx,
        x: baseX,
        y,
        baseX,
        speed: 24 + (i % 5) * 9,
        swayPhase: i * 0.9,
        swayAmp: 3 + (i % 3) * 1.5,
        minY,
        maxY,
      });
    }
  }

  private buildTopHeader(): void {
    const depthBadgeBg = new Graphics()
      .roundRect(-92, 0, 184, 26, 13)
      .fill({ color: 0x0b2236, alpha: 0.85 })
      .stroke({ width: 1, color: 0x3ae8ff, alpha: 0.45 });

    const depthBadgeText = new Text({
      text: 'PROJEKT ABYSS • 3000 m',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fontWeight: '700',
        fill: 0x7dd3fc,
        letterSpacing: 1.8,
      },
    });
    depthBadgeText.anchor.set(0.5);
    depthBadgeText.position.set(0, 13);

    this.titleText = new Text({
      text: t('gameTitle'),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 32,
        fontWeight: '800',
        fill: 0xf0f9ff,
        letterSpacing: 1,
        dropShadow: {
          color: 0x0ea5e9,
          alpha: 0.45,
          blur: 10,
          distance: 0,
        },
        padding: 12,
      },
    });
    this.titleText.anchor.set(0.5);
    this.titleText.position.set(0, 56);

    this.subtitleText = new Text({
      text: t('gameSubtitle'),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 13,
        fontWeight: '500',
        fill: 0x94a3b8,
      },
    });
    this.subtitleText.anchor.set(0.5);
    this.subtitleText.position.set(0, 86);

    // Mute toggle button
    const muteBg = new Graphics()
      .circle(0, 0, 18)
      .fill({ color: 0x0d263b, alpha: 0.85 })
      .stroke({ width: 1.5, color: 0x3a5f78 });

    this.drawMuteIcon();
    this.muteButton.addChild(muteBg, this.muteIcon);
    this.muteButton.eventMode = 'static';
    this.muteButton.cursor = 'pointer';
    this.muteButton.on('pointertap', this.handleToggleMute, this);

    // Language toggle button (PL / EN)
    const langBg = new Graphics()
      .roundRect(-22, -13, 44, 26, 13)
      .fill({ color: 0x0d263b, alpha: 0.85 })
      .stroke({ width: 1.3, color: 0x3a5f78 });

    this.langLabel = new Text({
      text: getLanguage().toUpperCase(),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fontWeight: '700',
        fill: 0x7dd3fc,
        letterSpacing: 1.2,
      },
    });
    this.langLabel.anchor.set(0.5);
    this.langButton.addChild(langBg, this.langLabel);
    this.langButton.eventMode = 'static';
    this.langButton.cursor = 'pointer';
    this.langButton.on('pointertap', this.handleToggleLanguage, this);

    // Small "Test Hero" pill button (top-left, opposite mute button)
    const testHeroBg = new Graphics()
      .roundRect(-38, -13, 76, 26, 13)
      .fill({ color: 0x0d263b, alpha: 0.85 })
      .stroke({ width: 1.3, color: 0x3a5f78 });

    const testHeroLabel = new Text({
      text: 'TEST HERO',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 10,
        fontWeight: '700',
        fill: 0x7dd3fc,
        letterSpacing: 0.8,
      },
    });
    testHeroLabel.anchor.set(0.5);

    this.testHeroButton.addChild(testHeroBg, testHeroLabel);
    this.testHeroButton.eventMode = 'static';
    this.testHeroButton.cursor = 'pointer';
    this.testHeroButton.on('pointerdown', (e) => {
      e.stopPropagation();
      if (!this.isLaunching) {
        gsap.to(this.testHeroButton.scale, { x: 0.94, y: 0.94, duration: 0.08 });
      }
    });
    this.testHeroButton.on('pointerup', () => {
      gsap.to(this.testHeroButton.scale, { x: 1, y: 1, duration: 0.12 });
    });
    this.testHeroButton.on('pointerupoutside', () => {
      gsap.to(this.testHeroButton.scale, { x: 1, y: 1, duration: 0.12 });
    });
    this.testHeroButton.on('pointertap', this.handleTestHeroClick, this);

    this.topHeader.addChild(depthBadgeBg, depthBadgeText, this.titleText, this.subtitleText);
    this.uiLayer.addChild(this.topHeader, this.muteButton, this.langButton, this.testHeroButton);
  }

  private drawMuteIcon(): void {
    const muted = this.engine.audio.getSettings().muted;
    const color = muted ? 0x64748b : 0x7dd3fc;

    this.muteIcon
      .clear()
      // Speaker body
      .poly([-7, -4, -3, -4, 2, -8, 2, 8, -3, 4, -7, 4])
      .fill({ color });

    if (muted) {
      this.muteIcon
        .moveTo(5, -4)
        .lineTo(10, 4)
        .moveTo(10, -4)
        .lineTo(5, 4)
        .stroke({ width: 2, color: 0xff5c6c });
    } else {
      this.muteIcon
        .arc(3, 0, 5, -0.7, 0.7)
        .stroke({ width: 1.8, color })
        .arc(3, 0, 8.5, -0.7, 0.7)
        .stroke({ width: 1.6, color, alpha: 0.7 });
    }
  }

  private buildBottomControls(): void {
    this.difficultyHeadingText = new Text({
      text: t('difficultyHeading'),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fontWeight: '700',
        fill: 0x7dd3fc,
        letterSpacing: 2,
      },
    });
    this.difficultyHeadingText.anchor.set(0.5);
    this.difficultyHeadingText.position.set(0, -104);

    // Difficulty pill selector
    const totalWidth =
      DIFFICULTY_ORDER.length * PILL_WIDTH + (DIFFICULTY_ORDER.length - 1) * PILL_GAP;
    const startX = -totalWidth / 2 + PILL_WIDTH / 2;

    DIFFICULTY_ORDER.forEach((id, index) => {
      const pillContainer = new Container();
      pillContainer.position.set(startX + index * (PILL_WIDTH + PILL_GAP), -68);
      pillContainer.eventMode = 'static';
      pillContainer.cursor = 'pointer';

      const bg = new Graphics();
      const label = new Text({
        text: getDifficultyLabel(id),
        style: {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: 0xe2e8f0,
          letterSpacing: 0.8,
        },
      });
      label.anchor.set(0.5);

      pillContainer.addChild(bg, label);
      pillContainer.on('pointertap', () => this.selectDifficulty(id));

      this.difficultyPills.push({ id, container: pillContainer, bg, label });
      this.bottomControls.addChild(pillContainer);
    });

    this.difficultyDescription.position.set(0, -34);

    // Primary CTA Button ("UCIEKAJ")
    this.ctaGlow
      .roundRect(-138, -32, 276, 64, 32)
      .fill({ color: 0xff8a75, alpha: 0.22 });

    this.ctaBg
      .roundRect(-130, -28, 260, 56, 28)
      .fill({ color: 0xff7a66 })
      .stroke({ width: 2, color: 0xffcdb8 });

    this.ctaLabel = new Text({
      text: t('startButton'),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 21,
        fontWeight: '800',
        fill: 0x071320,
        letterSpacing: 2.5,
      },
    });
    this.ctaLabel.anchor.set(0.5);

    this.ctaContainer.position.set(0, 26);
    this.ctaContainer.eventMode = 'static';
    this.ctaContainer.cursor = 'pointer';
    this.ctaContainer.addChild(this.ctaGlow, this.ctaBg, this.ctaLabel);
    this.ctaContainer.on('pointertap', this.handleStartClick, this);
    this.ctaContainer.on('pointerdown', () => {
      if (!this.isLaunching) {
        gsap.to(this.ctaContainer.scale, { x: 0.96, y: 0.96, duration: 0.1 });
      }
    });
    this.ctaContainer.on('pointerupoutside', () => {
      if (!this.isLaunching) {
        gsap.to(this.ctaContainer.scale, { x: 1, y: 1, duration: 0.15 });
      }
    });

    this.controlHintText = new Text({
      text: t('controlsHint'),
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11.5,
        fill: 0x64748b,
      },
    });
    this.controlHintText.anchor.set(0.5);
    this.controlHintText.position.set(0, 72);

    this.bottomControls.addChild(
      this.difficultyHeadingText,
      this.difficultyDescription,
      this.ctaContainer,
      this.controlHintText,
    );
    this.uiLayer.addChild(this.bottomControls);
  }

  private handleToggleLanguage = (): void => {
    if (this.isLaunching) return;
    this.engine.audio.playSfx('ui_click');
    const next = toggleLanguage();
    this.langLabel.text = next.toUpperCase();
    this.applyLanguage();
  };

  private applyLanguage(): void {
    this.titleText.text = t('gameTitle');
    this.subtitleText.text = t('gameSubtitle');
    this.difficultyHeadingText.text = t('difficultyHeading');
    this.ctaLabel.text = t('startButton');
    this.controlHintText.text = t('controlsHint');
    for (const pill of this.difficultyPills) {
      pill.label.text = getDifficultyLabel(pill.id);
    }
    this.difficultyDescription.text = getDifficultyDescription(this.engine.getDifficulty());
  }

  private selectDifficulty(id: DifficultyId): void {
    if (this.isLaunching) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.setDifficulty(id);
    this.refreshDifficultyUI(true);
  }

  private refreshDifficultyUI(animate: boolean): void {
    const active = this.engine.getDifficulty();

    for (const pill of this.difficultyPills) {
      const isSelected = pill.id === active;
      pill.bg
        .clear()
        .roundRect(-PILL_WIDTH / 2, -PILL_HEIGHT / 2, PILL_WIDTH, PILL_HEIGHT, 20)
        .fill({
          color: isSelected ? 0x0ea5e9 : 0x0d263b,
          alpha: isSelected ? 0.95 : 0.8,
        })
        .stroke({
          width: isSelected ? 2 : 1.2,
          color: isSelected ? 0x67f3ff : 0x334155,
        });

      pill.label.style.fill = isSelected ? 0x030a14 : 0xcbd5e1;

      if (animate && isSelected) {
        gsap.fromTo(
          pill.container.scale,
          { x: 0.92, y: 0.92 },
          { x: 1, y: 1, duration: 0.25, ease: 'back.out(2)' },
        );
      }
    }

    this.difficultyDescription.text = getDifficultyDescription(active);
  }

  private handleToggleMute = (): void => {
    const nextMuted = !this.engine.audio.getSettings().muted;
    this.engine.audio.setMuted(nextMuted);
    this.engine.audio.playSfx('ui_click');
    this.drawMuteIcon();
  };

  private handleTestHeroClick = (): void => {
    if (this.isLaunching) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.setScene(new HeroPlaygroundScene(this.engine));
  };

  private handleStartClick = (): void => {
    if (this.isLaunching) return;
    this.isLaunching = true;
    this.engine.audio.playSfx('ui_click');

    this.ctaPulseTween?.kill();
    this.introTimeline?.kill();

    this.launchTimeline = gsap.timeline({
      onComplete: () => {
        const level1 = this.engine.levels.createLevelScene('level1-laboratorium', this.engine);
        this.engine.setScene(level1);
      },
    });

    // 1. UI slides down & fades out; alarm LED turns red
    this.launchTimeline
      .to(this.ctaContainer.scale, { x: 1.05, y: 1.05, duration: 0.12, ease: 'power1.out' })
      .to(
        [this.topHeader, this.bottomControls, this.muteButton, this.testHeroButton],
        {
          alpha: 0,
          y: '+=16',
          duration: 0.3,
          ease: 'power2.in',
        },
        0.05,
      )
      .call(
        () => {
          this.drawStatusLed(0xff334b);
          this.octopus.heroView.setEyeExpressionOverride('surprised');
        },
        undefined,
        0.1,
      )
      // 2. Red emergency alarm pulse
      .to(
        this.alarmOverlay,
        {
          alpha: 0.34,
          duration: 0.18,
          yoyo: true,
          repeat: 2,
          ease: 'sine.inOut',
        },
        0.1,
      )
      // 3. Tank hatch opens
      .to(
        this.tankLid,
        {
          rotation: -0.65,
          y: '-=12',
          duration: 0.32,
          ease: 'back.out(1.6)',
        },
        0.22,
      )
      // 4. Oktuś squashes to aim, then stretches and shoots upward
      .to(
        this.octopus.scale,
        {
          x: 1.18,
          y: 0.78,
          duration: 0.18,
          ease: 'power2.out',
        },
        0.28,
      )
      .call(
        () => {
          this.octopus.heroView.setEyeExpressionOverride(null);
          this.octopus.heroView.setAnimationState('SWIMMING');
        },
        undefined,
        0.46,
      )
      .to(
        this.octopus.scale,
        {
          x: 0.82,
          y: 1.32,
          duration: 0.36,
          ease: 'power3.in',
        },
        0.46,
      )
      .to(
        this.octopus,
        {
          y: -140,
          alpha: 0,
          duration: 0.42,
          ease: 'power3.in',
        },
        0.46,
      );
  };

  private playIntroAnimations(): void {
    this.topHeader.alpha = 0;
    this.bottomControls.alpha = 0;

    this.introTimeline = gsap.timeline();
    this.introTimeline
      .fromTo(
        this.topHeader,
        { alpha: 0, y: this.topHeader.y - 16 },
        { alpha: 1, y: this.topHeader.y, duration: 0.55, ease: 'power2.out' },
      )
      .fromTo(
        this.bottomControls,
        { alpha: 0, y: this.bottomControls.y + 20 },
        { alpha: 1, y: this.bottomControls.y, duration: 0.55, ease: 'power2.out' },
        '-=0.35',
      );

    this.ctaPulseTween = gsap.to(this.ctaGlow, {
      alpha: 0.55,
      duration: 1.3,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  }

  private layout(width: number, height: number): void {
    this.hitRect.width = width;
    this.hitRect.height = height;

    this.stageWidth = Math.min(LOGICAL_WIDTH, width);
    this.stageX = (width - this.stageWidth) / 2;
    this.stageColumn.position.set(this.stageX, 0);

    const centerX = this.stageWidth / 2;
    this.tankCenterX = centerX;
    this.tankCenterY = Math.max(250, Math.min(height * 0.46, height - 290));

    // Background deep-lab gradient
    const bgGradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: 0x081826 },
        { offset: 0.6, color: 0x0d263b },
        { offset: 1, color: 0x05101a },
      ],
    });
    this.bgRect.clear().rect(0, 0, width, height).fill(bgGradient);

    // Side pillars for wide desktop screens (> 450 px)
    this.leftPillar.clear();
    this.rightPillar.clear();
    if (this.stageX > 1) {
      this.leftPillar
        .rect(0, 0, this.stageX, height)
        .fill({ color: 0x0a141f })
        .rect(this.stageX - 8, 0, 8, height)
        .fill({ color: 0x1e2d3d });

      const rightX = this.stageX + this.stageWidth;
      this.rightPillar
        .rect(rightX, 0, width - rightX, height)
        .fill({ color: 0x0a141f })
        .rect(rightX, 0, 8, height)
        .fill({ color: 0x1e2d3d });
    }

    // Alarm vignette overlay
    this.alarmOverlay
      .clear()
      .rect(0, 0, width, height)
      .fill({ color: 0xff2442, alpha: 1 });
    this.alarmOverlay.alpha = 0;

    // Position scene layers inside the centered column
    this.observationWindow.position.set(centerX, this.tankCenterY - 26);

    this.tankBody.position.set(centerX, this.tankCenterY);
    this.tankLabel.position.set(centerX, this.tankCenterY + 119);
    this.statusLed.position.set(centerX + 70, this.tankCenterY + 119);
    this.tankLid.position.set(centerX - 92, this.tankCenterY - 122);
    this.bubblesLayer.position.set(centerX, this.tankCenterY);

    if (!this.isLaunching) {
      this.octopus.position.set(centerX, this.tankCenterY);
    }

    // Position UI
    const topPad = Math.max(24, height * 0.05);
    this.topHeader.position.set(centerX, topPad);
    this.muteButton.position.set(this.stageWidth - 28, topPad + 14);
    this.langButton.position.set(this.stageWidth - 76, topPad + 14);
    this.bottomControls.position.set(centerX, height - 102);

    // Responsive scale if viewport is narrower than 380 px
    const uiScale = this.stageWidth < 380 ? this.stageWidth / 380 : 1;
    this.topHeader.scale.set(uiScale);
    this.testHeroButton.scale.set(uiScale);
    this.testHeroButton.position.set(10 + 38 * uiScale, topPad + 13);
    this.bottomControls.scale.set(uiScale);
  }
}
