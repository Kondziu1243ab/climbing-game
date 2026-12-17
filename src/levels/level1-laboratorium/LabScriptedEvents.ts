import gsap from 'gsap';
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { Hero } from '../../hero';
import { recordLevelCompletion } from '../shared/ProgressStore';
import { LEVEL1_CONSTANTS } from './constants';
import { getLabGlowDiscTexture } from './LabTextures';
import { altToY } from './types';

export interface ScriptedEventCallbacks {
  onPrologueReady: () => void;
  onScientist1Notice: () => void;
  onWarningState: () => void;
  onAlarmState: () => void;
  onLockdownButton: () => void;
  onStartChase: () => void;
  onExitComplete: () => void;
}

/**
 * Orchestrates Stage 1 narrative & gameplay scripted events via GSAP timelines:
 *  - Prologue (detailed ABYSS-08 tank pedestal, cracked gasket, power flicker, lid pop, bubble burst)
 *  - Altitude triggers (scientist notice, warning, alarm, lockdown)
 *  - Exit transition (monumental PURGE // EXT circular valve -> Stage 2)
 */
export class LabScriptedEvents {
  public readonly tankBase = new Container();
  public readonly tankLid = new Container();
  public readonly exitValve = new Container();
  public readonly fadeOverlay = new Graphics();

  private readonly tankLed = new Graphics();
  private readonly tankActuator = new Graphics();
  private readonly valveTopLeftLatch = new Graphics();
  private readonly valveTopRightLatch = new Graphics();
  private readonly valveBotLeftLatch = new Graphics();
  private readonly valveBotRightLatch = new Graphics();
  private readonly valveFlash: Sprite;
  private readonly bubbleBurstLayer = new Container();

  private readonly engine: Engine;
  private readonly hero: Hero;
  private readonly callbacks: ScriptedEventCallbacks;

  private prologueTl: gsap.core.Timeline | null = null;
  private exitTl: gsap.core.Timeline | null = null;
  private lidOpen = false;
  private triggeredNotice = false;
  private triggeredWarning = false;
  private triggeredAlarm = false;
  private triggeredLockdown = false;
  private triggeredChase = false;
  private triggeredExit = false;

  constructor(engine: Engine, hero: Hero, callbacks: ScriptedEventCallbacks) {
    this.engine = engine;
    this.hero = hero;
    this.callbacks = callbacks;

    this.valveFlash = new Sprite(getLabGlowDiscTexture());
    this.valveFlash.anchor.set(0.5);
    this.valveFlash.blendMode = 'add';
    this.valveFlash.tint = 0xe0f2fe;
    this.valveFlash.scale.set(4.5);
    this.valveFlash.alpha = 0;

    this.buildTankBase();
    this.buildTankLid();
    this.buildExitValve();
    this.fadeOverlay.visible = false;
  }

  public getWorldContainer(): Container {
    const c = new Container();
    c.addChild(this.tankBase, this.tankLid, this.exitValve, this.bubbleBurstLayer);
    return c;
  }

  public layoutScreen(width: number, height: number): void {
    this.fadeOverlay.clear();
    this.fadeOverlay.rect(0, 0, width, height).fill(0x03060d);
  }

  public isTankLidClosed(): boolean {
    return !this.lidOpen;
  }

  public playPrologue(skipPrologue: boolean): void {
    this.prologueTl?.kill();
    this.tankLid.rotation = 0;
    this.tankActuator.scale.y = 1;
    this.tankLed.tint = 0x3ae8ff;

    if (skipPrologue) {
      this.lidOpen = true;
      this.tankLid.rotation = -0.61;
      this.tankLed.tint = 0xffae33;
      this.hero.setAnimationOverride(null);
      this.callbacks.onPrologueReady();
      return;
    }

    this.lidOpen = false;
    this.hero.setAnimationOverride('IDLE_TANK');
    this.hero.setEyeExpressionOverride('surprised');

    this.prologueTl = gsap.timeline();
    this.prologueTl
      .addLabel('quake', 0)
      .call(
        () => {
          this.engine.camera.addShake(4.5);
          this.engine.audio.playSfx('prologue_quake');
          this.tankLed.tint = 0xffae33;
        },
        undefined,
        'quake',
      )
      // Brief power flicker on tank LED
      .to(this.tankLed, { alpha: 0.15, duration: 0.06, repeat: 3, yoyo: true }, 0.04)
      .to(this.tankActuator.scale, { y: 1.45, duration: 0.24, ease: 'power2.out' }, 0.18)
      .to(
        this.tankLid,
        {
          rotation: -0.61, // ~35 deg
          duration: 0.28,
          ease: 'back.out(1.6)',
          onStart: () => {
            this.lidOpen = true;
            this.spawnBubbleBurst(225, -145, 28);
          },
        },
        0.2,
      )
      .call(
        () => {
          this.hero.setAnimationOverride(null);
          this.hero.setEyeExpressionOverride(null);
          this.callbacks.onPrologueReady();
        },
        undefined,
        0.38,
      );
  }

  public checkAltitudeTriggers(altitudePx: number): void {
    if (!this.triggeredNotice && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.SCIENTIST_NOTICE) {
      this.triggeredNotice = true;
      this.callbacks.onScientist1Notice();
    }
    if (!this.triggeredWarning && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.WARNING_STATE) {
      this.triggeredWarning = true;
      this.callbacks.onWarningState();
    }
    if (!this.triggeredAlarm && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.ALARM_STATE) {
      this.triggeredAlarm = true;
      this.callbacks.onAlarmState();
    }
    if (!this.triggeredLockdown && altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.LOCKDOWN_BUTTON) {
      this.triggeredLockdown = true;
      this.callbacks.onLockdownButton();
    }
    if (!this.triggeredChase && altitudePx >= LEVEL1_CONSTANTS.CHASE_TRIGGER_ALTITUDE) {
      this.triggeredChase = true;
      this.callbacks.onStartChase();
    }
  }

  public playExitTransition(elapsedSeconds: number, shrimpsCollected: number): void {
    if (this.triggeredExit) return;
    this.triggeredExit = true;
    this.exitTl?.kill();

    this.hero.cancelAim();
    this.hero.body.velocity.x = 0;
    this.hero.body.velocity.y = -420;
    this.hero.view.playLaunchStretch(1);
    this.engine.audio.playSfx('valve_purge');

    recordLevelCompletion(
      'level1-laboratorium',
      elapsedSeconds,
      shrimpsCollected,
      'level2-row-oceaniczny',
    );

    this.fadeOverlay.visible = true;
    this.fadeOverlay.alpha = 0;

    const proxy = {
      y: this.hero.body.position.y,
      zoom: this.engine.camera.zoom,
    };

    this.exitTl = gsap.timeline();
    this.exitTl
      // 4 radial latches slide outward
      .to(this.valveTopLeftLatch, { x: -34, y: -22, duration: 0.34, ease: 'power3.out' }, 0)
      .to(this.valveTopRightLatch, { x: 34, y: -22, duration: 0.34, ease: 'power3.out' }, 0)
      .to(this.valveBotLeftLatch, { x: -34, y: 22, duration: 0.34, ease: 'power3.out' }, 0)
      .to(this.valveBotRightLatch, { x: 34, y: 22, duration: 0.34, ease: 'power3.out' }, 0)
      .fromTo(
        this.valveFlash,
        { alpha: 0.9, scale: 2.5 },
        { alpha: 0, scale: 6.5, duration: 0.55, ease: 'power2.out' },
        0.04,
      )
      .call(() => this.spawnBubbleBurst(225, altToY(15000), 42), undefined, 0.05)
      .to(
        proxy,
        {
          y: altToY(15280),
          zoom: 0.9,
          duration: 1.1,
          ease: 'power2.out',
          onUpdate: () => {
            this.hero.body.position.y = proxy.y;
            this.engine.camera.zoom = proxy.zoom;
          },
        },
        0.2,
      )
      // Valve slams shut behind Oktuś
      .to(
        [
          this.valveTopLeftLatch,
          this.valveTopRightLatch,
          this.valveBotLeftLatch,
          this.valveBotRightLatch,
        ],
        { x: 0, y: 0, duration: 0.2, ease: 'power3.in' },
        1.25,
      )
      .to(
        this.fadeOverlay,
        {
          alpha: 1,
          duration: 0.75,
          ease: 'power2.inOut',
        },
        1.45,
      )
      .call(() => {
        this.callbacks.onExitComplete();
      });
  }

  public resetFlags(startAltitudePx = 0): void {
    this.prologueTl?.kill();
    this.exitTl?.kill();
    this.fadeOverlay.visible = false;
    this.fadeOverlay.alpha = 0;
    this.engine.camera.zoom = 1;
    this.valveTopLeftLatch.position.set(0, 0);
    this.valveTopRightLatch.position.set(0, 0);
    this.valveBotLeftLatch.position.set(0, 0);
    this.valveBotRightLatch.position.set(0, 0);
    this.valveFlash.alpha = 0;

    this.triggeredNotice = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.SCIENTIST_NOTICE;
    this.triggeredWarning = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.WARNING_STATE;
    this.triggeredAlarm = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.ALARM_STATE;
    this.triggeredLockdown = startAltitudePx >= LEVEL1_CONSTANTS.TRIGGERS.LOCKDOWN_BUTTON;
    this.triggeredChase = startAltitudePx >= LEVEL1_CONSTANTS.CHASE_TRIGGER_ALTITUDE;
    this.triggeredExit = false;
  }

  private buildTankBase(): void {
    // Pedestal beneath starter tank (x: 165..285, y: 0..64)
    const pedestal = new Graphics()
      .roundRect(156, -4, 138, 44, 6)
      .fill(0x1b2b3a)
      .stroke({ width: 2, color: 0x3a5f78 });

    // Oxygen / filtration pipes connected to left & right of pedestal
    pedestal
      .rect(128, 6, 28, 10)
      .fill(0x2e4558)
      .rect(294, 6, 28, 10)
      .fill(0x2e4558)
      .circle(142, 11, 6)
      .fill(0x1e293b)
      .stroke({ width: 1.5, color: 0x52b7d8 });

    // Small octopus pictogram in circle
    pedestal
      .circle(182, 18, 9)
      .fill(0x0c2135)
      .stroke({ width: 1.5, color: 0x3ae8ff })
      .circle(182, 16, 3.5)
      .fill(0xff8a75)
      .moveTo(179, 20)
      .lineTo(178, 24)
      .moveTo(182, 20)
      .lineTo(182, 24)
      .moveTo(185, 20)
      .lineTo(186, 24)
      .stroke({ width: 1.2, color: 0xff8a75 });

    const label = new Text({
      text: 'ABYSS // 08   3000m',
      style: {
        fontFamily: 'system-ui, sans-serif',
        fontSize: 9,
        fontWeight: '800',
        fill: 0x7dd3fc,
        letterSpacing: 1.2,
      },
    });
    label.anchor.set(0, 0.5);
    label.position.set(196, 18);

    // Status LED on pedestal
    this.tankLed.circle(280, 18, 3.5).fill(0xffffff);
    this.tankLed.tint = 0x3ae8ff;

    // Cracked upper gasket seal on right corner of tank
    const crack = new Graphics()
      .moveTo(271, -145)
      .lineTo(279, -138)
      .lineTo(274, -132)
      .stroke({ width: 1.8, color: 0xe0f2fe, alpha: 0.75 });

    // Pneumatic actuator arm on left hinge
    this.tankActuator
      .rect(-3, -24, 6, 24)
      .fill(0x64748b)
      .stroke({ width: 1, color: 0x94a3b8 });
    this.tankActuator.position.set(162, -124);

    this.tankBase.addChild(pedestal, label, this.tankLed, crack, this.tankActuator);
  }

  private buildTankLid(): void {
    // Pivot at left edge of tank (x = 165, y = -150)
    this.tankLid.position.set(165, -150);
    const g = new Graphics()
      .roundRect(0, -11, 120, 13, 4)
      .fill(0x2d3e50)
      .stroke({ width: 2, color: 0x52b7d8 })
      // Rubber gasket strip + locking handle
      .rect(6, 0, 108, 3)
      .fill(0x14181f)
      .roundRect(46, -15, 28, 5, 2)
      .fill(0x64748b);
    this.tankLid.addChild(g);
  }

  private buildExitValve(): void {
    this.exitValve.position.set(225, altToY(LEVEL1_CONSTANTS.EXIT_VALVE_ALTITUDE));

    // Pitch-black open ocean abyss behind the purge valve aperture
    const oceanAbyss = new Graphics()
      .circle(0, 0, 82)
      .fill(0x02040a);

    // Outer circular hazard ring (PURGE // EXT)
    const ring = new Graphics()
      .circle(0, 0, 88)
      .stroke({ width: 12, color: 0x1e293b })
      .circle(0, 0, 88)
      .stroke({ width: 3, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW, alpha: 0.85 })
      .circle(0, 0, 76)
      .stroke({ width: 2.5, color: 0x38bdf8, alpha: 0.7 });

    // Hazard tick marks around the ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ring.moveTo(Math.cos(a) * 80, Math.sin(a) * 80)
        .lineTo(Math.cos(a) * 94, Math.sin(a) * 94)
        .stroke({ width: 4, color: LEVEL1_CONSTANTS.COLORS.HAZARD_DARK });
    }

    const sign = new Text({
      text: 'PURGE // EXT',
      style: {
        fontFamily: 'system-ui, sans-serif',
        fontSize: 9.5,
        fontWeight: '800',
        fill: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW,
        letterSpacing: 1.6,
      },
    });
    sign.anchor.set(0.5);
    sign.position.set(0, -64);

    // 4 radial sliding latches
    this.valveTopLeftLatch
      .roundRect(-70, -40, 68, 38, 4)
      .fill(0x2d3b4b)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });
    this.valveTopRightLatch
      .roundRect(2, -40, 68, 38, 4)
      .fill(0x2d3b4b)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });
    this.valveBotLeftLatch
      .roundRect(-70, 2, 68, 38, 4)
      .fill(0x2d3b4b)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });
    this.valveBotRightLatch
      .roundRect(2, 2, 68, 38, 4)
      .fill(0x2d3b4b)
      .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.HAZARD_YELLOW });

    this.exitValve.addChild(
      oceanAbyss,
      this.valveTopLeftLatch,
      this.valveTopRightLatch,
      this.valveBotLeftLatch,
      this.valveBotRightLatch,
      ring,
      sign,
      this.valveFlash,
    );
  }

  private spawnBubbleBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const r = 2.5 + Math.random() * 5;
      const b = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0xe0f2fe, alpha: 0.75 })
        .stroke({ width: 1, color: 0x7dd3fc });
      b.position.set(x + (Math.random() - 0.5) * 86, y + (Math.random() - 0.5) * 24);
      this.bubbleBurstLayer.addChild(b);

      gsap.to(b, {
        y: b.y - (85 + Math.random() * 150),
        x: b.x + (Math.random() - 0.5) * 56,
        alpha: 0,
        duration: 0.55 + Math.random() * 0.45,
        ease: 'power2.out',
        onComplete: () => {
          b.destroy();
        },
      });
    }
  }

  public destroy(): void {
    this.prologueTl?.kill();
    this.exitTl?.kill();
    gsap.killTweensOf(this.bubbleBurstLayer.children);
  }
}
